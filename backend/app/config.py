"""ค่าตั้งค่าของแอป — อ่านจากไฟล์ .env ผ่าน pydantic-settings"""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# หา path ของ .env จากตำแหน่งของไฟล์นี้ (backend/app/config.py -> backend/.env)
# กันปัญหาเรื่อง current working directory ตอนรัน uvicorn/alembic จากตำแหน่งอื่น
_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    # URL ของฐานข้อมูล Postgres
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/sensor_dashboard"

    # API key ของ Google AI (Gemini) — ใช้กับ AI assistant (Phase 6)
    google_api_key: str = ""

    # รายการ origin ที่อนุญาต (คั่นด้วย ,) — เอาไปตั้ง CORS
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(env_file=_ENV_PATH, case_sensitive=False, extra="ignore")

    @property
    def cors_origins(self) -> list[str]:
        # แยก string เป็น list แล้วตัดช่องว่างส่วนเกินออก
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    # แคชไว้เพื่อไม่ต้องอ่าน .env ซ้ำทุกครั้งที่เรียก
    return Settings()
