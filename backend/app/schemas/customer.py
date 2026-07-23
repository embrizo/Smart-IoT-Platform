"""Pydantic schema สำหรับ Customer — ระดับบนสุดของลำดับชั้น"""
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CustomerCreate(BaseModel):
    # ชื่อลูกค้า เช่น "LG", "TKM"
    name: str = Field(..., min_length=1, max_length=200)


class CustomerUpdate(BaseModel):
    # ทุกฟิลด์เป็น optional — รองรับ partial update ผ่าน PATCH
    name: str | None = Field(None, min_length=1, max_length=200)


class CustomerOut(BaseModel):
    # ตั้ง from_attributes=True เพื่อให้ Pydantic map จาก SQLAlchemy ORM ตรง ๆ ได้
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    created_at: datetime
