# ProctorChain-AI — เอกสารอธิบายระบบฉบับสมบูรณ์

> **วิชา:** ENG23 3055 Introduction to Blockchain Technology (02/2569) — Assignment 1  
> **ชื่อระบบ:** ระบบคุมสอบออนไลน์ด้วย AI และสะสมเครดิตความโปร่งใสบน Blockchain (**ProctorChain-AI**)  
> **ผู้จัดทำ:**
> - นายพงศ์พิพัฒน์ พงเจริญ (`B6706876`)
> - นายธนกร สามผ่องบุญ (`B6707590`)

---

## 1. ปัญหาของระบบเดิม (ทำไมต้องใช้ Blockchain?)

ระบบคุมสอบออนไลน์แบบฐานข้อมูลกลาง (**Centralized Database**) มักประสบปัญหาด้านความน่าเชื่อถือและความโปร่งใส ดังนี้:
1. **ความเสี่ยงจากการแก้ไขข้อมูลภายใน:** ผู้ดูแลระบบหรือผู้มีสิทธิ์เข้าถึงฐานข้อมูลอาจแอบแก้ไขคะแนนสอบ หรือลบหลักฐานการทุจริตโดยไม่มีใครตรวจสอบได้
2. **ข้อโต้แย้งเรื่องหลักฐาน:** ฝั่งนักศึกษาอาจตั้งข้อสงสัยหรือยื่นอุทธรณ์ว่าคลิปวิดีโอหลักฐานการทุจริตถูกตัดต่อภายหลัง
3. **ความเชื่อมั่นจากภายนอกต่ำ:** บริษัทผู้จ้างงาน (HR/Recruiter) หรือมหาวิทยาลัยอื่นไม่มั่นใจว่าผลการเรียนจากการสอบออนไลน์ได้มาอย่างสุจริตจริงหรือไม่

**ProctorChain-AI** นำ **AI Proctoring** มาผสานกับ **Blockchain** เพื่อให้ได้คุณสมบัติครบทั้ง 3 ด้าน:
- **ทนทานต่อการแก้ไข (Tamper-Resistant):** เชื่อมโยงแต่ละ Block ด้วย `SHA-256` และ `Previous Hash`
- **ตรวจสอบย้อนหลังได้ (Verifiable):** เปรียบเทียบค่า Hash ของไฟล์/คะแนน Off-Chain กับค่าที่ล็อกไว้ On-Chain ได้ทันที
- **ข้อมูลน่าเชื่อถือ (Trustworthy):** ผ่านการเห็นพ้องจากเครือข่าย Validator Nodes ข้ามสถาบัน (Consortium) และสอดคล้องกับ **PDPA**

---

## 2. สถาปัตยกรรมระบบ (System Architecture)

โปรเจกต์พัฒนาตามสถาปัตยกรรมมาตรฐานสาย Blockchain ยุคใหม่ แบ่งเป็น 2 ฝั่งชัดเจน:
- **Backend Core (`backend/` — Rust + Axum):** แกน Blockchain, Cryptography (`SHA-256`, `AES-256-GCM`), PoIA Consensus, Off-Chain Storage Simulator และ REST API (`http://127.0.0.1:3001`)
- **Web UI & Edge AI (`frontend/` — React + Vite + TypeScript + Tailwind CSS + TensorFlow.js `COCO-SSD`):** หน้าห้องสอบ AI Deep Learning สดบนเบราว์เซอร์ (On-Device ตาม PDPA), Blockchain Explorer, ห้องทดลองตรวจสอบ/จำลองการโจมตี 51%, และ Dashboard สถิติ/HR Verify (`http://127.0.0.1:5173`)

```mermaid
flowchart LR
    A["1. Live AI Exam Room<br/>(Webcam CV + Tab/Copy Monitor)"] --> B["2. Rust Crypto Layer<br/>SHA-256 & AES-256-GCM"]
    B --> C["Off-Chain IPFS<br/>(Encrypted Evidence Clip & AI Log)"]
    B --> D["Off-Chain University DB<br/>(PII, Raw Score, AES-256 Key)"]
    B --> E["3. PoIA Consensus<br/>(5 Cross-Institution Validator Nodes)"]
    E -->|"Approve >= 66.7% & >= 3 Orgs"| F["4. Immutable Blockchain<br/>(SHA-256 Linked Blocks)"]
    F --> G["5. Verification & Incentives<br/>(Trust Badge, HR Verify, V-Credit)"]
```

---

