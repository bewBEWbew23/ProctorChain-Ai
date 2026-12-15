# ขั้นตอนการทำงานและการใช้งาน ProctorChain-AI (End-to-End Flow)

เอกสารนี้สรุป **ลำดับขั้นตอนทั้งหมด** ตั้งแต่เปิดระบบ เข้าสอบ ตรวจจับพฤติกรรม เข้ารหัสข้อมูล โหวต Consensus จนถึงการตรวจสอบย้อนหลังและการให้ Incentive เพื่อให้เห็นภาพการทำงานจริงทุกจุด

---

## ภาพรวม Flow ทั้งระบบ

```mermaid
flowchart TD
    S0["0. เปิดระบบ<br/>Rust Backend (:3001) + React UI (:5173)"] --> S1
    S1["1. AI Exam Room (Live)<br/>เข้าห้องสอบ 5 ข้อ + เปิดกล้อง + ดักจับพฤติกรรม"] --> S2
    S2["2. Cryptographic Split (Rust)<br/>SHA-256 (On-Chain) + AES-256-GCM (Off-Chain IPFS/DB)"] --> S3
    S3["3. PoIA Consensus (5 Validator Nodes)<br/>ตรวจ Hash/กติกา AI → โหวตเห็นพ้อง >= 66.7% & >= 3 องค์กร"] --> S4
    S4["4. Append Block ลง Blockchain<br/>เชื่อม Previous Hash → Block Hash + จ่าย +10 V-Credit & Trust Badge"] --> S5
    S5["5. Explorer & PDPA Decryption<br/>ดู Block ต่อเนื่อง + ทดสอบสิทธิ์เปิดคลิป (คนนอก vs คณะกรรมการ)"] --> S6
    S6["6. Verify, Tamper & 51% Attack Lab<br/>ทดสอบแอบแก้ข้อมูล 3 แบบ + จำลองโจมตี 51% & Slashing"] --> S7
    S7["7. Analytics & HR Verification<br/>ดูสถิติรายวิชา/คณะ + บริษัทภายนอกตรวจ Badge (แจก +5 V-Credit/Node)"]
```

---

## รายละเอียดทีละขั้นตอน (Step-by-Step)

### ขั้นที่ 0 — เปิดรันระบบ (2 Terminal)
1. **Terminal 1 (Rust Blockchain Node — Port `3001`):**
   ```bash
   cd backend
   cargo run
   ```
   - เมื่อเริ่มรัน ระบบจะสร้าง **Genesis Block (`#0`)** และ **5 Exam Blocks เริ่มต้น (`#1`–`#5`)** รวมเป็น **6 Blocks** พร้อม **5 Validator Nodes** โดยอัตโนมัติ
2. **Terminal 2 (React Web UI — Port `5173`):**
   ```bash
   cd frontend
   npm run dev
   ```
   - เปิดเบราว์เซอร์ไปที่ `http://127.0.0.1:5173`

---

### ขั้นที่ 1 — เข้าสอบในแท็บ `AI Exam Room (Live)`
- **ไฟล์ที่ทำงาน:** `frontend/src/components/ExamRoom.tsx`
- **ขั้นตอนของผู้ใช้:**
  1. กรอกข้อมูลผู้เข้าสอบ (รหัสนักศึกษา, ชื่อ, รหัสวิชา, คณะ)
  2. กด **"เปิดกล้องเว็บแคมตรวจจับจริง"** (อนุญาตสิทธิ์กล้องในเบราว์เซอร์) แล้วกด **"เริ่มเข้าห้องสอบ (5 ข้อ)"**
  3. ทำข้อสอบ 5 ข้อ ระหว่างสอบคะแนน **AI Integrity Score** จะเริ่มที่ `100%` และลดลงทันทีเมื่อระบบตรวจพบพฤติกรรมเสี่ยง
  4. กด **"ส่งข้อสอบ & บันทึกลง Blockchain"** → ระบบตรวจคะแนนสอบ (`0–100`) และรวบรวม `AI Telemetry Log` ส่งไปยัง Rust Backend (`POST /api/exams`)

#### ระบบตรวจจับ AI จริง (Edge Deep Learning + Browser Telemetry)
- **Real Deep Learning Model (On-Device Edge AI):** รัน **`TensorFlow.js` + `COCO-SSD (lite_mobilenet_v2)`** บน GPU/WebGL ของเบราว์เซอร์ผู้สอบโดยตรง (ไม่ส่งวิดีโอดิบออกไปข้างนอก สอดคล้องกับ **PDPA** 100%)
  - **จับมือถือ (`cell phone` / `remote`):** ตีกรอบสีแดง Bounding Box พร้อมค่า Confidence สดๆ (`AI_SMARTPHONE_DETECTED`, `-20%`)
  - **จับบุคคลที่ 2 (`person >= 2`):** แจ้งเตือนเมื่อมีบุคคลอื่นเข้ามาในเฟรม (`AI_MULTI_PERSON_DETECTED`, `-18%`)
  - **จับหนังสือ/โน้ตบุ๊กต้องห้าม (`book` / `laptop`):** แจ้งเตือนวัตถุต้องห้าม (`AI_UNAUTHORIZED_OBJECT`, `-12%`)
  - **จับผู้สอบออกจากหน้าจอ (`person == 0`):** แจ้งเตือนเมื่อไม่พบผู้เข้าสอบติดต่อกันหลายเฟรม (`AI_STUDENT_ABSENT`, `-10%`)
