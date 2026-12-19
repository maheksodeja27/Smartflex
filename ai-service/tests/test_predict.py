"""AI service tests. Run from ai-service/:  pytest tests/ -q"""
from fastapi.testclient import TestClient

from app.main import app
from app.preprocessing import FEATURE_COLUMNS, build_features

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_predict_demo_labelled():
    r = client.post("/predict", json={
        "assessment_id": 1, "joint_type": "knee", "min_angle": 10,
        "max_angle": 125, "average_angle": 67, "range_of_motion": 115,
        "duration_seconds": 30, "reading_count": 60, "angles": [10, 60, 125],
    })
    assert r.status_code == 200
    body = r.json()
    assert body["classification"]
    assert body["is_demo"] is True
    assert "not" in body["limitations"].lower()


def test_predict_rejects_invalid_angle():
    r = client.post("/predict", json={
        "assessment_id": 1, "joint_type": "knee", "min_angle": 10,
        "max_angle": 999, "average_angle": 67, "range_of_motion": 115,
        "reading_count": 60,
    })
    assert r.status_code == 422


def test_feature_columns_stable():
    df = build_features([{
        "joint_type": "knee", "min_angle": 10, "max_angle": 125,
        "average_angle": 67, "range_of_motion": 115,
        "duration_seconds": 30, "reading_count": 60, "angles": [10, 125],
    }])
    assert list(df.columns) == FEATURE_COLUMNS
    assert df.iloc[0]["joint_knee"] == 1
