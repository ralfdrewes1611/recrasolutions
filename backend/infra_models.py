"""User-entered infrastructure budgeting assumptions, never supplier quote prices."""
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class InfraEstimateDraft(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    trench_length_m: Optional[float] = Field(default=None, ge=0, le=100000)
    trench_width_m: float = Field(default=0.6, gt=0, le=20)
    trench_depth_m: float = Field(default=0.8, gt=0, le=20)
    earth_rate_eur: Optional[float] = Field(default=None, ge=0, le=1000000)
    water_length_m: Optional[float] = Field(default=None, ge=0, le=100000)
    water_rate_eur: Optional[float] = Field(default=None, ge=0, le=1000000)
    electric_length_m: Optional[float] = Field(default=None, ge=0, le=100000)
    electric_rate_eur: Optional[float] = Field(default=None, ge=0, le=1000000)
    sewer_length_m: Optional[float] = Field(default=None, ge=0, le=100000)
    sewer_rate_eur: Optional[float] = Field(default=None, ge=0, le=1000000)
    contingency_pct: float = Field(default=0, ge=0, le=100)