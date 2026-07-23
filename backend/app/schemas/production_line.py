"""Pydantic schema สำหรับ ProductionLine"""
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ProductionLineCreate(BaseModel):
    factory_id: UUID
    name: str = Field(..., min_length=1, max_length=200)
    description: str | None = None


class ProductionLineUpdate(BaseModel):
    # เช่นเดียวกัน — ไม่อนุญาตย้ายไป factory อื่นผ่าน PATCH
    name: str | None = Field(None, min_length=1, max_length=200)
    description: str | None = None


class ProductionLineOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    factory_id: UUID
    name: str
    description: str | None
    created_at: datetime