## 3. การแบ่งจัดเก็บข้อมูล On-Chain vs Off-Chain (PDPA Compliance)

เพื่อรักษาประสิทธิภาพของเครือข่ายและปฏิบัติตามกฎหมายคุ้มครองข้อมูลส่วนบุคคล (**PDPA**):

### 3.1 ข้อมูลบน Blockchain (On-Chain Data)
เก็บเฉพาะข้อมูลขนาดเล็กสำหรับยืนยันความถูกต้อง (ไม่มีชื่อ-นามสกุล หรือคลิปวิดีโอดิบ):
- **ข้อมูลรอบสอบแบบปกปิดตัวตน:** รหัสวิชา (`course_code`), ชื่อวิชา, สาขา/คณะ, รหัสนักศึกษาที่ผ่านการ Hash (`student_id_hash` ด้วย `SHA-256` + Salt) และเวลา (`timestamp`)
- **AI Integrity Score (`0–100%`):** คะแนนความโปร่งใสจาก AI และสถานะ (`VERIFIED_CLEAN` เมื่อ `≥ 80%` หรือ `FLAGGED_REVIEW` เมื่อ `< 80%`)
- **หลักฐานอ้างอิงแบบแฮช:**
  - `evidence_sha256` — ค่า `SHA-256` ของคลิป/AI Telemetry Log ดิบ
  - `score_sha256` — ค่า `SHA-256` ของผลคะแนนสอบ
  - `ipfs_cid` — รหัสอ้างอิงตำแหน่งไฟล์ที่เข้ารหัสบนระบบ IPFS (`QmPc...`)
- **เครดิตความโปร่งใส:** `trust_score_awarded` (`+10` / `+15`) และ `badge_awarded` (เช่น `Gold Integrity Scholar`, `Verified Integrity Pass`)

### 3.2 ข้อมูลนอก Blockchain (Off-Chain Data)
1. **IPFS (Encrypted Storage):** จัดเก็บคลิปหลักฐานและ AI Telemetry Log ที่เข้ารหัสด้วย **`AES-256-GCM`** ทุกครั้งก่อนอัปโหลด ทำให้บุคคลภายนอกที่รู้ค่า `CID` ไม่สามารถเปิดดูข้อมูลนักศึกษาได้
2. **University Database:** จัดเก็บข้อมูลส่วนบุคคล (PII), คะแนนสอบจริง และ **กุญแจถอดรหัส (`AES-256 Key`)** โดยจำกัดสิทธิ์ให้เฉพาะ **คณะกรรมการสอบสวน (`EXAM_COMMITTEE`)** เท่านั้นที่ถอดรหัสได้

### 3.3 โครงสร้าง Block (ครบตามข้อกำหนด Assignment 1)
แต่ละ Block ใน `backend/src/models.rs` และ `backend/src/blockchain.rs` ประกอบด้วย:
1. `index` — ลำดับของ Block (`#0` Genesis ถึง `#5` Pre-seeded และเพิ่มขึ้นเมื่อมีผลสอบใหม่)
2. `timestamp` — เวลาที่บันทึกในรูปแบบ RFC 3339
3. `previous_hash` — ค่า `SHA-256` ของ Block ก่อนหน้า
4. `data` — ข้อมูล `ExamRecord` (On-Chain Data)
5. `consensus` — บันทึกผลโหวต PoIA Consensus จากทั้ง 5 Validator Nodes
6. `block_hash` — ค่า `SHA-256` ของ Block ปัจจุบัน

---

## 4. กลไก Consensus: Proof of Integrity Authority (PoIA)

**รูปแบบ:** Consortium Weighted BFT Voting (จำลอง 5 Validator Nodes จาก 5 หน่วยงานอิสระ)

### 4.1 ใครคือ Validator Nodes?
| Node ID | ชื่อ Node | หน่วยงาน | น้ำหนักเริ่มต้น |
| :--- | :--- | :--- | :---: |
| `NODE-HOST` | Host University Exam Office | มหาวิทยาลัยเจ้าภาพ (SUT) | 20% |
| `NODE-FACULTY` | Faculty Academic Committee | คณะกรรมการวิชาการประจำคณะ | 20% |
| `NODE-PARTNER-A` | Partner University Node A | มหาวิทยาลัยเครือข่ายพันธมิตร A (UniNet A) | 20% |
| `NODE-PARTNER-B` | Partner University Node B | มหาวิทยาลัยเครือข่ายพันธมิตร B (UniNet B) | 20% |
| `NODE-AUDITOR` | Employer & AI Audit Node | เครือข่ายบริษัทผู้จ้างงานและผู้ตรวจสอบ AI อิสระ | 20% |

