"""ตาราง customers — ระดับบนสุดของลำดับชั้น (เช่น LG, TKM)"""
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, String, func
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Customer(Base):
    __tablename__ = "customers"

    # PK เป็น UUID เพื่อให้ merge/sync ข้ามระบบได้สะดวก
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    name: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # ลบ customer แล้วให้ factory ที่อยู่ใต้ก็ถูกลบตาม (cascade ที่ระดับ DB จัดการ)
    factories: Mapped[list["Factory"]] = relationship(
        back_populates="customer", cascade="all, delete-orphan", passive_deletes=True
    )
