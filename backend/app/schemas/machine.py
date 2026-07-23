"""Pydantic schema สำหรับ Machine"""
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class MachineCreate(BaseModel):
    line_id: UUID
    name: str = Field(..., min_length=1, max_length=200)
    # ประเภทเครื่อง — free-form (air_washer, fan, conveyor, …)
    type: str | None = None


class MachineUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    type: str | None = None


class MachineOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    line_id: UUID
    name: str
    type: str | None
    created_at: datetime
