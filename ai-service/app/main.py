"""SmartFlex AI service (FastAPI).

Run:  uvicorn app.main:app --host 0.0.0.0 --port 8000
Docs: http://localhost:8000/docs
The Node.js backend calls GET /health and POST /predict.
"""
from fastapi import FastAPI

from .model import load_model
from .prediction import predict
from .schemas import PredictRequest, PredictResponse

app = FastAPI(title="SmartFlex AI Service", version="1.0.0")


@app.get("/health")
def health():
    model, metadata = load_model()
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "model_version": metadata.get("model_version"),
        "is_demo": metadata.get("is_demo", True),
    }


@app.post("/predict", response_model=PredictResponse)
def predict_endpoint(req: PredictRequest):
    return predict(req)
