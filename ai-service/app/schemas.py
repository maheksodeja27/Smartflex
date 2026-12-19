"""Request/response shapes for the SmartFlex AI service."""
from typing import Literal, Optional
from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    assessment_id: int
    joint_type: Literal["knee", "elbow", "shoulder"]
    min_angle: float = Field(ge=0, le=180)
    max_angle: float = Field(ge=0, le=180)
    average_angle: float = Field(ge=0, le=180)
    range_of_motion: float = Field(ge=0, le=180)
    duration_seconds: Optional[float] = Field(default=None, ge=0)
    reading_count: int = Field(ge=1)
    angles: list[float] = Field(default_factory=list)


class PredictResponse(BaseModel):
    classification: str
    confidence_score: Optional[float]
    model_version: str
    is_demo: bool
    limitations: str
