import { useState } from 'react';
import { CheckCircle2, Cpu, Lock, PlusCircle, ShieldCheck, Sparkles, Vote } from 'lucide-react';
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
  ai_events_summary: '0 violations | Continuous face verification 99.4% | Single active exam window',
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
  ai_events_summary: 'ALERT: Multiple faces detected (12s) + Browser tab switched 3 times -> Encrypted clip archived',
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
      setError(err instanceof Error ? err.message : 'Failed to submit exam');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Add New Exam Block (AI Proctoring + PoIA Consensus)
            </h2>
            <p className="text-sm text-slate-400">
              จำลองการส่งผลสอบออนไลน์ → เข้ารหัสหลักฐาน AES-256 → 5 Validator Nodes โหวตเห็นพ้อง → สร้าง Block ใหม่
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setForm(CLEAN_PRESET)}
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              ตัวอย่าง: สอบโปร่งใส (96.8%)
            </button>
            <button
              type="button"
              onClick={() => setForm(FLAGGED_PRESET)}
              className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
            >
              ตัวอย่าง: AI แจ้งเตือนทุจริต (58.5%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">รหัสนักศึกษา (จะถูก Hash ด้วย SHA-256)</label>
            <input
              required
              value={form.student_id}
              onChange={(e) => setForm({ ...form, student_id: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">ชื่อนักศึกษา (เก็บเฉพาะ Off-Chain DB)</label>
            <input
              required
              value={form.student_name}
              onChange={(e) => setForm({ ...form, student_name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">รหัสวิชา</label>
            <input
              required
              value={form.course_code}
              onChange={(e) => setForm({ ...form, course_code: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">สาขา / คณะ</label>
            <input
              required
              value={form.faculty}
              onChange={(e) => setForm({ ...form, faculty: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-300">ชื่อรายวิชา</label>
            <input
              required
              value={form.course_name}
              onChange={(e) => setForm({ ...form, course_name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              คะแนนสอบ (0–100) — เก็บ Off-Chain + Hash On-Chain
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="100"
              required
              value={form.exam_score}
              onChange={(e) => setForm({ ...form, exam_score: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 flex justify-between text-xs font-medium text-slate-300">
              <span>AI Integrity Score (เกณฑ์โปร่งใส ≥ 80%)</span>
              <span
                className={`font-bold ${
                  form.ai_integrity_score >= 80 ? 'text-emerald-400' : 'text-amber-400'
                }`}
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
              className="mt-2 w-full accent-indigo-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-300">
              สรุปพฤติกรรมจาก AI Proctoring
            </label>
            <input
              required
              value={form.ai_events_summary}
              onChange={(e) => setForm({ ...form, ai_events_summary: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-300">
              ข้อมูลคลิปวิดีโอ & AI Log ดิบ (จะถูกเข้ารหัส AES-256-GCM ก่อนเก็บลง IPFS)
            </label>
            <textarea
              rows={2}
              required
              value={form.evidence_clip_log}
              onChange={(e) => setForm({ ...form, evidence_clip_log: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-500 disabled:opacity-50"
        >
          <PlusCircle className="h-4 w-4" />
          {submitting
            ? 'กำลังเข้ารหัส AES-256 & รัน PoIA Consensus...'
            : 'ส่งเข้า PoIA Consensus & เพิ่ม Block ใหม่ลง Blockchain'}
        </button>
      </form>

      {/* Right Column: Live Consensus & Pipeline Result */}
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5">
        <h3 className="flex items-center gap-2 text-base font-semibold text-white">
          <Vote className="h-4 w-4 text-indigo-400" />
          PoIA Consensus Execution Pipeline
        </h3>

        <div className="space-y-2.5 text-xs text-slate-300">
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
            <div>
              <div className="font-semibold text-white">1. AI Proctoring & PDPA Hashing</div>
              <div className="text-slate-400">Hash รหัสนักศึกษา + ผลสอบด้วย SHA-256 เพื่อไม่ให้ PII รั่วไหลบนเชน</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <div className="font-semibold text-white">2. AES-256-GCM Encryption → IPFS</div>
              <div className="text-slate-400">เข้ารหัสคลิป/AI Log ลง IPFS ได้ CID และเก็บ AES Key ไว้เฉพาะฐานข้อมูลมหาวิทยาลัย</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <div className="font-semibold text-white">3. PoIA Weighted BFT (≥ 66.7% & ≥ 3 Orgs)</div>
              <div className="text-slate-400">5 Nodes อิสระตรวจสอบความถูกต้อง โหวตผ่านแล้วรับ +10 V-Credit และออก Trust Score/Badge</div>
            </div>
          </div>
        </div>

        {result && (
          <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <Sparkles className="h-4 w-4" />
              {result.message}
            </div>
            {result.block && (
              <div className="space-y-1 rounded-lg bg-slate-950/80 p-3 font-mono text-[11px] text-slate-300">
                <div>Block Index: #{result.block.index}</div>
                <div className="break-all text-indigo-300">Hash: {result.block.block_hash}</div>
                <div className="break-all text-emerald-300">IPFS CID: {result.ipfs_cid}</div>
                <div>
                  Trust Awarded: +{result.block.data.trust_score_awarded}{' '}
                  {result.block.data.badge_awarded ? `(${result.block.data.badge_awarded})` : '(Flagged)'}
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">ผลการโหวตจาก 5 Validator Nodes:</div>
              {result.consensus.votes.map((v) => (
                <div
                  key={v.node_id}
                  className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-1.5 text-xs"
                >
                  <span className="text-slate-200">{v.node_name}</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {v.effective_weight.toFixed(1)}% (+{v.v_credit_reward} VC)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
