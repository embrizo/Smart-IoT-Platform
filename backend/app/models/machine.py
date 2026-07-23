"""ตาราง machines — เครื่องจักรในแต่ละสายการผลิต"""
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Machine(Base):
    __tablename__ = "machines"

    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    line_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("production_lines.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    # ประเภทเครื่อง (air_washer, fan, conveyor, …) — ปล่อยเป็น free-form ก่อน
    type: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    line: Mapped["ProductionLine"] = relationship(back_populates="machines")
    sensors: Mapped[list["Sensor"]] = relationship(
        back_populates="machine", cascade="all, delete-orphan", passive_deletes=True
    )