- **Vision Brightness + Browser Anti-Cheat จริง:**
  - **กล้องถูกปิด/มืดผิดปกติ:** (`AI_CAMERA_OBSTRUCTED`, `-10%`)
  - **สลับแท็บ / หลุดโฟกัส / Copy-Paste / คลิกขวา:** (`visibilitychange`, `blur`, `copy/paste`, `contextmenu`)
- **ปุ่มจำลองสำรอง (Backup Demo Trigger):** มีซ่อนไว้ในกล่อง `<details>` เผื่อกรณีพรีเซนต์บนเครื่องที่ไม่มีกล้องเว็บแคม

---

### ขั้นที่ 2 — แยกข้อมูล On-Chain / Off-Chain และเข้ารหัส (PDPA)
- **ไฟล์ที่ทำงาน:** `backend/src/crypto.rs`, `backend/src/blockchain.rs`
- เมื่อ Rust Backend ได้รับผลสอบจากขั้นที่ 1 จะทำงานตามลำดับ:
  1. **เข้ารหัสหลักฐาน Off-Chain (IPFS):** นำ `AI Telemetry Log` / ข้อมูลคลิปไปเข้ารหัสด้วย **`AES-256-GCM`** สร้าง `Ciphertext` + `Nonce` + `IPFS CID` (`QmPc...`)
  2. **เก็บข้อมูลส่วนบุคคล (University DB):** บันทึกชื่อ-นามสกุล, คะแนนสอบจริง และ **`AES-256 Key`** แยกไว้ในฐานข้อมูลมหาวิทยาลัย (จำกัดสิทธิ์เฉพาะคณะกรรมการสอบสวน)
  3. **สร้างค่า Hash สำหรับ On-Chain (`SHA-256`):**
     - `student_id_hash` = `SHA-256(Salt + รหัสนักศึกษา)` (ปกปิดตัวตนตาม PDPA)
     - `score_sha256` = `SHA-256(รหัสนักศึกษา | รหัสวิชา | คะแนนสอบ | เวลา)`
     - `evidence_sha256` = `SHA-256(ข้อมูลหลักฐานดิบก่อนเข้ารหัส)`
  4. **คำนวณสถานะความโปร่งใส:**
     - `AI Integrity ≥ 80%` → `VERIFIED_CLEAN` (ได้รับ `+10` หรือ `+15 Trust Score` และ `Digital Badge`)
     - `AI Integrity < 80%` → `FLAGGED_REVIEW` (`+0 Trust Score`, ส่งให้คณะกรรมการตรวจสอบ)

---

### ขั้นที่ 3 — โหวตเห็นพ้องด้วย `PoIA Consensus`
- **ไฟล์ที่ทำงาน:** `backend/src/consensus.rs`
- ระบบส่งข้อมูล Block ใหม่ให้ **5 Validator Nodes** จาก 5 หน่วยงานอิสระตรวจสอบพร้อมกัน:
  1. `Host University Exam Office` (ม.เจ้าภาพ — 20%)
  2. `Faculty Academic Committee` (คณะกรรมการคณะ — 20%)
  3. `Partner University Node A` (ม.พันธมิตร A — 20%)
  4. `Partner University Node B` (ม.พันธมิตร B — 20%)
  5. `Employer & AI Audit Node` (เครือข่ายผู้จ้างงาน/ผู้ตรวจ AI — 20%)
- **สิ่งที่แต่ละ Node ตรวจอัตโนมัติ:**
  - `previous_hash` ตรงกับ Block ล่าสุดบนเชนหรือไม่
  - ค่า `SHA-256` ทั้ง 3 ตัว และรูปแบบ `IPFS CID` ครบถ้วนถูกต้องหรือไม่
  - กติกา `AI Integrity Score` (`≥ 80%`) สอดคล้องกับสถานะ `VERIFIED_CLEAN / FLAGGED_REVIEW` หรือไม่
