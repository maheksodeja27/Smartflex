# SmartFlex — AI Model Guide

## What the AI does (plain words)
After an assessment, the backend sends the summary (min/max/average angle, ROM,
duration, readings) to this Python service. A Random Forest model returns a
**classification label** (example: "Demo: Category A") with a confidence score.
It is an assessment category for tracking progress — **not a diagnosis**.

## Demo mode honesty
There is no real labelled clinical dataset yet, so the shipped model is trained
on **synthetic demonstration data** (`training/generate_demo_dataset.py`).
Every result is labelled demo in the database, dashboard and PDF report.
Never present demo accuracy as clinical accuracy.

## Run it
```bash
cd ai-service
python -m venv venv
venv\Scripts\activate        # Windows   (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
python training/generate_demo_dataset.py
python training/train_model.py
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Check: open http://localhost:8000/docs and try `POST /predict`.
The backend finds it via `AI_SERVICE_URL=http://localhost:8000` in `backend/.env`.
If the AI service is off, the backend still works and returns a clearly
labelled demo fallback — the system never silently pretends.

## How training works
- Features: min/max/average angle, ROM, duration, reading count, angle
  standard deviation, joint type (one-hot). Defined once in
  `app/preprocessing.py`, shared by training and prediction.
- Split: **grouped by subject** — the same person's sessions are never in both
  train and test, otherwise accuracy would be falsely inflated (data leakage).
- Model: Random Forest (200 trees) — works well on small tabular data and
  gives class probabilities for the confidence score.
- Evaluation printed by `train_model.py`: accuracy, precision, recall, F1
  (classification report) and the confusion matrix.
- Saved: `models/smartflex_model.joblib` + `models/model_metadata.json`
  (version, demo flag, metrics, limitations).

## Moving to a real model later
1. Collect real assessments with labels assigned by qualified physiotherapists
   (consent + ethics approval for patient data).
2. Save as CSV with the same columns as `demo_dataset.csv`.
3. Train: `python training/train_model.py --data real_dataset.csv --real-data`
4. Validate with clinicians before any clinical claim. Keep the
   "not a diagnosis" limitation in the product.
