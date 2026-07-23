"""initial schema — สร้าง 7 ตารางตาม ImplementationPlan section 5

Revision ID: 0001_initial
Revises:
Create Date: 2026-07-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# ตัวระบุ revision
revision: str = "0001_initial"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # customers — ระดับบนสุด
    op.create_table(
        "customers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
    )

    # factories — โรงงานของลูกค้า
    op.create_table(
        "factories",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("customer_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("customers.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("location", sa.String(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_factories_customer_id", "factories", ["customer_id"])

    # production_lines — สายการผลิตในโรงงาน
    op.create_table(
        "production_lines",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("factory_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("factories.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("description", sa.String(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_production_lines_factory_id", "production_lines", ["factory_id"])

    # machines — เครื่องจักรใน line
    op.create_table(
        "machines",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("line_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("production_lines.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("type", sa.String(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_machines_line_id", "machines", ["line_id"])

    # sensors — ตัววัดค่า พร้อม threshold ประจำตัว
    op.create_table(
        "sensors",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("machine_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("machines.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("metric", sa.String(), nullable=False, server_default="temperature"),
        sa.Column("unit", sa.String(), nullable=True, server_default="°C"),
        sa.Column("high_threshold", sa.Numeric(), nullable=True),
        sa.Column("low_threshold", sa.Numeric(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_sensors_machine_id", "sensors", ["machine_id"])

    # upload_batches — สร้างก่อน readings เพราะ readings อ้างอิงถึง
    op.create_table(
        "upload_batches",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("sensor_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("sensors.id", ondelete="CASCADE"), nullable=False),
        sa.Column("file_name", sa.String(), nullable=True),
        sa.Column("row_count", sa.Integer(), nullable=True),
        sa.Column("uploaded_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_upload_batches_sensor_id", "upload_batches", ["sensor_id"])

    # readings — time-series (bigserial + composite index)
    op.create_table(
        "readings",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("sensor_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("sensors.id", ondelete="CASCADE"), nullable=False),
        sa.Column("ts", sa.DateTime(timezone=True), nullable=False),
        sa.Column("value", sa.Numeric(), nullable=False),
        sa.Column("status", sa.String(), nullable=True),
        sa.Column("batch_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("upload_batches.id", ondelete="SET NULL"), nullable=True),
    )
    # index หลักของ dashboard: ค้น readings ตาม sensor + ช่วงเวลา
    op.create_index("readings_sensor_ts_idx", "readings", ["sensor_id", "ts"])


def downgrade() -> None:
    # ลำดับ drop ต้องกลับด้าน — ตัวลูกลบก่อน แล้วค่อยตัวพ่อ
    op.drop_index("readings_sensor_ts_idx", table_name="readings")
    op.drop_table("readings")
    op.drop_index("ix_upload_batches_sensor_id", table_name="upload_batches")
    op.drop_table("upload_batches")
    op.drop_index("ix_sensors_machine_id", table_name="sensors")
    op.drop_table("sensors")
    op.drop_index("ix_machines_line_id", table_name="machines")
    op.drop_table("machines")
    op.drop_index("ix_production_lines_factory_id", table_name="production_lines")
    op.drop_table("production_lines")
    op.drop_index("ix_factories_customer_id", table_name="factories")
    op.drop_table("factories")
    op.drop_table("customers")
