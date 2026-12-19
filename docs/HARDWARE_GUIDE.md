# SmartFlex — Hardware Guide (ESP32 + Flex Sensor)

Plain words: the flex sensor is a strip whose electrical resistance changes when it bends.
The ESP32 reads that change as a raw number (0–4095), converts it to an angle using
calibration, and sends it over Wi-Fi to the backend, which saves it in MySQL.

## What you need
- ESP32 DevKit board (ESP32-WROOM-32 or similar)
- Flex sensor (2.2 inch or 4.5 inch)
- 10k ohm resistor
- Breadboard + jumper wires, USB cable
- Arduino IDE on your computer

## Wiring (voltage divider)
```
3.3V ---- flex sensor ----+---- GPIO34 (ADC1, input only)
                          |
                         10k ohm resistor
                          |
                         GND
```
- One end of the flex sensor to **3.3V**, the other end to **GPIO34**.
- 10k resistor from **GPIO34** to **GND**.
- **Never use 5V** — ESP32 pins are 3.3V only and can be damaged.
- GPIO34 is input-only and on ADC1, which keeps working while Wi-Fi is on
  (ADC2 pins conflict with Wi-Fi — avoid them).

## Arduino IDE setup
1. Install Arduino IDE from arduino.cc.
2. File → Preferences → Additional boards manager URLs, add:
   `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json`
3. Tools → Board → Boards Manager → install **esp32 by Espressif Systems**.
4. Tools → Board → select **ESP32 Dev Module**. Select the correct COM port.
5. Open `hardware/esp32/smartflex_esp32.ino`. No extra libraries are needed
   (`WiFi.h` and `HTTPClient.h` come with the ESP32 core).

## Configure the sketch (top of the file)
- `WIFI_SSID` / `WIFI_PASSWORD`: your Wi-Fi.
- `BACKEND_URL`: your laptop's LAN IP, e.g. `http://192.168.1.10:5000`
  (find it with `ipconfig` on Windows). `localhost` will NOT work from the ESP32.
  Laptop and ESP32 must be on the same Wi-Fi. Allow Node.js through Windows Firewall.
- `DEVICE_ID` / `DEVICE_SECRET`: from Admin dashboard → Device Management
  (secret is shown once when the device is registered).
- `ASSESSMENT_ID`: start an assessment in the patient dashboard
  (Live Monitoring, data source **Hardware**) and put its ID here.
  A smoother pairing flow is future work; for the demo this is manual and honest.

## Calibration (most important step)
Raw values are **not** angles. Calibrate for your joint and sensor placement:
1. Upload the sketch, open **Serial Monitor at 115200 baud**. You will see `raw=... angle=...`.
2. Fix the sensor along the joint (example: side of the knee, not over the kneecap).
3. Joint fully straight = 0°. Note the average raw value → `RAW_AT_MIN_ANGLE`.
4. Bend to a known angle measured with a **goniometer** (example 90°).
   Note the average raw value → `RAW_AT_KNOWN_ANGLE`, set `KNOWN_ANGLE_DEG = 90`.
5. Re-upload. Check a few in-between angles against the goniometer and note the error.
6. Re-calibrate whenever sensor position or strap tightness changes.
   Record the calibration version in Admin → Device Management.

Limits to state honestly in your demo/report: a single flex sensor with two-point
linear calibration is approximate. It is suitable for tracking relative movement,
not a replacement for clinical goniometry.

## Test without hardware (simulator)
```bash
cd hardware/simulator
BACKEND_URL=http://localhost:5000 DEVICE_ID=SF-ESP32-001 \
DEVICE_SECRET=SF-DEMO-DEVICE-SECRET \
PATIENT_EMAIL=patient@smartflex.demo PATIENT_PASSWORD=Demo@12345 \
node simulator.js
```
The simulator creates a **simulated** assessment, sends readings through the real
device API, completes and analyzes it. Simulated data stays labelled forever.

## Troubleshooting
- **Wi-Fi failed:** wrong SSID/password, or 5GHz-only network (ESP32 needs 2.4GHz).
- **HTTP -1 / connection failed:** wrong backend IP, backend not running, or firewall blocking port 5000.
- **HTTP 401:** wrong device secret. Rotate the secret in Admin → Device Management and update the sketch.
- **HTTP 409:** assessment not in progress — start a new one and update `ASSESSMENT_ID`.
- **Angle always 0 or 180:** calibration values wrong or wiring reversed; watch raw values while bending.
- **Noisy readings:** check loose wires; the sketch already averages 8 samples.

## Production note
Use HTTPS (real domain + certificate) before sending real patient data over a network.
The demo uses local HTTP on your own Wi-Fi only.
