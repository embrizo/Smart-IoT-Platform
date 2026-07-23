"""CRUD สำหรับ sensors — list กรองด้วย ?machine_id="""
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import CurrentUser, DbSession
from app.models import Machine, Sensor
from app.schemas.sensor import SensorCreate, SensorOut, SensorUpdate

router = APIRouter(prefix="/sensors", tags=["sensors"])


@router.get("", response_model=list[SensorOut])
def list_sensors(db: DbSession, _: CurrentUser, machine_id: UUID | None = None):
    stmt = select(Sensor).order_by(Sensor.created_at.desc())
    if machine_id:
        stmt = stmt.where(Sensor.machine_id == machine_id)
    return db.scalars(stmt).all()


@router.post("", response_model=SensorOut, status_code=status.HTTP_201_CREATED)
def create_sensor(payload: SensorCreate, db: DbSession, _: CurrentUser):
    if not db.get(Machine, payload.machine_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Machine not found")
    obj = Sensor(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/{sensor_id}", response_model=SensorOut)
def get_sensor(sensor_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Sensor, sensor_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Sensor not found")
    return obj


@router.patch("/{sensor_id}", response_model=SensorOut)
def update_sensor(sensor_id: UUID, payload: SensorUpdate, db: DbSession, _: CurrentUser):
    obj = db.get(Sensor, sensor_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Sensor not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{sensor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_sensor(sensor_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Sensor, sensor_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Sensor not found")
    db.delete(obj)
    db.commit()
