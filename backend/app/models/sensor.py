"""ตาราง sensors — ตัวเซนเซอร์ (leaf ของลำดับชั้น) พร้อม threshold ประจำตัว"""
from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, Numeric, String, func
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Sensor(Base):
    __tablename__ = "sensors"

    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    machine_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("machines.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    # ชนิดของค่าที่วัด — temperature | vibration | speed …
    metric: Mapped[str] = mapped_column(String, nullable=False, default="temperature")
    unit: Mapped[str | None] = mapped_column(String, nullable=True, default="°C")

    # เกณฑ์ HIGH/LOW ประจำเซนเซอร์ (แทนคอลัมน์ High/Low ที่เคยอยู่รายแถวใน CSV)
    high_threshold: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    low_threshold: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    machine: Mapped["Machine"] = relationship(back_populates="sensors")
    readings: Mapped[list["Reading"]] = relationship(
        back_populates="sensor", cascade="all, delete-orphan", passive_deletes=True
    )
    batches: Mapped[list["UploadBatch"]] = relationship(
        back_populates="sensor", cascade="all, delete-orphan", passive_deletes=True
    )