### 4.2 จุดประสงค์และเงื่อนไขการเห็นพ้อง
- **จุดประสงค์:** ทุก Node ตรวจสอบความถูกต้องของ Block ผลสอบใหม่ก่อนต่อเข้าเชน ได้แก่ `previous_hash` ตรงกับ Block ล่าสุด, ค่า `SHA-256` ครบถ้วน, รูปแบบ `IPFS CID` ถูกต้อง และกติกาเกณฑ์ `AI Integrity Score` (`≥ 80%`) สอดคล้องกับสถานะ
- **เงื่อนไขผ่านมติ:** ต้องได้น้ำหนักเห็นพ้อง **≥ 66.7% (2/3 Supermajority)** **และ** มาจาก **≥ 3 องค์กรอิสระ**

### 4.3 การป้องกัน 51% Attack (3 ชั้น)
1. **Hard Weight Cap ≤ 25% ต่อหน่วยงาน:** โปรโตคอลจำกัดน้ำหนักโหวตสูงสุดไม่เกิน `25%` ต่อองค์กร แม้แต่มหาวิทยาลัยเจ้าภาพเองก็ไม่สามารถควบคุมเสียงเกินครึ่งหรือแก้คะแนนคนเดียวได้ (หากพยายามอ้างเสียง 60% จะถูกบีบเหลือ 25% ทันที)
2. **BFT Supermajority (≥ 66.7%) + Cross-Institution Quorum (≥ 3 องค์กร):** ยกระดับจาก 51% เป็น 66.7% และบังคับให้ต้องมีหน่วยงานภายนอกร่วมยืนยัน การฮั้วกันเพียง 2 หน่วยงานภายใน (`Host + Faculty = 40%`) จึงไม่ผ่านมติ
3. **Automatic Reputation & V-Credit Slashing:** Node ที่พยายามโหวตผ่าน Block ปลอมหรือค่า Hash ผิดปกติ จะถูกหัก `Reputation Weight`, ยึด `V-Credit` และเปลี่ยนสถานะเป็น `SLASHED_PROBATION` ทันที ขณะที่ Node สุจริตที่ตรวจจับได้จะได้รับโบนัส Audit Bounty (`+5 V-Credit`)

### 4.4 Incentive (แรงจูงใจในระบบ)
- **ฝั่ง Validator Nodes:**
  1. **Block Validation Reward (`+10 V-Credit`):** ได้รับโทเคน `V-Credit` ทุกครั้งที่ร่วมโหวตยืนยัน Block อย่างสุจริต
  2. **External Verification Fee Sharing (`+5 V-Credit`):** ทุกครั้งที่บริษัทภายนอก/HR เข้ามาตรวจสอบประวัติความโปร่งใสของนักศึกษาบนเชน ระบบจะแบ่งค่าธรรมเนียมตรวจสอบให้ Validator Nodes ที่ออนไลน์อัตโนมัติ
  3. **Reciprocal Free Verification:** มหาวิทยาลัยที่รัน Node ได้สิทธิ์ตรวจสอบผลสอบ/โอนหน่วยกิตข้ามสถาบันฟรี และเพิ่มอันดับความน่าเชื่อถือของสถาบัน
- **ฝั่งนักศึกษา:**
  1. ได้รับ **Trust Score** และ **Digital Badge** แนบ Resume / LinkedIn
  2. ปลดล็อกสิทธิพิเศษในมหาวิทยาลัย เช่น ส่วนลดค่าสอบ TOEIC / ใบรับรองมาตรฐาน และสิทธิ์ Fast-Track ขอทุนการศึกษา

---

## 5. ฟีเจอร์หลักใน Web UI (5 แท็บ)

1. **AI Exam Room (Live)** (`frontend/src/components/ExamRoom.tsx`)
   - ห้องสอบจริง 5 ข้อพร้อมตัวจับเวลาและตรวจคะแนนอัตโนมัติ
   - รัน **Real Edge AI (`TensorFlow.js` + `COCO-SSD lite_mobilenet_v2`)** บนเบราว์เซอร์ผู้สอบโดยตรง ตีกรอบ Bounding Box สดๆ ตรวจจับ **มือถือ (`cell phone`), บุคคลที่ 2 (`person >= 2`), หนังสือ/โน้ตบุ๊ก (`book`/`laptop`), ลุกออกจากกล้อง, และกล้องถูกปิด** (พร้อมปุ่มจำลองสำรองเผื่อไม่มีกล้อง)
   - ดักจับพฤติกรรมเบราว์เซอร์จริง: สลับแท็บ (`visibilitychange`), หลุดโฟกัส (`blur`), Copy/Paste และคลิกขวา
   - กดส่งข้อสอบแล้วเข้ารหัส AES-256 → รัน PoIA Consensus → สร้าง Block ใหม่ลงเชนอัตโนมัติ
