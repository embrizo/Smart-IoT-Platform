"""endpoint ของ AI assistant — รับคำถาม + scope ปัจจุบัน (ID ที่ user กำลังดูอยู่) แล้วส่งให้ agent"""
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.agent.graph import run_agent
from app.deps import CurrentUser

router = APIRouter(tags=["assistant"])


class AssistantScope(BaseModel):
    # ทุกฟิลด์ optional — frontend ส่งมาเท่าที่มีอยู่ใน URL ปัจจุบัน (อาจไม่มีเลยถ้าอยู่หน้า Customers)
    sensor_id: UUID | None = None
    machine_id: UUID | None = None
    line_id: UUID | None = None
    factory_id: UUID | None = None
    customer_id: UUID | None = None


class AssistantRequest(BaseModel):
    question: str
    scope: AssistantScope = Field(default_factory=AssistantScope)


class AssistantResponse(BaseModel):
    answer: str


def _build_system_prompt(scope: AssistantScope) -> str:
    scope_lines = [
        f"{field}: {value}"
        for field, value in scope.model_dump().items()
        if value is not None
    ]
    scope_text = "\n".join(scope_lines) if scope_lines else "(no specific scope — user is browsing the customer list)"

    return f"""You are an assistant for a multi-tenant HVAC/sensor monitoring dashboard.
You can call tools to query the database: list_hierarchy, query_readings, get_stats, list_alerts.
All data access is read-only — you cannot modify anything, and must never claim to have done so.

Readings are stored in UTC. Convert to Asia/Bangkok time (UTC+7) when presenting dates/times,
since all sensors and source data originate from Thailand.

Current navigation scope (IDs the user is currently looking at, if any):
{scope_text}

If the user refers to "this sensor" or similar without giving an explicit id, use the sensor_id
from the scope above. If you need an id you don't have (e.g. to find a sibling sensor), call
list_hierarchy first. Be concise and cite concrete numbers from tool results rather than guessing."""


@router.post("/assistant", response_model=AssistantResponse)
def ask_assistant(payload: AssistantRequest, _: CurrentUser):
    if not payload.question.strip():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="question must not be empty")

    system_prompt = _build_system_prompt(payload.scope)
    try:
        answer = run_agent(payload.question, system_prompt)
    except RuntimeError as e:
        # ANTHROPIC_API_KEY ยังไม่ได้ตั้ง — แจ้งชัดเจนแทนที่จะโยน 500 กำกวม
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e)) from e
    except Exception as e:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, detail=f"Assistant error: {e}") from e

    return AssistantResponse(answer=answer)
