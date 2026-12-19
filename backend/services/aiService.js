// Communication with the Python FastAPI AI service (Phase 7).
// If the AI service is not running yet, a clearly-labelled DEMO fallback
// classification is returned so the workflow can be demonstrated.
// It is NOT clinically validated and NOT a medical diagnosis.

async function analyzeAssessment(features) {
  const base = process.env.AI_SERVICE_URL || 'http://localhost:8000';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${base}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(features),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`AI service returned ${res.status}`);
    const data = await res.json();
    return {
      classification: data.classification,
      confidence: data.confidence_score ?? data.confidence ?? null,
      model_version: data.model_version || 'unknown',
      feature_version: data.feature_version || 'features-v1',
      limitations: data.limitations || 'Assessment classification only. Not a medical diagnosis.',
      is_demo: data.is_demo ? 1 : 0,
    };
  } catch (err) {
    console.warn('AI service unavailable, using labelled demo fallback:', err.message);
    return demoFallback(features);
  }
}

// Demonstration rule only: ROM bands chosen for software demo, not medicine.
function demoFallback(f) {
  const rom = Number(f.range_of_motion || 0);
  const classification = rom >= 100 ? 'Demo: Category A' : rom >= 60 ? 'Demo: Category B' : 'Demo: Category C';
  return {
    classification,
    confidence: null, // no meaningful confidence in demo mode
    model_version: 'backend-demo-fallback-v1',
    feature_version: 'features-v1',
    limitations:
      'Demonstration mode: AI service unavailable or not yet trained on a real labelled dataset. ' +
      'This classification is for software demonstration only, is not clinically validated, ' +
      'and is not a medical diagnosis.',
    is_demo: 1,
  };
}

async function aiHealth() {
  const base = process.env.AI_SERVICE_URL || 'http://localhost:8000';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${base}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch { return false; }
}

module.exports = { analyzeAssessment, aiHealth };
