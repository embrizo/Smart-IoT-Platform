"""จุดเริ่มของแอป FastAPI — ประกอบ CORS, health check, และผูก router ทั้งหมด"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings

# นำเข้า model เพื่อให้ SQLAlchemy รู้จักทุกตาราง (สำคัญมากสำหรับ Alembic autogenerate)
from app import models  # noqa: F401
from app.routers import assistant, customers, factories, ingest, lines, machines, readings, sensors

settings = get_settings()

app = FastAPI(
    title="Smart IoT Platform API",
    description="REST + LangGraph AI สำหรับแดชบอร์ดเซนเซอร์แบบหลายลูกค้า",
    version="0.1.0",
)

# CORS — อนุญาตให้ frontend (Vite dev server) เรียก API ได้
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["meta"])
def health() -> dict[str, str]:
    # endpoint ง่าย ๆ ไว้ตรวจว่าเซิร์ฟเวอร์ยังตอบสนอง
    return {"status": "ok"}


# ผูก router ของแต่ละ resource — ลำดับตามลำดับชั้น customer→sensor + readings ท้ายสุด
app.include_router(customers.router)
app.include_router(factories.router)
app.include_router(lines.router)
app.include_router(machines.router)
app.include_router(sensors.router)
app.include_router(readings.router)
app.include_router(ingest.router)
app.include_router(assistant.router)
