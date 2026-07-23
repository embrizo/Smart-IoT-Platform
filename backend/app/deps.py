"""dependency ที่ router ใช้ร่วมกัน — เอาไว้ฉีดผ่าน Depends()"""
from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.database import get_db

# alias เขียนสั้น — ใช้เป็น db: DbSession ในทุก router
DbSession = Annotated[Session, Depends(get_db)]


def current_user() -> None:
    # ตอนนี้ยังไม่มี auth — คืน None ไปก่อน (จะเปลี่ยนเป็น user object ตอน Phase 9)
    return None


CurrentUser = Annotated[None, Depends(current_user)]
