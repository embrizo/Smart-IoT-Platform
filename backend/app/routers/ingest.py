"""endpoint สำหรับอัปโหลด CSV เข้า sensor หนึ่งตัว + ลบ batch ที่ import ผิดพลาด

การ normalize คอลัมน์เอามาจาก src/context/DataContext.jsx (บรรทัด 20-58) ฝั่ง frontend เดิม:
ตัดเครื่องหมายคำพูดออกจากหัวคอลัมน์, ตัด artifact แบบ ="NORMAL", รับคอลัมน์ TimeStamp/Temperature
แบบไม่สนตัวพิมพ์ใหญ่-เล็ก แต่ต่างจากเดิมตรงที่ **ไม่ใช้ High/Low/Status จากไฟล์ CSV** —
threshold มาจาก sensor เท่านั้น (ตาม ImplementationPlan section 5)
"""
import io
from uuid import UUID

import pandas as pd
from fastapi import APIRouter, File, HTTPException, UploadFile, status

from app.deps import CurrentUser, DbSession
from app.models import Reading, Sensor, UploadBatch
from app.schemas.ingest import UploadResultOut

router = APIRouter(tags=["ingest"])

# เวลาในไฟล์ CSV เป็นเวลาไทย (naive) เสมอ — localize แล้วแปลงเป็น UTC ก่อนเก็บ
# (ตามการตัดสินใจเรื่อง timezone: เก็บ UTC ใน DB, แสดงผลเป็น Asia/Bangkok ฝั่ง frontend)
SOURCE_TZ = "Asia/Bangkok"


def _clean_cell(v):
    # ตัด whitespace และ artifact รูปแบบ ="..." ที่มากับ export บางระบบ (เช่น ="NORMAL")
    if not isinstance(v, str):
        return v
    v = v.strip()
    if v.startswith('="'):
        v = v[2:]
    if v.endswith('"'):
        v = v[:-1]
    return v


def parse_csv(content: bytes) -> tuple[pd.DataFrame, int]:
    """คืน (dataframe ที่มีคอลัมน์ ts/temp พร้อมใช้, จำนวนแถวทั้งหมดก่อนกรอง)"""
    text = content.decode("utf-8-sig")  # utf-8-sig ตัด BOM ที่ Excel ชอบใส่นำหน้าไฟล์
    df = pd.read_csv(io.StringIO(text), dtype=str)
    df.columns = [c.strip().strip('"') for c in df.columns]
    for col in df.columns:
        df[col] = df[col].map(_clean_cell)

    # หาคอลัมน์ TimeStamp/Temperature แบบไม่สนตัวพิมพ์ใหญ่-เล็ก
    ts_col = next((c for c in df.columns if c.lower() == "timestamp"), None)
    temp_col = next((c for c in df.columns if c.lower() == "temperature"), None)
    if ts_col is None or temp_col is None:
        raise ValueError("CSV must contain TimeStamp and Temperature columns")

    total_rows = len(df)
    out = pd.DataFrame({
        "ts": pd.to_datetime(df[ts_col], errors="coerce"),
        "temp": pd.to_numeric(df[temp_col], errors="coerce"),
    })
    out = out.dropna(subset=["ts", "temp"])

    # localize เป็นเวลาไทยแล้วแปลงเป็น UTC — ให้ทุกแถวมี tzinfo ชัดเจนก่อน insert
    out["ts"] = out["ts"].dt.tz_localize(SOURCE_TZ).dt.tz_convert("UTC")
    return out, total_rows


def _compute_status(value: float, high, low) -> str:
    if high is not None and value > float(high):
        return "HIGH"
    if low is not None and value < float(low):
        return "LOW"
    return "NORMAL"


@router.post("/sensors/{sensor_id}/upload", response_model=UploadResultOut, status_code=status.HTTP_201_CREATED)
async def upload_csv(
    sensor_id: UUID,
    db: DbSession,
    _: CurrentUser,
    file: UploadFile = File(...),
):
    sensor = db.get(Sensor, sensor_id)
    if not sensor:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Sensor not found")

    content = await file.read()
    try:
        df, total_rows = parse_csv(content)
    except ValueError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=str(e)) from e

    if df.empty:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            detail="No valid rows found (need parseable TimeStamp and Temperature values)",
        )

    batch = UploadBatch(sensor_id=sensor_id, file_name=file.filename, row_count=len(df))
    db.add(batch)
    db.flush()  # ให้ batch.id ถูกสร้างก่อนใช้อ้างอิงใน readings

    # bulk insert ผ่าน Core insert แทน ORM ทีละแถว — ไฟล์เป็นหมื่นแถวจะช้ามากถ้า add() ทีละ object
    rows = [
        {
            "sensor_id": sensor_id,
            "ts": row.ts.to_pydatetime(),
            "value": float(row.temp),
            "status": _compute_status(float(row.temp), sensor.high_threshold, sensor.low_threshold),
            "batch_id": batch.id,
        }
        for row in df.itertuples()
    ]
    db.execute(Reading.__table__.insert(), rows)
    db.commit()

    return UploadResultOut(
        batch_id=batch.id,
        sensor_id=sensor_id,
        row_count=len(rows),
        skipped_count=total_rows - len(rows),
    )


@router.delete("/batches/{batch_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_batch(batch_id: UUID, db: DbSession, _: CurrentUser):
    batch = db.get(UploadBatch, batch_id)
    if not batch:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Batch not found")
    # ลบ readings ของ batch นี้ก่อน — FK เป็น ON DELETE SET NULL ไม่ใช่ CASCADE
    # เพราะปกติเราไม่อยากให้การลบ batch ลบข้อมูลจริงทิ้งเงียบ ๆ แต่ endpoint นี้มีไว้ "ลบ import ที่ผิดพลาด" โดยเจตนา
    db.query(Reading).filter(Reading.batch_id == batch_id).delete(synchronize_session=False)
    db.delete(batch)
    db.commit()
