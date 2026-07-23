"""CRUD สำหรับ factories — list กรองด้วย ?customer_id="""
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import CurrentUser, DbSession
from app.models import Customer, Factory
from app.schemas.factory import FactoryCreate, FactoryOut, FactoryUpdate

router = APIRouter(prefix="/factories", tags=["factories"])


@router.get("", response_model=list[FactoryOut])
def list_factories(db: DbSession, _: CurrentUser, customer_id: UUID | None = None):
    # ถ้ามี customer_id ส่งมา — กรองเฉพาะโรงงานของลูกค้ารายนั้น
    stmt = select(Factory).order_by(Factory.created_at.desc())
    if customer_id:
        stmt = stmt.where(Factory.customer_id == customer_id)
    return db.scalars(stmt).all()


@router.post("", response_model=FactoryOut, status_code=status.HTTP_201_CREATED)
def create_factory(payload: FactoryCreate, db: DbSession, _: CurrentUser):
    # ตรวจว่ามีลูกค้าเจ้าของอยู่จริงก่อนสร้าง — ป้องกัน FK error ที่ยากอ่าน
    if not db.get(Customer, payload.customer_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Customer not found")
    obj = Factory(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/{factory_id}", response_model=FactoryOut)
def get_factory(factory_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Factory, factory_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Factory not found")
    return obj


@router.patch("/{factory_id}", response_model=FactoryOut)
def update_factory(factory_id: UUID, payload: FactoryUpdate, db: DbSession, _: CurrentUser):
    obj = db.get(Factory, factory_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Factory not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{factory_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_factory(factory_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Factory, factory_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Factory not found")
    db.delete(obj)
    db.commit()
