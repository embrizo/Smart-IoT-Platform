"""LLM client (Gemini ผ่าน Google AI API) — สร้างตอนถูกเรียกใช้จริงเท่านั้น (lazy)
เพื่อไม่ให้แอปพังตอน import ถ้ายังไม่ได้ตั้ง GOOGLE_API_KEY (ใช้ endpoint อื่นได้ตามปกติ)
"""
from langchain_google_genai import ChatGoogleGenerativeAI

from app.config import get_settings

MODEL_NAME = "gemini-3.1-flash-lite"


def get_llm(temperature: float = 0) -> ChatGoogleGenerativeAI:
    settings = get_settings()
    if not settings.google_api_key.strip():
        raise RuntimeError(
            "GOOGLE_API_KEY is not set. Add it to backend/.env to enable the AI assistant."
        )
    return ChatGoogleGenerativeAI(
        model=MODEL_NAME,
        google_api_key=settings.google_api_key,
        temperature=temperature,
        max_output_tokens=1024,
    )
