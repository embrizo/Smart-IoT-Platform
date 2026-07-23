"""เครื่องมือ (tools) ของ AI assistant — อ่านข้อมูลอย่างเดียว ห้ามเขียน/ลบ/แก้ไข

แต่ละ tool เปิด DB session ของตัวเอง (ไม่ผูกกับ request ของ FastAPI) เพราะถูกเรียกจากภายใน
LangGraph loop ซึ่งทำงานนอก request lifecycle ปกติ
"""
import logging
from datetime import datetime
from uuid import UUID

from langchain_core.tools import tool
from sqlalchemy import Integer, case, cast, func, select

from app.database import SessionLocal
from app.models import Customer, Factory, Machine, ProductionLine, Reading, Sensor

logger = logging.getLogger("agent.tools")

# เพดานจำนวนแถวที่ส่งกลับให้ LLM — กัน context ระเบิดถ้าถามช่วงเวลากว้าง ๆ (ตาม guardrail ใน DevPlan)
MAX_READINGS_FOR_LLM = 200
MAX_ALERTS_FOR_LLM = 100

LEVEL_MODELS = {
    "customers": (Customer, None),
    "factories": (Factory, "customer_id"),
    "lines": (ProductionLine, "factory_id"),
    "machines": (Machine, "line_id"),
    "sensors": (Sensor, "machine_id"),
}


def _parse_uuid(value: str | None) -> UUID | None:
    if not value:
        return None
    try:
        return UUID(value)
    except ValueError:
        return None


def _parse_dt(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value)
    except ValueError:
        return None


@tool
def list_hierarchy(level: str, parent_id: str | None = None) -> list[dict]:
    """List entities at one level of the hierarchy: customers, factories, lines, machines, or sensors.
    Pass parent_id to filter to children of a specific parent (e.g. factories under one customer_id).
    Use this first when you need an entity's id before calling other tools."""
    logger.info("tool_call list_hierarchy level=%s parent_id=%s", level, parent_id)
    if level not in LEVEL_MODELS:
        return [{"error": f"invalid level '{level}', must be one of {list(LEVEL_MODELS)}"}]
    model, parent_field = LEVEL_MODELS[level]

    db = SessionLocal()
    try:
        stmt = select(model)
        if parent_field and parent_id:
            pid = _parse_uuid(parent_id)
            if pid is None:
                return [{"error": f"invalid parent_id '{parent_id}'"}]
            stmt = stmt.where(getattr(model, parent_field) == pid)
        rows = db.scalars(stmt).all()
        return [{"id": str(r.id), "name": r.name} for r in rows]
    finally:
        db.close()


@tool
def query_readings(sensor_id: str, from_: str | None = None, to: str | None = None, limit: int = 100) -> dict:
    """Fetch raw readings for one sensor within an optional ISO-8601 time range.
    Capped at 200 rows — use get_stats instead if you need an overview rather than raw values."""
    logger.info("tool_call query_readings sensor_id=%s from_=%s to=%s limit=%s", sensor_id, from_, to, limit)
    sid = _parse_uuid(sensor_id)
    if sid is None:
        return {"error": f"invalid sensor_id '{sensor_id}'"}
    limit = min(limit, MAX_READINGS_FOR_LLM)

    db = SessionLocal()
    try:
        stmt = select(Reading).where(Reading.sensor_id == sid).order_by(Reading.ts)
        f, t = _parse_dt(from_), _parse_dt(to)
        if f:
            stmt = stmt.where(Reading.ts >= f)
        if t:
            stmt = stmt.where(Reading.ts <= t)
        rows = db.scalars(stmt.limit(limit)).all()
        return {
            "count_returned": len(rows),
            "readings": [{"ts": r.ts.isoformat(), "value": float(r.value), "status": r.status} for r in rows],
        }
    finally:
        db.close()


@tool
def get_stats(sensor_id: str, from_: str | None = None, to: str | None = None) -> dict:
    """Compute summary statistics (min/max/avg/stddev, HIGH/LOW/NORMAL counts) for one sensor
    within an optional ISO-8601 time range. Prefer this over query_readings for overview questions."""
    logger.info("tool_call get_stats sensor_id=%s from_=%s to=%s", sensor_id, from_, to)
    sid = _parse_uuid(sensor_id)
    if sid is None:
        return {"error": f"invalid sensor_id '{sensor_id}'"}

    db = SessionLocal()
    try:
        filters = [Reading.sensor_id == sid]
        f, t = _parse_dt(from_), _parse_dt(to)
        if f:
            filters.append(Reading.ts >= f)
        if t:
            filters.append(Reading.ts <= t)

        def count_where(expr):
            return func.coalesce(func.sum(cast(case((expr, 1), else_=0), Integer)), 0)

        row = db.execute(
            select(
                func.count().label("count"),
                func.min(Reading.value).label("min"),
                func.max(Reading.value).label("max"),
                func.avg(Reading.value).label("avg"),
                func.stddev(Reading.value).label("stddev"),
                func.min(Reading.ts).label("ts_min"),
                func.max(Reading.ts).label("ts_max"),
                count_where(Reading.status == "NORMAL").label("normal_count"),
                count_where(Reading.status == "HIGH").label("high_count"),
                count_where(Reading.status == "LOW").label("low_count"),
            ).where(*filters)
        ).one()

        return {
            "count": row.count or 0,
            "min": float(row.min) if row.min is not None else None,
            "max": float(row.max) if row.max is not None else None,
            "avg": float(row.avg) if row.avg is not None else None,
            "stddev": float(row.stddev) if row.stddev is not None else None,
            "ts_min": row.ts_min.isoformat() if row.ts_min else None,
            "ts_max": row.ts_max.isoformat() if row.ts_max else None,
            "normal_count": row.normal_count or 0,
            "high_count": row.high_count or 0,
            "low_count": row.low_count or 0,
        }
    finally:
        db.close()


@tool
def list_alerts(sensor_id: str, from_: str | None = None, to: str | None = None, limit: int = 50) -> dict:
    """List HIGH/LOW (non-NORMAL) readings for one sensor within an optional ISO-8601 time range.
    Capped at 100 rows."""
    logger.info("tool_call list_alerts sensor_id=%s from_=%s to=%s limit=%s", sensor_id, from_, to, limit)
    sid = _parse_uuid(sensor_id)
    if sid is None:
        return {"error": f"invalid sensor_id '{sensor_id}'"}
    limit = min(limit, MAX_ALERTS_FOR_LLM)

    db = SessionLocal()
    try:
        stmt = (
            select(Reading)
            .where(Reading.sensor_id == sid, Reading.status.in_(["HIGH", "LOW"]))
            .order_by(Reading.ts)
        )
        f, t = _parse_dt(from_), _parse_dt(to)
        if f:
            stmt = stmt.where(Reading.ts >= f)
        if t:
            stmt = stmt.where(Reading.ts <= t)
        rows = db.scalars(stmt.limit(limit)).all()
        return {
            "count_returned": len(rows),
            "alerts": [{"ts": r.ts.isoformat(), "value": float(r.value), "status": r.status} for r in rows],
        }
    finally:
        db.close()


TOOLS = [list_hierarchy, query_readings, get_stats, list_alerts]
