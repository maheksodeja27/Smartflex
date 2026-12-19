"""Feature engineering shared by training and prediction.

Keeping this in ONE place guarantees the model is fed exactly the same
features in training and in live prediction.
"""
import numpy as np
import pandas as pd

JOINTS = ["knee", "elbow", "shoulder"]
FEATURE_COLUMNS = [
    "min_angle", "max_angle", "average_angle", "range_of_motion",
    "duration_seconds", "reading_count", "angle_std",
    "joint_knee", "joint_elbow", "joint_shoulder",
]


def build_features(rows: list[dict]) -> pd.DataFrame:
    """rows: dicts with the assessment summary fields. Returns feature DataFrame."""
    records = []
    for r in rows:
        angles = r.get("angles") or []
        std = float(np.std(angles)) if len(angles) > 1 else float(r.get("angle_std") or 0)
        records.append({
            "min_angle": float(r["min_angle"]),
            "max_angle": float(r["max_angle"]),
            "average_angle": float(r["average_angle"]),
            "range_of_motion": float(r["range_of_motion"]),
            "duration_seconds": float(r.get("duration_seconds") or 0),
            "reading_count": int(r["reading_count"]),
            "angle_std": std,
            **{f"joint_{j}": 1 if r.get("joint_type") == j else 0 for j in JOINTS},
        })
    return pd.DataFrame(records, columns=FEATURE_COLUMNS)