- **เงื่อนไขผ่านมติ:** ต้องได้น้ำหนักโหวตเห็นพ้อง **≥ 66.7% (Supermajority)** และมาจาก **≥ 3 องค์กรอิสระ** (โดยจำกัดเพดานน้ำหนักต่อองค์กรไม่เกิน **25%**)
- **ผลลัพธ์เมื่อผ่านมติ:**
  - คำนวณ `Block Hash` ด้วย `SHA-256(Index | Time | Previous Hash | On-Chain Data)` แล้วต่อ Block ใหม่เข้าเชน
  - แจกรางวัล **`+10 V-Credit`** ให้ทุก Validator Node ที่โหวตผ่านอย่างสุจริต

---

### ขั้นที่ 4 — ตรวจสอบเชนและทดสอบ PDPA ในแท็บ `Blockchain Explorer`
- **ไฟล์ที่ทำงาน:** `frontend/src/components/ChainExplorer.tsx`
- ดูกล่อง Block ที่เชื่อมต่อกันด้วย `Previous Hash` → `Block Hash` ตั้งแต่ Block `#0` จนถึง Block ล่าสุด
- คลิกเลือก Block ใดก็ได้ (เช่น Block `#4` ที่ถูก Flag หรือ Block ที่เพิ่งสอบ) แล้วทดสอบสิทธิ์เปิดดูหลักฐานบน IPFS:
  - กด **"ลองเปิดแบบบุคคลภายนอก (มีแค่ CID)"** → ถูกปฏิเสธ **`ACCESS DENIED (PDPA)`** เพราะไม่มีกุญแจถอดรหัส
  - กด **"ถอดรหัสแบบคณะกรรมการสอบสวน (ใช้ AES Key)"** → ถอดรหัส **`AES-256-GCM`** สำเร็จ แสดง AI Log ดิบ พร้อมคำนวณ `SHA-256` ใหม่เทียบกับ On-Chain ยืนยันว่าหลักฐานไม่ถูกตัดต่อ

---

### ขั้นที่ 5 — ทดสอบจับการแก้ไข & ป้องกัน 51% Attack ในแท็บ `Verify, Tamper & 51% Lab`
- **ไฟล์ที่ทำงาน:** `frontend/src/components/VerificationLab.tsx`, `backend/src/blockchain.rs`, `backend/src/consensus.rs`
- **ส่วนที่ 1: Tamper Test (จำลองการแอบแก้ข้อมูล 3 แบบ)**
  1. *แก้ AI Integrity Score บน Block โดยตรง* → `Block Hash (SHA-256)` ฟ้อง **MISMATCH** ทันที
  2. *Admin แอบแก้คะแนนสอบใน University DB* → ค่า Hash คะแนนใหม่ไม่ตรงกับ `score_sha256` บนเชน ฟ้อง **TAMPERED** ทันที
  3. *แอบตัดต่อ/แก้ไฟล์คลิปบน IPFS* → การถอดรหัส `AES-256-GCM` / `evidence_sha256` ล้มเหลว ฟ้อง **TAMPERED** ทันที
- **ส่วนที่ 2: 51% Attack & Collusion Defense Lab**
  1. *จำลอง Host Node ยึดเสียง 60% (51% Attack)* → โปรโตคอลบีบน้ำหนักเหลือ **25% Cap** ทันที ถูก 4 หน่วยงานปฏิเสธ และ Node ผู้โจมตีโดน **Slashing** (`-6.0 weight`, `-30 V-Credit`)
  2. *จำลอง Host + Faculty ฮั้วกัน (2/5 Nodes = 40%)* → ไม่ผ่านเกณฑ์ `≥ 66.7%` และ `≥ 3 องค์กร` ทั้ง 2 Node โดน **Slashing** (`-5.0 weight`, `-25 V-Credit`)
- กด **"รีเซ็ตเชนกลับสภาพปกติ"** เพื่อคืนเชนให้สะอาด 6 Blocks ได้ทุกเมื่อ

---

### ขั้นที่ 6 — ดูสถิติและทดสอบ Node Incentive ในแท็บ `Stats, Badges & HR Verify`
- **ไฟล์ที่ทำงาน:** `frontend/src/components/AnalyticsDashboard.tsx`
- **External HR Verification Portal:** ใส่รหัสนักศึกษา (เช่น `B6706876`) + ชื่อบริษัท แล้วกด **"ตรวจสอบบน Blockchain"**
  - ระบบดึงคะแนน `Trust Score`, `Digital Badges` และสิทธิพิเศษของนักศึกษา (เช่น ส่วนลด TOEIC, สิทธิ์ Fast-Track ทุนการศึกษา)
  - พร้อมแจกส่วนแบ่งค่าธรรมเนียมตรวจสอบ **`+5 V-Credit`** ให้ทุก Validator Node ที่ออนไลน์แบบเรียลไทม์
- **Analytics & Leaderboards:** ดูสถิติความโปร่งใสแยกตามสาขา/คณะ, แยกตามรายวิชา, ตารางสถานะ Validator Nodes และอันดับ Trust Score ของนักศึกษา
