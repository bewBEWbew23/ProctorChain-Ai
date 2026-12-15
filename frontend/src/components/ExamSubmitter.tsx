import { useState } from 'react';
import { CheckCircle2, Cpu, Lock, PlusSquare, ShieldCheck, Vote } from 'lucide-react';
import { api } from '../api';
import type { SubmitExamRequest, SubmitExamResponse } from '../types';

interface Props {
  onBlockAdded: () => Promise<void>;
}

const CLEAN_PRESET: SubmitExamRequest = {
  student_id: 'B6706876',
  student_name: 'นายพงศ์พิพัฒน์ พงเจริญ',
  faculty: 'Computer Engineering',
  course_code: 'ENG23 3099',
  course_name: 'Distributed Systems & Consensus',
  exam_score: 94.0,
  ai_integrity_score: 96.8,
  ai_events_summary:
    '0 violations | Continuous face verification 99.4% | Single active exam window',
  evidence_clip_log:
    '[AI-LOG 14:00-14:45] FaceID=Verified(99.4%); GazeDrift=0.7%; SecondaryDevice=None; Audio=Quiet; ClipFrames=81000',
};

const FLAGGED_PRESET: SubmitExamRequest = {
  student_id: 'B6703344',
  student_name: 'นายสมชาย ทดสอบระบบ',
  faculty: 'Information Technology',
  course_code: 'ENG23 3055',
  course_name: 'Introduction to Blockchain Technology',
  exam_score: 81.0,
  ai_integrity_score: 58.5,
  ai_events_summary:
    'ALERT: Multiple faces detected (12s) + Browser tab switched 3 times -> Encrypted clip archived',
  evidence_clip_log:
    '[AI-ALERT-CLIP 16:12:03-16:13:15] FaceCount=2(conf=0.94); TabSwitch=3; VoiceDetected=True; Action=FlaggedForCommittee',
};

