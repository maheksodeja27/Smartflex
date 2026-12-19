"""Prediction logic: features -> model -> labelled classification."""
from .model import load_model
from .preprocessing import build_features
from .schemas import PredictRequest, PredictResponse

DEMO_LIMITATIONS = (
    "Demonstration model trained on synthetic demo data only. "
    "This classification is for system demonstration and progress tracking, "
    "not a medical diagnosis and not clinically validated."
)


def predict(req: PredictRequest) -> PredictResponse:
    model, metadata = load_model()
    if model is None:
        # Honest fallback: no model trained yet.
        return PredictResponse(
            classification="Demo: Category A",
            confidence_score=None,
            model_version=metadata.get("model_version", "not-trained"),
            is_demo=True,
            limitations=metadata.get("limitations", DEMO_LIMITATIONS),
        )
    features = build_features([req.model_dump()])
    label = str(model.predict(features)[0])
    confidence = None
    if hasattr(model, "predict_proba"):
        confidence = float(max(model.predict_proba(features)[0]))
    is_demo = bool(metadata.get("is_demo", True))
    return PredictResponse(
        classification=label,
        confidence_score=confidence,
        model_version=metadata.get("model_version", "unknown"),
        is_demo=is_demo,
        limitations=metadata.get("limitations", DEMO_LIMITATIONS if is_demo else
                    "Assessment classification for progress tracking, not a medical diagnosis."),
    )
