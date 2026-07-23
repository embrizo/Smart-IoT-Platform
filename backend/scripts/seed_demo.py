"""สคริปต์ seed ข้อมูลตัวอย่าง — สร้าง DEMO_TENANT → Factory → Line → Machine → 2 sensors
แล้ว import ไฟล์ csv_data/TUAIRWASHER_*.csv สองไฟล์เข้าไปเป็น readings จริง

ใช้สำหรับทดสอบ Phase 4 (sensor dashboard) ก่อนที่ Phase 5 (CSV ingest endpoint) จะเสร็จ
โลจิกการ parse ตรงนี้จะถูกย้ายไปเป็น routers/ingest.py ใน Phase 5

รันด้วย: .venv/Scripts/python.exe scripts/seed_demo.py
"""
import sys
from datetime import datetime
from pathlib import Path
from uuid import uuid4

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import SessionLocal
from app.models import Customer, Factory, Machine, ProductionLine, Reading, Sensor, UploadBatch

CSV_DIR = Path(__file__).resolve().parent.parent.parent / "csv_data"
HIGH_THRESHOLD = 80.0
LOW_THRESHOLD = 15.0

# ไฟล์ CSV ตัวอย่าง -> ชื่อเซนเซอร์ที่จะสร้าง
SENSOR_FILES = {
    "Supply Fan K Temperature": "TUAIRWASHER_SupplyFanK_Temperature_2026-06-18T12-42-19.csv",
    "Supply Fan L Temperature": "TUAIRWASHER_SupplyFanL_Temperature_2026-06-18T15-05-48.csv",
}


def parse_csv(path: Path) -> pd.DataFrame:
    # อ่าน CSV ตรง ๆ ด้วย pandas — เอาเฉพาะ TimeStamp/Temperature (ไม่ใช้ High/Low/Status ของไฟล์เดิม)
    df = pd.read_csv(path, encoding="utf-8-sig")
    df.columns = [c.strip().strip('"') for c in df.columns]
    df["TimeStamp"] = pd.to_datetime(df["TimeStamp"])
    df["Temperature"] = pd.to_numeric(df["Temperature"], errors="coerce")
    df = df.dropna(subset=["TimeStamp", "Temperature"])
    return df[["TimeStamp", "Temperature"]]


def compute_status(value: float) -> str:
    if value > HIGH_THRESHOLD:
        return "HIGH"
    if value < LOW_THRESHOLD:
        return "LOW"
    return "NORMAL"


def main():
    db = SessionLocal()
    try:
        # ลบของเก่าถ้ามี (idempotent — รันซ้ำได้)
        existing = db.query(Customer).filter(Customer.name == "DEMO_TENANT").first()
        if existing:
            print(f"Removing existing DEMO_TENANT ({existing.id}) for a clean reseed...")
            db.delete(existing)
            db.commit()

        customer = Customer(name="DEMO_TENANT")
        factory = Factory(customer=customer, name="Rayong Plant", location="Rayong, Thailand")
        line = ProductionLine(factory=factory, name="Line 1")
        machine = Machine(line=line, name="Air Washer", type="air_washer")
        db.add_all([customer, factory, line, machine])
        db.flush()  # ให้ id ถูกสร้างก่อน insert readings

        for sensor_name, filename in SENSOR_FILES.items():
            csv_path = CSV_DIR / filename
            if not csv_path.exists():
                print(f"SKIP {sensor_name}: file not found -> {csv_path}")
                continue

            sensor = Sensor(
                machine=machine, name=sensor_name, metric="temperature", unit="°C",
                high_threshold=HIGH_THRESHOLD, low_threshold=LOW_THRESHOLD,
            )
            db.add(sensor)
            db.flush()

            df = parse_csv(csv_path)
            batch = UploadBatch(sensor_id=sensor.id, file_name=filename, row_count=len(df))
            db.add(batch)
            db.flush()

            # bulk insert ผ่าน Core insert (เร็วกว่า ORM ทีละแถวมาก) — ตาม risk ที่ระบุใน DevPlan
            rows = [
                {
                    "sensor_id": sensor.id,
                    "ts": ts.to_pydatetime(),
                    "value": float(temp),
                    "status": compute_status(float(temp)),
                    "batch_id": batch.id,
                }
                for ts, temp in zip(df["TimeStamp"], df["Temperature"])
            ]
            db.execute(Reading.__table__.insert(), rows)
            db.commit()
            print(f"Seeded {sensor_name}: {len(rows)} readings -> sensor_id={sensor.id}")

        print(f"\nDone. customer_id={customer.id} factory_id={factory.id} line_id={line.id} machine_id={machine.id}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
