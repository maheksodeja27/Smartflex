#!/usr/bin/env python3
"""Generate a SYNTHETIC demonstration dataset.

WARNING: This is fake data invented only to demonstrate the ML pipeline
(features -> training -> evaluation -> prediction API). The category bands
below are arbitrary demonstration bands, NOT clinical thresholds, and a model
trained on this data must always be labelled demo / not clinically validated.

For a real model: collect assessments with labels assigned by qualified
physiotherapists, with consent and ethics approval, then train on that CSV
(same columns) with training/train_model.py --real-data.
"""
import numpy as np
import pandas as pd

rng = np.random.default_rng(42)
rows = []
# 60 synthetic subjects x 5 sessions each (subject_id enables leakage-safe split)
for subject in range(1, 61):
    base_rom = rng.normal(85, 35)
    for _ in range(5):
        rom = float(np.clip(rng.normal(base_rom, 8), 5, 160))
        min_angle = float(np.clip(rng.normal(12, 5), 0, 60))
        max_angle = min(180.0, min_angle + rom)
        rom = max_angle - min_angle
        # Arbitrary DEMO bands only (not clinical):
        label = "Demo: Category A" if rom >= 100 else "Demo: Category B" if rom >= 60 else "Demo: Category C"
        rows.append({
            "subject_id": f"DEMO-S{subject:03d}",
            "joint_type": "knee",
            "min_angle": round(min_angle, 2),
            "max_angle": round(max_angle, 2),
            "average_angle": round((min_angle + max_angle) / 2 + rng.normal(0, 3), 2),
            "range_of_motion": round(rom, 2),
            "duration_seconds": round(float(rng.normal(30, 6)), 1),
            "reading_count": int(rng.integers(40, 90)),
            "angle_std": round(rom / 3.5 + rng.normal(0, 2), 2),
            "label": label,
        })

df = pd.DataFrame(rows)
df.to_csv("demo_dataset.csv", index=False)
print(f"Wrote demo_dataset.csv: {len(df)} rows (SYNTHETIC DEMO DATA)")
print(df["label"].value_counts().to_string())
