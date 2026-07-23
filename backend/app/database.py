"""จัดการ SQLAlchemy engine + session สำหรับ Postgres"""
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

_settings = get_settings()

# สร้าง engine ตัวเดียวใช้ตลอดอายุแอป — pre_ping กันคอนเนกชันหลุด
engine = create_engine(_settings.database_url, pool_pre_ping=True, future=True)

# factory สำหรับสร้าง session ใน request แต่ละครั้ง
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """คลาสฐานของ ORM model ทั้งหมด"""
    pass


def get_db() -> Generator[Session, None, None]:
    # dependency ให้ FastAPI ฉีด session และปิดให้อัตโนมัติเมื่อจบ request
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
