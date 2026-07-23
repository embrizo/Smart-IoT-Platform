"""Pydantic schema สำหรับผลลัพธ์การอัปโหลด CSV"""
from uuid import UUID

from pydantic import BaseModel


class UploadResultOut(BaseModel):
    batch_id: UUID
    sensor_id: UUID
    # จำนวนแถวที่ import สำเร็จ / ที่ถูกข้าม (timestamp หรือ temperature อ่านไม่ได้)
    row_count: int
    skipped_count: int