export function ExamSubmitter({ onBlockAdded }: Props) {
  const [form, setForm] = useState<SubmitExamRequest>(CLEAN_PRESET);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitExamResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.submitExam(form);
      setResult(res);
      await onBlockAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'บันทึก Block ไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Entry Form (7 cols) */}
      <form onSubmit={handleSubmit} className="panel lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-6 py-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              MANUAL BLOCK ENTRY • POST /API/EXAMS
            </div>
            <h2 className="mt-0.5 text-[18px] font-semibold text-[var(--text)]">
              บันทึกผลสอบและรัน PoIA Consensus
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setForm(CLEAN_PRESET)}
              className="btn-secondary !px-3 !text-[12px]"
            >
              ชุดข้อมูล: โปร่งใส (96.8%)
            </button>
            <button
              type="button"
              onClick={() => setForm(FLAGGED_PRESET)}
              className="btn-secondary !px-3 !text-[12px]"
            >
              ชุดข้อมูล: แจ้งเตือน (58.5%)
            </button>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                รหัสนักศึกษา (Hash ด้วย SHA-256)
              </label>
              <input
                required
                value={form.student_id}
                onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                ชื่อ-นามสกุล (เก็บเฉพาะ Off-Chain DB)
              </label>
              <input
                required
                value={form.student_name}
                onChange={(e) => setForm({ ...form, student_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                รหัสวิชา
              </label>
              <input
                required
                value={form.course_code}
                onChange={(e) => setForm({ ...form, course_code: e.target.value })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                สาขา / สำนักวิชา
              </label>
              <input
                required
                value={form.faculty}
                onChange={(e) => setForm({ ...form, faculty: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                ชื่อรายวิชา
              </label>
              <input
                required
                value={form.course_name}
                onChange={(e) => setForm({ ...form, course_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                คะแนนสอบ (0–100)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                required
                value={form.exam_score}
                onChange={(e) => setForm({ ...form, exam_score: Number(e.target.value) })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="mb-1 flex justify-between text-[12px] font-medium text-[var(--muted)]">
                <span>AI Integrity Score (เกณฑ์ ≥ 80%)</span>
                <span
                  className="font-mono font-semibold"
                  style={{
                    color: form.ai_integrity_score >= 80 ? 'var(--ok-ink)' : 'var(--warn-ink)',
                  }}
                >
                  {form.ai_integrity_score}%
                </span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                step="0.5"
                value={form.ai_integrity_score}
                onChange={(e) => setForm({ ...form, ai_integrity_score: Number(e.target.value) })}
                className="mt-2.5 w-full accent-[var(--accent)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                สรุปเหตุการณ์จาก AI
              </label>
              <input
                required
                value={form.ai_events_summary}
                onChange={(e) => setForm({ ...form, ai_events_summary: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                AI Telemetry / Evidence Payload (เข้ารหัส AES-256-GCM ก่อนเก็บ IPFS)
              </label>
              <textarea
                rows={2}
                required
                value={form.evidence_clip_log}
                onChange={(e) => setForm({ ...form, evidence_clip_log: e.target.value })}
                className="input-field font-mono text-[12px]"
              />
            </div>
          </div>

          {error && (
            <div
              className="rounded-[4px] border px-3.5 py-2.5 text-[13px]"
              style={{
                backgroundColor: 'var(--err-bg)',
                borderColor: 'var(--err-border)',
                color: 'var(--err-ink)',
              }}
            >
              {error}
            </div>
          )}

          <div className="border-t border-[var(--border)] pt-4">
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              <PlusSquare className="h-4 w-4" strokeWidth={1.6} />
              {submitting
                ? 'กำลังเข้ารหัส AES-256 และโหวต PoIA Consensus...'
                : 'ส่งเข้า PoIA Consensus และสร้าง Block ใหม่'}
            </button>
          </div>
        </div>
      </form>

      {/* Right: Pipeline Spec & Live Result (5 cols) */}
      <aside className="panel lg:col-span-5">
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-5 py-4">
          <Vote className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
          <h3 className="text-[14px] font-semibold text-[var(--text)]">
            ขั้นตอนการประมวลผลใน Rust Core
          </h3>
        </div>

        <ol className="divide-y divide-[var(--border)] border-b border-[var(--border)] text-[13px]">
          <li className="flex items-start gap-3 px-5 py-3.5">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" strokeWidth={1.6} />
            <div>
              <div className="font-medium text-[var(--text)]">1. PDPA &amp; Score Hashing</div>
              <div className="text-[12px] text-[var(--muted)]">
                แฮชรหัสนักศึกษาและผลสอบด้วย SHA-256 ไม่เก็บชื่อจริงบนเชน
              </div>
            </div>
          </li>
          <li className="flex items-start gap-3 px-5 py-3.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" strokeWidth={1.6} />
            <div>
              <div className="font-medium text-[var(--text)]">2. AES-256-GCM → IPFS</div>
              <div className="text-[12px] text-[var(--muted)]">
                เข้ารหัสไฟล์หลักฐานสร้าง CID และแยกเก็บ AES Key ไว้เฉพาะ University DB
              </div>
            </div>
          </li>
          <li className="flex items-start gap-3 px-5 py-3.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" strokeWidth={1.6} />
            <div>
              <div className="font-medium text-[var(--text)]">3. PoIA BFT (≥ 66.7% / ≥ 3 Orgs)</div>
              <div className="text-[12px] text-[var(--muted)]">
                5 Validator Nodes ตรวจความถูกต้อง โหวตผ่านแล้วรับ +10 V-Credit
              </div>
            </div>
          </li>
        </ol>

        <div className="p-5">
          {result ? (
            <div className="space-y-4">
              <div
                className="rounded-[4px] border px-3.5 py-2.5 text-[13px] font-medium"
                style={{
                  backgroundColor: 'var(--ok-bg)',
                  borderColor: 'var(--ok-border)',
                  color: 'var(--ok-ink)',
                }}
              >
                {result.message}
              </div>

              {result.block && (
                <dl className="space-y-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-sunk)] p-3.5 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <dt className="text-[var(--muted)]">BLOCK INDEX</dt>
                    <dd className="font-semibold text-[var(--text)]">#{result.block.index}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">BLOCK HASH</dt>
                    <dd className="break-all text-[var(--text)]">{result.block.block_hash}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">IPFS CID</dt>
                    <dd className="break-all text-[var(--ok-ink)]">{result.ipfs_cid}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--muted)]">TRUST AWARDED</dt>
                    <dd className="text-[var(--text)]">
                      +{result.block.data.trust_score_awarded}{' '}
                      {result.block.data.badge_awarded ?? '(Flagged)'}
                    </dd>
                  </div>
                </dl>
              )}

              <div className="divide-y divide-[var(--border)] rounded-[4px] border border-[var(--border)] text-[12px]">
                {result.consensus.votes.map((v) => (
                  <div key={v.node_id} className="flex items-center justify-between px-3 py-2">
                    <span className="truncate text-[var(--text)]">{v.node_name}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--ok-ink)]">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      {v.effective_weight.toFixed(1)}% (+{v.v_credit_reward} VC)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-[4px] border border-dashed border-[var(--border-strong)] p-5 text-center text-[13px] text-[var(--muted)]">
              กด &ldquo;ส่งเข้า PoIA Consensus&rdquo; เพื่อดูผลการเข้ารหัส SHA-256, AES-256 และคะแนนโหวตของทั้ง 5 โหนดที่นี่
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