2. **Blockchain Explorer** (`frontend/src/components/ChainExplorer.tsx`)
   - แสดง Block เชื่อมต่อกัน (เริ่มต้น 6 Blocks: Genesis `#0` + Exam `#1`–`#5`)
   - ดูรายละเอียด On-Chain/Off-Chain, ผลโหวต PoIA และทดสอบเปิดดูคลิป IPFS แบบบุคคลภายนอก (ติด PDPA Access Denied) เทียบกับคณะกรรมการสอบสวน (ถอดรหัส `AES-256-GCM` และเทียบ `SHA-256` สำเร็จ)
3. **Quick Add Block** (`frontend/src/components/ExamSubmitter.tsx`)
   - ฟอร์มเพิ่ม Block แบบรวดเร็ว พร้อมปุ่มตัวอย่าง 1 คลิก (สอบโปร่งใส / AI แจ้งเตือนทุจริต)
4. **Verify, Tamper & 51% Lab** (`frontend/src/components/VerificationLab.tsx`)
   - ตารางตรวจสอบความถูกต้องทั้งเชน (Block Hash, Prev Link, Off-Chain DB Score Hash, Off-Chain IPFS AES/Hash)
   - ทดลองแอบแก้ข้อมูล 3 แบบ: แก้ On-Chain AI Score, Admin แอบแก้คะแนนใน University DB, และแอบตัดต่อไฟล์บน IPFS
   - ทดลองโจมตี **51% Weight Dominance Attack** และ **Internal Collusion Attack** พร้อมเห็นระบบ Slashing สดๆ + ปุ่มรีเซ็ตเชนกลับสภาพปกติ
5. **Stats, Badges & HR Verify** (`frontend/src/components/AnalyticsDashboard.tsx`)
   - สถิติความโปร่งใสแยกตามรายวิชาและสาขา/คณะ
   - ตาราง `Validator Nodes` (`Weight`, `V-Credit`, `Blocks Validated`, `Status`)
   - ประวัตินักศึกษา (`Trust Score`, `Digital Badges`, สิทธิพิเศษที่ปลดล็อก)
   - ช่อง **External Recruiter / HR Verification** ที่ตรวจสอบนักศึกษาบนเชนและแจก `+5 V-Credit` ให้ Nodes แบบเรียลไทม์

---

## 6. โครงสร้างไฟล์ในโปรเจกต์

```text
ProctorChain-Ai/
├── backend/                     # Rust + Axum Blockchain Node (Port 3001)
│   ├── Cargo.toml
│   └── src/
│       ├── main.rs              # Axum HTTP Server & CORS
│       ├── api.rs               # REST API Endpoints
│       ├── models.rs            # Structs: Block, ExamRecord, ValidatorNode, etc.
│       ├── crypto.rs            # SHA-256 & AES-256-GCM + IPFS CID
│       ├── consensus.rs         # PoIA Consensus, Weight Cap, Slashing & 51% Attack Sim
│       └── blockchain.rs        # Chain Ledger (6 seeded blocks), Verification & Analytics
├── frontend/                    # React + Vite + TypeScript + Tailwind (Port 5173)
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx              # Main Layout & Tab Navigation
│       ├── api.ts               # Typed API Client
│       ├── types.ts             # TypeScript Interfaces
│       └── components/
│           ├── ExamRoom.tsx
│           ├── ChainExplorer.tsx
│           ├── ExamSubmitter.tsx
│           ├── VerificationLab.tsx
│           └── AnalyticsDashboard.tsx
├── PROJECT_DOCUMENTATION.md     # เอกสารอธิบายระบบฉบับสมบูรณ์ (ไฟล์นี้)
└── README.md                    # คู่มือสรุปและคำสั่งรันแบบเร็ว
```

---

## 7. REST API Endpoints (`http://127.0.0.1:3001`)

