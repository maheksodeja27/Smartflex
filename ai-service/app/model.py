"""Model loading. The trained model + metadata live in ../models/."""
import json
from pathlib import Path

import joblib

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
MODEL_PATH = MODELS_DIR / "smartflex_model.joblib"
METADATA_PATH = MODELS_DIR / "model_metadata.json"

_model = None
_metadata = None


def load_model():
    """Returns (model, metadata) or (None, metadata) if not trained yet."""
    global _model, _metadata
    if _metadata is None and METADATA_PATH.exists():
        _metadata = json.loads(METADATA_PATH.read_text())
    if _model is None and MODEL_PATH.exists():
        _model = joblib.load(MODEL_PATH)
    return _model, (_metadata or {
        "model_version": "not-trained",
        "is_demo": True,
        "limitations": "No trained model found. Run training/train_model.py first.",
    })
