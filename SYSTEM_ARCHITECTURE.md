# Smart IoT Platform — Interactive Requirement Gathering & System Architecture Guide

เอกสารนี้อธิบายสถาปัตยกรรมระบบ (System Architecture) และคู่มือการใช้งาน **Smart IoT Platform** สำหรับเป็น **เครื่องมือลงพื้นที่เก็บ Requirement และสร้างภาพรวมระบบ (Interactive Requirement Gathering Tool)** ร่วมกับลูกค้าในห้องประชุมหรือหน้างานจริง

---

## 1. วัตถุประสงค์หลักในการใช้งาน (Core Purpose)

ในการเข้าพบลูกค้าเพื่อสำรวจความต้องการ (Requirement Discovery Session) การอธิบายด้วยคำพูดหรือกระดาษอาจทำให้มองไม่เห็นภาพกว้างตรงกัน **Smart IoT Platform** ถูกออกแบบมาเพื่อใช้เป็นเครื่องมืออินเทอร์แอคทีฟที่ช่วยให้ผู้จัดทำโครงการ (Solution Architect / Pre-Sale / Consultant):

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                 REQUIREMENT GATHERING & BLUEPRINTING FLOW                   │
├──────────────────────────────┬──────────────────────────────┬───────────────┤
│   1. Organization Mapping    │ 2. Sensor & Threshold Config │  3. Instant   │
│   วางโครงสร้างภาพกว้างใน UI    │ กำหนดจุดวัดและเงื่อนไขวิกฤต   │  Data Sample  │
└──────────────────────────────┴──────────────────────────────┴───────────────┘
```

1. **วางโครงสร้างองค์กรให้เห็นภาพกว้างทันที (On-the-Spot Organization Mapping):** สร้างลำดับชั้นโรงงาน สายการผลิต เครื่องจักร และเซนเซอร์ ร่วมกับลูกค้าต่อหน้าในห้องประชุม
2. **ระบุเงื่อนไขและขอบเขตการเตือนภัย (Threshold & Metric Definition):** กำหนดชนิดข้อมูลและช่วงค่าวิกฤต (Low/High Warning Boundaries) ตามโจทย์จริงของลูกค้า
3. **จำลองการวิเคราะห์ข้อมูลจริง (Instant Sample Data Simulation):** อัปโหลดไฟล์ CSV ตัวอย่างของลูกค้าเพื่อแสดงกราฟแนวโน้ม รูปแบบความร้อน (Heatmap) และแจ้งเตือน Alert ได้ทันที
4. **สกัด Insight และความต้องการด้วย AI (AI-Assisted Requirement Discovery):** ใช้ Gemini AI Assistant ช่วยถาม-ตอบ และสรุปจุดสำคัญที่ลูกค้ากังวล

---

## 2. ขั้นตอนการลงพื้นที่เก็บ Requirement ร่วมกับลูกค้า (Requirement Gathering Workflow)

```
Step 1: Build Structure ──> Step 2: Config Sensors ──> Step 3: Upload Sample CSV ──> Step 4: Explore Insights & AI
```

### Step 1: วางโครงสร้างภาพกว้างของลูกค้า (Organization Mapping)
สเกตช์ลำดับชั้นสินทรัพย์ของลูกค้าลงในระบบผ่านอินเทอร์เฟซแบบ 6 ระดับ:
$$\text{Customer} \longrightarrow \text{Factory} \longrightarrow \text{Production Line} \longrightarrow \text{Machine} \longrightarrow \text{Sensor} \longrightarrow \text{Readings}$$
- **การใช้งานต่อหน้าลูกค้า:** เพิ่มรายการโรงงาน (Factory), สายการผลิต (Line), และเครื่องจักร (Machine) ในระบบสดๆ เพื่อให้ลูกค้าเห็นภาพรวมสถาปัตยกรรมโรงงานของตนเองบนหน้าจอ

### Step 2: กำหนดชนิดค่าและเกณฑ์การแจ้งเตือน (Sensor & Threshold Setup)
- เพิ่มเซนเซอร์ในเครื่องจักรแต่ละตัว เช่น *Supply Fan Temp*, *Outlet Temp*, *Humidity*
- ป้อนค่าขอบเขตความปลอดภัย (เช่น อุณหภูมิเตือนภัย > 40°C, วิกฤต > 55°C) ตามมาตรฐานที่วิศวกรหน้างานของลูกค้าต้องการ

### Step 3: อัปโหลดข้อมูลตัวอย่างเพื่อดูแนวโน้ม (Sample Data Ingestion)
- ขอไฟล์ CSV ตัวอย่างจากลูกค้า (หรือใช้ไฟล์จำลอง) นำเข้าผ่านปุ่ม **Upload CSV**
- ระบบประมวลผลทันทีและเปิดแดชบอร์ด 4 มุมมอง:
  1. **Overview Dashboard:** ให้ลูกค้าดูสถิติรวมและ KPI ที่ควรติดตาม
  2. **Temperature Analysis:** แสดงแนวโน้มและค่าผันผวน (Min, Max, Avg, Std Dev)
  3. **Heat Pattern (Heatmap):** ค้นหาช่วงเวลาของวันที่เกิดความร้อนสะสม
  4. **Alerts Page:** สรุปจุดที่มีปัญหาอุณหภูมิเกินเกณฑ์

### Step 4: วิเคราะห์ความต้องการเชิงลึกร่วมกับ AI (AI-Assisted Discovery)
- เปิดหน้าต่าง **AI Assistant** ด้านข้างจอ และลองพิมพ์สอบถามภาษาธรรมชาติ เช่น *"ในข้อมูลชุดนี้ จุดไหนมีอุณหภูมิหลุดเกณฑ์บ่อยที่สุด?"*
- ใช้คำตอบจาก AI ช่วยให้ลูกค้าเห็นประโยชน์ของการนำ AI ไปใช้ในระบบจริง และช่วยสรุปฟีเจอร์ที่ลูกค้าต้องการเพิ่มเติม (Additional Requirements)

---

## 3. สถาปัตยกรรมระบบที่รองรับการเก็บ Requirement (System Architecture)

ระบบใช้สถาปัตยกรรม **Decoupled Architecture** เพื่อให้การปรับเพิ่ม-ลดโครงสร้างข้อมูลและการโหลดแสดงผลทำได้อย่างรวดเร็ว ไม่ติดขัดระหว่างการประชุม

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          FRONTEND LAYER (Interactive UI)                    │
│  React 19 + Vite + React Router v7 + Dynamic Hierarchy Management (CRUD)    │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ REST API (JSON)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            BACKEND LAYER (API Engine)                       │
│  FastAPI (Python 3.11+)                                                     │
│   ├── Routers: Hierarchy Management (Customers/Factories/Lines/Machines)    │
│   ├── Ingestion Engine: Fast CSV Parsing & Timezone Handling (Asia/Bangkok) │
│   └── AI Agent Engine: LangGraph ReAct Loop + Gemini AI                     │
└──────────────────────┬──────────────────────────────┬───────────────────────┘
                       │                              │
                       ▼ SQLAlchemy ORM               ▼ Tool Calls
┌──────────────────────────────┐              ┌──────────────────────────────┐
│        DATABASE LAYER        │              │           AI LAYER           │
│  PostgreSQL (Relational DB)  │              │  Google Gemini 3.1 Flash     │
│  - 7 Flexible Tables         │              │  (LangChain / LangGraph)     │
└──────────────────────────────┘              └──────────────────────────────┘
```

