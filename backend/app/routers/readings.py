"""Endpoint สำหรับดึง readings + สถิติของเซนเซอร์"""
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import Integer, case, cast, func, select

from app.deps import CurrentUser, DbSession
from app.models import Reading, Sensor
from app.schemas.reading import ReadingOut, SensorStatsOut

# ไม่ตั้ง prefix — เพื่อให้ path สื่อความหมายชัด (/sensors/{id}/readings, .../stats)
router = APIRouter(tags=["readings"])


def _ensure_sensor_exists(db, sensor_id: UUID) -> None:
    # helper กลาง — ทั้ง list และ stats ต้องเช็ก 404 เหมือนกัน
    if not db.get(Sensor, sensor_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Sensor not found")


@router.get("/sensors/{sensor_id}/readings", response_model=list[ReadingOut])
def list_readings(
    sensor_id: UUID,
    db: DbSession,
    _: CurrentUser,
    # alias "from" เพราะ from เป็น keyword ของ Python — ตั้ง alias เพื่อรับใน query string
    from_: datetime | None = Query(None, alias="from"),
    to: datetime | None = None,
    # จำกัด limit ไม่ให้ดึงข้อมูลมหาศาลใน request เดียว — ตั้งเพดานที่ 100k
    limit: int = Query(1000, ge=1, le=100000),
):
    _ensure_sensor_exists(db, sensor_id)

    stmt = select(Reading).where(Reading.sensor_id == sensor_id).order_by(Reading.ts)
    if from_:
        stmt = stmt.where(Reading.ts >= from_)
    if to:
        stmt = stmt.where(Reading.ts <= to)
    stmt = stmt.limit(limit)
    return db.scalars(stmt).all()


@router.get("/sensors/{sensor_id}/stats", response_model=SensorStatsOut)
def get_sensor_stats(
    sensor_id: UUID,
    db: DbSession,
    _: CurrentUser,
    from_: datetime | None = Query(None, alias="from"),
    to: datetime | None = None,
):
    _ensure_sensor_exists(db, sensor_id)

    # สร้างเงื่อนไข WHERE เดียวใช้ร่วมกัน — ประกอบไปเรื่อย ๆ ตาม query param
    filters = [Reading.sensor_id == sensor_id]
    if from_:
        filters.append(Reading.ts >= from_)
    if to:
        filters.append(Reading.ts <= to)

    # helper: นับจำนวนแถวที่ status = ค่าที่ระบุ (ใช้ CASE-SUM แทน COUNT FILTER เพื่อพกพา)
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

    return SensorStatsOut(
        count=row.count or 0,
        min=row.min,
        max=row.max,
        avg=row.avg,
        stddev=row.stddev,
        ts_min=row.ts_min,
        ts_max=row.ts_max,
        normal_count=row.normal_count or 0,
        high_count=row.high_count or 0,
        low_count=row.low_count or 0,
    )
