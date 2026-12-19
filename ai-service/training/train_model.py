#!/usr/bin/env python3
"""Train the SmartFlex classification model.

Usage:
  python training/generate_demo_dataset.py     # synthetic demo data
  python training/train_model.py               # trains demo model
  python training/train_model.py --data real_dataset.csv --real-data

The train/test split is GROUPED by subject_id so sessions of the same person
never appear in both train and test (that would leak and inflate accuracy).
"""
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (accuracy_score, classification_report,
                             confusion_matrix)
from sklearn.model_selection import GroupShuffleSplit

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.preprocessing import build_features  # noqa: E402

REQUIRED = ["subject_id", "joint_type", "min_angle", "max_angle", "average_angle",
            "range_of_motion", "duration_seconds", "reading_count", "angle_std", "label"]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", default=str(Path(__file__).parent / "demo_dataset.csv"))
    parser.add_argument("--real-data", action="store_true",
                        help="Set ONLY when training on real, professionally labelled data")
    args = parser.parse_args()

    df = pd.read_csv(args.data)
    missing = [c for c in REQUIRED if c not in df.columns]
    if missing:
        raise SystemExit(f"Dataset is missing columns: {missing}")
    df = df.dropna(subset=REQUIRED)
    # Basic sanity cleaning
    df = df[(df.range_of_motion >= 0) & (df.range_of_motion <= 180)]
    print(f"Rows after cleaning: {len(df)}; subjects: {df.subject_id.nunique()}")

    X = build_features(df.to_dict("records"))
    y = df["label"]
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=42)
    train_idx, test_idx = next(splitter.split(X, y, groups=df["subject_id"]))
    X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
    y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]
    print(f"Train rows: {len(X_train)}  Test rows: {len(X_test)} (grouped by subject)")

    model = RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)
    pred = model.predict(X_test)

    metrics = {"accuracy": round(float(accuracy_score(y_test, pred)), 4)}
    print("\nAccuracy:", metrics["accuracy"])
    print(classification_report(y_test, pred, zero_division=0))
    print("Confusion matrix (rows=actual, cols=predicted):")
    print("labels:", list(model.classes_))
    print(confusion_matrix(y_test, pred, labels=model.classes_))

    is_demo = not args.real_data
    version = ("demo-rf-v1" if is_demo else "rf-v1") + "-" + datetime.now(timezone.utc).strftime("%Y%m%d")
    models_dir = Path(__file__).resolve().parent.parent / "models"
    models_dir.mkdir(exist_ok=True)
    joblib.dump(model, models_dir / "smartflex_model.joblib")
    metadata = {
        "model_version": version,
        "is_demo": is_demo,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_rows": int(len(df)),
        "metrics": metrics,
        "limitations": (
            "Demonstration model trained on synthetic demo data only. "
            "Not a medical diagnosis and not clinically validated."
            if is_demo else
            "Assessment classification for progress tracking, not a medical diagnosis."
        ),
    }
    (models_dir / "model_metadata.json").write_text(json.dumps(metadata, indent=2))
    print(f"\nSaved model {version} (is_demo={is_demo}) to {models_dir}")


if __name__ == "__main__":
    main()
