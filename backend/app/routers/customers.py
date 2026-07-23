"""CRUD สำหรับ customers — ต้นแบบของ router ทุกตัว"""
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import CurrentUser, DbSession
from app.models import Customer
from app.schemas.customer import CustomerCreate, CustomerOut, CustomerUpdate

router = APIRouter(prefix="/customers", tags=["customers"])


@router.get("", response_model=list[CustomerOut])
def list_customers(db: DbSession, _: CurrentUser):
    # เรียงล่าสุดขึ้นก่อน — สะดวกให้ UI แสดงลูกค้าใหม่ก่อน
    return db.scalars(select(Customer).order_by(Customer.created_at.desc())).all()


@router.post("", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
def create_customer(payload: CustomerCreate, db: DbSession, _: CurrentUser):
    obj = Customer(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(customer_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Customer, customer_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Customer not found")
    return obj


@router.patch("/{customer_id}", response_model=CustomerOut)
def update_customer(customer_id: UUID, payload: CustomerUpdate, db: DbSession, _: CurrentUser):
    obj = db.get(Customer, customer_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Customer not found")
    # exclude_unset — อัปเดตเฉพาะฟิลด์ที่ client ส่งมาจริง (partial update)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer(customer_id: UUID, db: DbSession, _: CurrentUser):
    obj = db.get(Customer, customer_id)
    if not obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Customer not found")
    # ลบ customer → factory/line/machine/sensor/readings ทั้งหมดใต้ทรีถูกลบตาม (CASCADE ที่ DB)
    db.delete(obj)
    db.commit()
