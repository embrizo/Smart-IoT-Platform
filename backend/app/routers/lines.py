"""CRUD สำหรับ production_lines — list กรองด้วย ?factory_id="""
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import CurrentUser, DbSession
from app.models import Factory, ProductionLine
from app.schemas.production_line import (
    ProductionLineCreate,
    ProductionLineOut,
    ProductionLineUpdate,
)

# URL segment เขียนสั้นเป็น /lines — สอดคล้องกับ frontend routing (/l/:lineId)
router = APIRouter(prefix="/lines", tags=["production_lines"])


@router.get("", response_model=list[ProductionLineOut])
def list_lines(db: DbSession, _: CurrentUser, factory_id: UUID | None = None):
    stmt = select(ProductionLine).order_by(ProductionLine.created_at.desc())
    if factory_id:
        stmt = stmt.where(ProductionLine.factory_id == factory_id)
    return db.scalars(stmt).all()


@router.post("", response_model=ProductionLineOut, status_code=status.HTTP_201_CREATED)
def create_line(payload: ProductionLineCreate, db: DbSession, _: CurrentUser):
    if not db.get(Factory, payload.factory_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Factory not found")
    obj = ProductionLine(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/{line_id}", response_model=ProductionLineOut)
def get_line(line_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(ProductionLine, line_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Line not found")
    return obj


@router.patch("/{line_id}", response_model=ProductionLineOut)
def update_line(line_id: UUID, payload: ProductionLineUpdate, db: DbSession, _: CurrentUser):
    obj = db.get(ProductionLine, line_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Line not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{line_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_line(line_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(ProductionLine, line_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Line not found")
    db.delete(obj)
    db.commit()
