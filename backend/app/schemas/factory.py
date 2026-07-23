"""Pydantic schema สำหรับ Factory"""
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class FactoryCreate(BaseModel):
    # อ้างอิงลูกค้าเจ้าของ — client ต้องส่ง customer_id มาด้วยตอนสร้าง
    customer_id: UUID
    name: str = Field(..., min_length=1, max_length=200)
    location: str | None = None


class FactoryUpdate(BaseModel):
    # ไม่อนุญาตย้าย factory ข้ามลูกค้า — จึงไม่รับ customer_id ใน PATCH
    name: str | None = Field(None, min_length=1, max_length=200)
    location: str | None = None


class FactoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    customer_id: UUID
    name: str
    location: str | None
    created_at: datetime
