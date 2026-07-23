"""กราฟของ agent — ReAct loop ที่สร้างเองด้วย LangGraph core primitives (StateGraph)

หมายเหตุ: ตอนแรกตั้งใจใช้ langgraph.prebuilt.create_react_agent (หรือ langchain.agents.create_agent
ในเวอร์ชันใหม่) แต่ ณ ตอนที่เขียนโค้ดนี้ langchain 1.3.14 ต้องการ ToolCallTransformer จาก
langgraph-prebuilt ซึ่งยังไม่มีใน langgraph-prebuilt 1.1.0 ที่เผยแพร่จริงบน PyPI (dependency
ไม่ตรงกันข้าม package) จึงสร้าง ReAct loop เองด้วย StateGraph ซึ่งเป็น API หลักที่เสถียรกว่า
"""
import logging
from typing import Annotated, TypedDict

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage, ToolMessage
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages

from app.agent.llm import get_llm
from app.agent.tools import TOOLS

logger = logging.getLogger("agent.graph")

# เพดานจำนวนรอบ tool-call ต่อคำถามหนึ่งครั้ง กัน loop ยาวเกินไป/ค่าใช้จ่ายบานปลาย (guardrail ตาม DevPlan)
MAX_ITERATIONS = 8

TOOLS_BY_NAME = {t.name: t for t in TOOLS}


class AgentState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]


def _agent_node(state: AgentState):
    # bind tools ทุกครั้งที่ node ทำงาน — get_llm() คืน instance ใหม่เบาๆ ไม่ได้เรียก API จริง
    llm_with_tools = get_llm().bind_tools(TOOLS)
    response = llm_with_tools.invoke(state["messages"])
    return {"messages": [response]}


def _tools_node(state: AgentState):
    last = state["messages"][-1]
    tool_messages = []
    for call in last.tool_calls:
        tool = TOOLS_BY_NAME.get(call["name"])
        if tool is None:
            result = f"error: unknown tool '{call['name']}'"
        else:
            try:
                result = tool.invoke(call["args"])
            except Exception as e:  # กัน tool พังแล้วทั้ง request ล้ม — ส่ง error กลับให้ model แทน
                result = f"error running tool: {e}"
        tool_messages.append(ToolMessage(content=str(result), tool_call_id=call["id"]))
    return {"messages": tool_messages}


def _should_continue(state: AgentState):
    last = state["messages"][-1]
    if isinstance(last, AIMessage) and last.tool_calls:
        return "tools"
    return END


def _build_graph():
    graph = StateGraph(AgentState)
    graph.add_node("agent", _agent_node)
    graph.add_node("tools", _tools_node)
    graph.add_edge(START, "agent")
    graph.add_conditional_edges("agent", _should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")
    return graph.compile()


_graph = None


def _get_graph():
    global _graph
    if _graph is None:
        _graph = _build_graph()
    return _graph


def _extract_text(content) -> str:
    # ChatGoogleGenerativeAI บางครั้งคืน content เป็น list ของ content block
    # (เช่น [{'type': 'text', 'text': '...'}]) แทนที่จะเป็น string ตรง ๆ — ต้องรวมเฉพาะ block ประเภท text
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = [
            block.get("text", "")
            for block in content
            if isinstance(block, dict) and block.get("type") == "text"
        ]
        return "".join(parts)
    return str(content)


def run_agent(question: str, system_prompt: str) -> str:
    graph = _get_graph()
    messages = [SystemMessage(content=system_prompt), HumanMessage(content=question)]
    # recursion_limit นับ step ของกราฟ (agent+tools สลับกัน) คูณ 2 ให้ครอบคลุม MAX_ITERATIONS รอบจริง
    result = graph.invoke({"messages": messages}, config={"recursion_limit": MAX_ITERATIONS * 2})
    final_message = result["messages"][-1]
    logger.info("agent finished: %d total messages", len(result["messages"]))
    return _extract_text(final_message.content)
