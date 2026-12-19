/*
  SmartFlex ESP32 + Flex Sensor firmware
  =====================================
  Flow: Flex sensor -> ESP32 (GPIO34 ADC) -> Wi-Fi -> Node.js backend -> MySQL -> dashboard

  Libraries: WiFi.h and HTTPClient.h are built into the ESP32 Arduino core.
  No extra library installation is needed. Board: "ESP32 Dev Module".

  Wiring (voltage divider):
      3.3V ---- flex sensor ----+---- GPIO34 (ADC1, input only)
                                |
                               10k ohm resistor
                                |
                               GND
  NEVER connect 5V to an ESP32 ADC pin. Use 3.3V only.

  IMPORTANT CALIBRATION NOTE:
  Raw flex-sensor values are NOT joint angles. You must calibrate:
  1. Upload this sketch, open Serial Monitor (115200 baud).
  2. Hold the joint straight (0 degrees, check with a goniometer if possible).
     Note the average raw value -> set RAW_AT_MIN_ANGLE.
  3. Bend the joint to a known angle (example 90 degrees by goniometer).
     Note the average raw value -> set RAW_AT_KNOWN_ANGLE and KNOWN_ANGLE_DEG.
  4. Re-upload. Angles are now linearly mapped between those two points.
  Calibration is specific to the joint, sensor placement and strap tightness.
  Repeat calibration if the sensor position changes.
*/

#include <WiFi.h>
#include <HTTPClient.h>

// ===================== USER CONFIGURATION =====================
// Fill these before uploading. Never commit real Wi-Fi/device secrets to GitHub.
const char* WIFI_SSID     = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Backend address on YOUR network. "localhost" will NOT work from the ESP32;
// use the laptop's LAN IP (example http://192.168.1.10:5000).
// For production use HTTPS with a real domain/certificate.
const char* BACKEND_URL   = "http://192.168.1.10:5000";

const char* DEVICE_ID     = "SF-ESP32-001";          // from Admin > Device Management
const char* DEVICE_SECRET = "PASTE_ONE_TIME_SECRET"; // shown once when device was registered

// Assessment created from the patient dashboard (Live Monitoring > Start,
// with data source = Hardware). Update this for each new assessment session.
const int ASSESSMENT_ID = 1;

// Calibration (replace with YOUR measured raw values, see note above)
const int   RAW_AT_MIN_ANGLE   = 800;   // raw ADC when joint is straight (0 deg)
const int   RAW_AT_KNOWN_ANGLE = 2200;  // raw ADC at the known bent angle
const float KNOWN_ANGLE_DEG    = 90.0;  // that known angle in degrees

const int FLEX_PIN = 34;                // ADC1 pin (input only)
const unsigned long SEND_INTERVAL_MS = 200;    // 5 readings per second
const unsigned long HEARTBEAT_INTERVAL_MS = 10000;
// ==============================================================

unsigned long lastSend = 0;
unsigned long lastHeartbeat = 0;

// Simple moving average to reduce sensor noise.
const int SAMPLES = 8;
int sampleBuffer[SAMPLES] = {0};
int sampleIndex = 0;
long sampleSum = 0;
bool bufferFilled = false;

int readSmoothedRaw() {
  int raw = analogRead(FLEX_PIN);  // 0..4095 on ESP32 (12-bit ADC)
  sampleSum -= sampleBuffer[sampleIndex];
  sampleBuffer[sampleIndex] = raw;
  sampleSum += raw;
  sampleIndex = (sampleIndex + 1) % SAMPLES;
  if (sampleIndex == 0) bufferFilled = true;
  int count = bufferFilled ? SAMPLES : sampleIndex;
  return count ? (int)(sampleSum / count) : raw;
}

float rawToAngle(int raw) {
  if (RAW_AT_KNOWN_ANGLE == RAW_AT_MIN_ANGLE) return 0;  // calibration not set
  float angle = (float)(raw - RAW_AT_MIN_ANGLE) * KNOWN_ANGLE_DEG /
                (float)(RAW_AT_KNOWN_ANGLE - RAW_AT_MIN_ANGLE);
  if (angle < 0) angle = 0;
  if (angle > 180) angle = 180;
  return angle;
}

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.print("Connecting to Wi-Fi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 40) {
    delay(500);
    Serial.print(".");
    tries++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("\nWi-Fi connected. ESP32 IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nWi-Fi failed. Will retry automatically.");
  }
}

bool postJson(const char* path, const String& json) {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  String url = String(BACKEND_URL) + path;
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Id", DEVICE_ID);
  http.addHeader("X-Device-Secret", DEVICE_SECRET);
  http.setTimeout(5000);

  int status = http.POST(json);
  String response = http.getString();
  http.end();

  if (status >= 200 && status < 300) return true;
  Serial.printf("POST %s failed: HTTP %d %s\n", path, status, response.c_str());
  if (status == 401 || status == 403) {
    Serial.println("Check DEVICE_ID / DEVICE_SECRET and that the device is not revoked.");
  }
  if (status == 409) {
    Serial.println("Assessment is not in progress. Start a new assessment and update ASSESSMENT_ID.");
  }
  return false;
}

void sendReading(int raw, float angle) {
  // Timestamp: omitted on purpose. The backend stamps arrival time in MySQL.
  // (Add NTP time here later if exact device-side timestamps are required.)
  String json = "{\"assessment_id\":" + String(ASSESSMENT_ID) +
                ",\"readings\":[{\"raw_sensor_value\":" + String(raw) +
                ",\"calibrated_angle\":" + String(angle, 2) + "}]}";
  if (postJson("/api/device/readings", json)) {
    Serial.printf("Sent raw=%d angle=%.1f deg\n", raw, angle);
  }
}

void sendHeartbeat() {
  postJson("/api/device/heartbeat", "{}");
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);              // 0..4095
  analogSetPinAttenuation(FLEX_PIN, ADC_11db);  // measure up to ~3.3V range
  pinMode(FLEX_PIN, INPUT);
  connectWiFi();
  sendHeartbeat();
  Serial.println("SmartFlex ESP32 ready. Calibration mode: watch raw values in Serial Monitor.");
}

void loop() {
  unsigned long now = millis();

  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();  // reconnection logic with retry in connectWiFi()
  }

  if (now - lastSend >= SEND_INTERVAL_MS) {
    lastSend = now;
    int raw = readSmoothedRaw();
    float angle = rawToAngle(raw);
    Serial.printf("raw=%d angle=%.1f\n", raw, angle);  // calibration helper
    sendReading(raw, angle);
  }

  if (now - lastHeartbeat >= HEARTBEAT_INTERVAL_MS) {
    lastHeartbeat = now;
    sendHeartbeat();
  }
}
