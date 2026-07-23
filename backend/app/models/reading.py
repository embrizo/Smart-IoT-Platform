"""ตาราง readings — time-series ค่าที่วัดได้ (แถวเยอะ ใช้ bigserial เป็น PK)"""
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import BigInteger, DateTime, ForeignKey, Index, Numeric, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Reading(Base):
    __tablename__ = "readings"

    # bigserial เพราะแถวเยอะและเขียนแบบ append-only เป็นหลัก
    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    sensor_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("sensors.id", ondelete="CASCADE"),
        nullable=False,
    )
    # เวลาที่บันทึกค่าจริง (ไม่ใช่เวลาที่ ingest)
    ts: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    value: Mapped[Decimal] = mapped_column(Numeric, nullable=False)
    # NORMAL | HIGH | LOW — คำนวณจาก threshold ตอน ingest
    status: Mapped[str | None] = mapped_column(String, nullable=True)
    # อ้างอิง batch การอัปโหลด — เผื่อลบทีเดียวทั้งชุดได้ตอนอิมพอร์ตพลาด
    batch_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("upload_batches.id", ondelete="SET NULL"),
        nullable=True,
    )

    sensor: Mapped["Sensor"] = relationship(back_populates="readings")
    batch: Mapped["UploadBatch | None"] = relationship(back_populates="readings")

    # index หลักสำหรับ query แดชบอร์ด: readings ของ sensor ตามช่วงเวลา
    __table_args__ = (Index("readings_sensor_ts_idx", "sensor_id", "ts"),)
