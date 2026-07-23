"""Pydantic schema สำหรับ Reading + สถิติสรุปของเซนเซอร์"""
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sensor_id: UUID
    ts: datetime
    value: Decimal
    status: str | None
    batch_id: UUID | None


class SensorStatsOut(BaseModel):
    """สรุปสถิติของเซนเซอร์ในช่วงเวลาที่กำหนด — ใช้แทนการ derive ฝั่ง client"""
    count: int
    # ช่วง value — เผลอเป็น None ได้ถ้าไม่มี reading เลย
    min: Decimal | None = None
    max: Decimal | None = None
    avg: Decimal | None = None
    stddev: Decimal | None = None
    # ขอบเขตเวลาของข้อมูลจริง (เอาไว้ตั้ง default range ที่ frontend)
    ts_min: datetime | None = None
    ts_max: datetime | None = None
    # นับตามสถานะ
    normal_count: int = 0
    high_count: int = 0
    low_count: int = 0