| Method | Endpoint | คำอธิบาย |
| :--- | :--- | :--- |
| `GET` | `/api/health` | ตรวจสอบสถานะ Rust Blockchain Node |
| `GET` | `/api/chain` | ดึงรายการ Blocks ทั้งหมด, Validators, ผล Verify และข้อมูล Off-Chain |
| `POST` | `/api/exams` | ส่งผลสอบใหม่ → เข้ารหัส AES-256 → รัน PoIA Consensus → เพิ่ม Block |
| `GET` | `/api/verify` | ตรวจสอบความถูกต้องทั้ง On-Chain (SHA-256/Links) และ Off-Chain (DB/IPFS) |
| `POST` | `/api/tamper` | จำลองการแอบแก้ไขข้อมูล (`ONCHAIN_AI_SCORE`, `OFFCHAIN_EXAM_SCORE`, `OFFCHAIN_IPFS_CLIP`) |
| `POST` | `/api/simulate-attack` | จำลองการโจมตี 51% (`WEIGHT_DOMINANCE_51`, `COLLUSION_FORGED_BLOCK`) |
| `POST` | `/api/decrypt` | ทดสอบถอดรหัสหลักฐาน IPFS (`EXAM_COMMITTEE` vs `PUBLIC_OUTSIDER`) |
| `POST` | `/api/recruiter-verify` | บริษัทภายนอกตรวจสอบ Trust Badge ของนักศึกษาและแจก V-Credit ให้ Nodes |
| `GET` | `/api/analytics` | ดึงสถิติแยกตามรายวิชา/สาขา, โปรไฟล์นักศึกษา และตาราง Validator Nodes |
| `POST` | `/api/reset` | รีเซ็ตเชนและสถานะ Nodes กลับเป็นค่าเริ่มต้น 6 Blocks ที่สะอาด |

---

## 8. วิธีติดตั้งและรันใช้งาน

### สิ่งที่ต้องมีในเครื่อง
- **Rust** (`rustc` & `cargo`): ติดตั้งผ่าน `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
- **Node.js & npm** (แนะนำ Node 18+)

### ขั้นตอนการรัน (เปิด 2 Terminal)

**Terminal 1 — รัน Rust Blockchain Backend (Port 3001):**
```bash
cd backend
cargo run
```

**Terminal 2 — รัน React Web UI (Port 5173):**
```bash
cd frontend
npm install
npm run dev
```

เปิดเบราว์เซอร์ไปที่ **`http://127.0.0.1:5173`**

---

## 9. แนวทาง Demo ตอนพรีเซนต์ (แนะนำ 5 ขั้นตอน)

1. **แท็บ `AI Exam Room (Live)`:** เปิดกล้องหรือเข้าทำข้อสอบ → ลองสลับแท็บหรือกดปุ่ม *"จำลอง AI เจอมือถือ"* ให้เห็น AI Integrity Score ลดลงสดๆ → กดส่งข้อสอบสร้าง **Block #6**
2. **แท็บ `Blockchain Explorer`:** ชี้ให้เห็น Block เชื่อมต่อกัน (≥ 5 Blocks) พร้อมค่า `Previous Hash` และ `Block Hash` → คลิก Block #4 หรือ Block ที่เพิ่งสร้าง แล้วกด *"ลองเปิดแบบบุคคลภายนอก"* (ถูกบล็อกตาม PDPA) เทียบกับ *"ถอดรหัสแบบคณะกรรมการ"* (ถอด AES-256 สำเร็จและ SHA-256 ตรง 100%)
3. **แท็บ `Verify, Tamper & 51% Lab` (ส่วนที่ 1):** กดจำลอง *Admin แอบแก้คะแนนใน University DB* และ *แอบแก้ AI Score บน Block* → ชี้ให้เห็นระบบขึ้นแจ้งเตือนสีแดงจับจุดที่ถูกแก้ได้ทันที
4. **แท็บ `Verify, Tamper & 51% Lab` (ส่วนที่ 2):** กด *"จำลอง: Host Node ยึดเสียง 60% (51% Attack)"* → อธิบาย Weight Cap ≤ 25%, Supermajority ≥ 66.7% และ Slashing → กด *"รีเซ็ตเชนกลับสภาพปกติ"*
5. **แท็บ `Stats, Badges & HR Verify`:** กดตรวจสอบรหัสนักศึกษา `B6706876` ในช่อง HR Verify → ชี้ให้เห็น Trust Score/Badge และค่า **V-Credit** ของทั้ง 5 Validator Nodes ที่เพิ่มขึ้นทันที พร้อมโชว์สถิติแยกตามรายวิชาและคณะ
