"""Pydantic schema สำหรับ Sensor — รวม threshold ประจำตัว"""
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class SensorCreate(BaseModel):
    machine_id: UUID
    name: str = Field(..., min_length=1, max_length=200)
    # ชนิดของค่าที่วัด (temperature | vibration | speed …) — default เป็น temperature
    metric: str = "temperature"
    unit: str | None = "°C"
    high_threshold: Decimal | None = None
    low_threshold: Decimal | None = None


class SensorUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    metric: str | None = None
    unit: str | None = None
    # ปรับ threshold ได้ผ่าน PATCH — ตอน ingest ครั้งถัดไปจะใช้ค่าใหม่คำนวณ status
    high_threshold: Decimal | None = None
    low_threshold: Decimal | None = None


class SensorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    machine_id: UUID
    name: str
    metric: str
    unit: str | None
    high_threshold: Decimal | None
    low_threshold: Decimal | None
    created_at: datetime
