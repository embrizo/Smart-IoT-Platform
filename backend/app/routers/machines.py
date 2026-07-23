"""CRUD สำหรับ machines — list กรองด้วย ?line_id="""
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import CurrentUser, DbSession
from app.models import Machine, ProductionLine
from app.schemas.machine import MachineCreate, MachineOut, MachineUpdate

router = APIRouter(prefix="/machines", tags=["machines"])


@router.get("", response_model=list[MachineOut])
def list_machines(db: DbSession, _: CurrentUser, line_id: UUID | None = None):
    stmt = select(Machine).order_by(Machine.created_at.desc())
    if line_id:
        stmt = stmt.where(Machine.line_id == line_id)
    return db.scalars(stmt).all()


@router.post("", response_model=MachineOut, status_code=status.HTTP_201_CREATED)
def create_machine(payload: MachineCreate, db: DbSession, _: CurrentUser):
    if not db.get(ProductionLine, payload.line_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Line not found")
    obj = Machine(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/{machine_id}", response_model=MachineOut)
def get_machine(machine_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Machine, machine_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Machine not found")
    return obj


@router.patch("/{machine_id}", response_model=MachineOut)
def update_machine(machine_id: UUID, payload: MachineUpdate, db: DbSession, _: CurrentUser):
    obj = db.get(Machine, machine_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Machine not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{machine_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_machine(machine_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Machine, machine_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Machine not found")
    db.delete(obj)
    db.commit()
