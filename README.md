# ProctorChain-AI

**AI Online Proctoring & Integrity Credit Blockchain Prototype**  
ENG23 3055 Introduction to Blockchain Technology (02/2569) — Assignment 1  
Authors: นายพงศ์พิพัฒน์ พงเจริญ (`B6706876`) & นายธนกร สามผ่องบุญ (`B6707590`)

> ดูคำอธิบายระบบฉบับเต็ม (ภาษาไทย + แผนภาพสถาปัตยกรรม + PoIA Consensus + ป้องกัน 51% Attack + แนวทาง Demo พรีเซนต์) ได้ที่ [`PROJECT_DOCUMENTATION.md`](./PROJECT_DOCUMENTATION.md)

## Tech Stack
- **Blockchain Core & API (`backend/`):** Rust + Axum + `sha2` (SHA-256) + `aes-gcm` (AES-256-GCM)
- **Web UI & Edge AI (`frontend/`):** React + Vite + TypeScript + Tailwind CSS + TensorFlow.js (`@tensorflow-models/coco-ssd`)

## Key Features
- **Live AI Exam Room (Real Edge AI):** ห้องสอบจริง 5 ข้อ รันโมเดล Deep Learning **TensorFlow.js (`COCO-SSD MobileNetV2`)** บนเบราว์เซอร์โดยตรง (ตาม PDPA) ตีกรอบตรวจจับ **มือถือ, บุคคลที่ 2, หนังสือ/โน้ตบุ๊ก, ออกจากกล้อง** + ดักจับการสลับแท็บ/Copy-Paste จริง และส่งผลสอบเข้า PoIA Blockchain อัตโนมัติ
- **Blockchain Explorer:** แสดง Block เชื่อมต่อกันตั้งแต่เริ่มต้น 6 Blocks (`Genesis #0` + `5 Exam Blocks`) พร้อมทดสอบ PDPA & Committee AES-256 Decryption
- **PoIA Consensus & 51% Attack Lab:** จำลอง 5 Validator Nodes ข้ามสถาบัน (Weight Cap ≤ 25%, Supermajority ≥ 66.7% & ≥ 3 Orgs, Reputation Slashing) + จำลองการแอบแก้ไขข้อมูล On-Chain / Off-Chain DB / Off-Chain IPFS
- **Analytics, Trust Badges & HR Verification:** สถิติแยกตามรายวิชาและสาขา, Student Trust Score/Badges และระบบ HR Verify ที่แจก `+5 V-Credit` ให้ Validator Nodes แบบเรียลไทม์

## Quick Start

### 1. Start Rust Blockchain Backend (Port 3001)
```bash
cd backend
cargo run
```

### 2. Start React Web UI (Port 5173)
```bash
cd frontend
npm install
npm run dev
```

Open **`http://127.0.0.1:5173`** in your browser.