---

## 4. ประโยชน์ของการใช้แอปในขั้นตอนเก็บ Requirement (Key Benefits for Requirement Gathering)

1. **สร้างความเข้าใจภาพกว้างตรงกันทันที (Unified Visual Alignment):**
   - ช่วยให้ทั้งผู้จัดทำโครงการและลูกค้าเห็นภาพโครงสร้างระบบ (System Blueprint) ตรงกันตั้งแต่การประชุมครั้งแรก ลดความสับสนเรื่องขอบเขตงาน
2. **แม่นยำในการประเมินขอบเขตและราคา (Accurate Scope of Work & BOM):**
   - ข้อมูลจำนวนโรงงาน เครื่องจักร และจุดวัดเซนเซอร์ที่กรอกลงในแอป สามารถนำไปประเมินจำนวนอุปกรณ์ (Bill of Materials) และประเมินราคาโครงการต่อได้ทันที
3. **ลดเวลาการรวบรวม Requirement (Faster Discovery Process):**
   - แทนที่จะต้องกลับมาวาดไดอะแกรมหรือทำสไลด์ย้อนหลัง แอปสามารถสร้างโครงสร้างและแสดงผลกราฟให้ลูกค้าดูได้แบบ Real-time ในห้องประชุม
4. **สรุปเป็นเอกสารข้อเสนอโครงการได้ง่าย (Easy Proposal Handoff):**
   - ข้อมูลที่จัดเก็บในฐานข้อมูล PostgreSQL จากการประชุม สามารถดึงออกมารวบรวมเป็นเอกสารสรุปความต้องการ (Requirement Specification) สำหรับทำสัญญาหรือข้อเสนอโครงการในขั้นตอนถัดไป
