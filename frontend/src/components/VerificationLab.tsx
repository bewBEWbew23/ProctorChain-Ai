import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  RefreshCcw,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { api } from '../api';
import type { AttackSimulationResult, Block, VerificationReport } from '../types';

interface Props {
  blocks: Block[];
  verification: VerificationReport;
  onStateChanged: () => Promise<void>;
}

export function VerificationLab({ blocks, verification, onStateChanged }: Props) {
  const examBlocks = blocks.filter((b) => b.index > 0);
  const [targetBlock, setTargetBlock] = useState<number>(examBlocks[3]?.index ?? examBlocks[0]?.index ?? 1);
  const [busy, setBusy] = useState(false);
  const [attackResult, setAttackResult] = useState<AttackSimulationResult | null>(null);

  const handleTamper = async (tamperType: string, newValue?: string) => {
    setBusy(true);
    try {
      await api.simulateTamper(targetBlock, tamperType, newValue);
      await onStateChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Tamper simulation failed');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await api.resetChain();
      setAttackResult(null);
      await onStateChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setBusy(false);
    }
  };

  const handleAttack = async (attackType: 'WEIGHT_DOMINANCE_51' | 'COLLUSION_FORGED_BLOCK') => {
    setBusy(true);
    try {
      const res = await api.simulateAttack(attackType);
      setAttackResult(res);
      await onStateChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Attack simulation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner: Chain Integrity Status */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
          verification.chain_valid
            ? 'border-emerald-500/40 bg-emerald-950/30'
            : 'border-rose-500/60 bg-rose-950/40'
        }`}
      >
        <div className="flex items-center gap-3">
          {verification.chain_valid ? (
            <ShieldCheck className="h-9 w-9 text-emerald-400" />
          ) : (
            <AlertOctagon className="h-9 w-9 text-rose-400" />
          )}
          <div>
            <h2 className="text-lg font-bold text-white">
              {verification.chain_valid
                ? `CHAIN INTEGRITY VERIFIED (${verification.valid_blocks}/${verification.total_blocks} Blocks Valid)`
                : `TAMPERING DETECTED ON BLOCK(S): ${verification.tampered_blocks.map((i) => `#${i}`).join(', ')}`}
            </h2>
            <p className="text-sm text-slate-300">
              {verification.chain_valid
                ? 'SHA-256 Block Hash, Previous Hash Link, Off-Chain Score Hash และ Off-Chain AES-256 IPFS ตรงกันทุกจุด'
                : 'ระบบตรวจพบการแก้ไขข้อมูลย้อนหลัง! ค่า SHA-256 หรือการถอดรหัส AES-256 ไม่ตรงกับค่าที่ล็อกไว้บน Blockchain'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            disabled={busy}
            onClick={onStateChanged}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RefreshCcw className="h-3.5 w-3.5" /> Re-Verify Chain
          </button>
          <button
            disabled={busy}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <RotateCcw className="h-3.5 w-3.5" /> รีเซ็ตเชนกลับสภาพปกติ
          </button>
        </div>
      </div>

      {/* Section 1: Data Tampering Lab */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              1. จำลองการแอบแก้ไขข้อมูล (Tamper Test)
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              เลือก Block แล้วลองจำลองการทุจริต 3 รูปแบบ เพื่อพิสูจน์ว่า Blockchain ตรวจจับการแก้ไขย้อนหลังได้ทันที
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              เลือก Block เป้าหมายที่จะทดลองแก้ไข:
            </label>
            <select
              value={targetBlock}
              onChange={(e) => setTargetBlock(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {examBlocks.map((b) => (
                <option key={b.index} value={b.index}>
                  Block #{b.index} — {b.data.course_code} (AI: {b.data.ai_integrity_score}% / {b.data.integrity_status})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <button
              disabled={busy}
              onClick={() => handleTamper('ONCHAIN_AI_SCORE', '99.9')}
              className="w-full rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-left transition hover:bg-rose-950/60"
            >
              <div className="text-sm font-semibold text-rose-300">
                A. แอบแก้ AI Integrity Score บน Block → 99.9%
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                จำลองการแก้ข้อมูล On-Chain โดยตรง → Block Hash (SHA-256) จะไม่ตรงทันที
              </div>
            </button>

            <button
              disabled={busy}
              onClick={() => handleTamper('OFFCHAIN_EXAM_SCORE', '100.0')}
              className="w-full rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5 text-left transition hover:bg-amber-950/60"
            >
              <div className="text-sm font-semibold text-amber-300">
                B. Admin แอบแก้คะแนนสอบใน University DB → 100.0
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                จำลองปัญหา Centralized DB → ค่า Hash คะแนนใหม่จะไม่ตรงกับ Score SHA-256 บนเชน
              </div>
            </button>

            <button
              disabled={busy}
              onClick={() => handleTamper('OFFCHAIN_IPFS_CLIP')}
              className="w-full rounded-xl border border-purple-500/40 bg-purple-950/30 p-3.5 text-left transition hover:bg-purple-950/60"
            >
              <div className="text-sm font-semibold text-purple-300">
                C. แอบตัดต่อ/ดัดแปลงคลิปหลักฐานบน IPFS
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                จำลองนักศึกษาแย้งว่าคลิปถูกตัดต่อ → AES-256-GCM & Evidence SHA-256 ฟ้องทันที
              </div>
            </button>
          </div>
        </div>

        {/* Diagnostic Table */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7">
          <h3 className="mb-4 text-base font-semibold text-white">
            Block-by-Block Cryptographic Verification Matrix
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">Block</th>
                  <th className="py-2 pr-3">Block Hash</th>
                  <th className="py-2 pr-3">Prev Link</th>
                  <th className="py-2 pr-3">DB Score Hash</th>
                  <th className="py-2 pr-3">IPFS AES/Hash</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {verification.details.map((d) => {
                  const allOk =
                    d.hash_valid &&
                    d.previous_hash_valid &&
                    d.offchain_score_valid &&
                    d.offchain_evidence_valid;
                  return (
                    <tr key={d.index} className={!allOk ? 'bg-rose-950/30' : ''}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-white">#{d.index}</td>
                      <td className="py-2.5 pr-3">
                        {d.hash_valid ? (
                          <span className="text-emerald-400">PASS</span>
                        ) : (
                          <span className="font-bold text-rose-400">MISMATCH</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {d.previous_hash_valid ? (
                          <span className="text-emerald-400">LINKED</span>
                        ) : (
                          <span className="font-bold text-rose-400">BROKEN</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {d.offchain_score_valid ? (
                          <span className="text-emerald-400">MATCH</span>
                        ) : (
                          <span className="font-bold text-rose-400">TAMPERED</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {d.offchain_evidence_valid ? (
                          <span className="text-emerald-400">MATCH</span>
                        ) : (
                          <span className="font-bold text-rose-400">TAMPERED</span>
                        )}
                      </td>
                      <td className="py-2.5">
                        {allOk ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Valid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 font-semibold text-rose-300">
                            <AlertTriangle className="h-3 w-3" /> Invalid
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {verification.details.some((d) => d.issues.length > 0) && (
            <div className="mt-4 space-y-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs">
              <div className="font-semibold text-rose-300">รายละเอียดความผิดปกติที่ตรวจพบ:</div>
              {verification.details
                .filter((d) => d.issues.length > 0)
                .map((d) => (
                  <div key={d.index} className="space-y-1">
                    <div className="font-mono font-bold text-rose-200">Block #{d.index}:</div>
                    {d.issues.map((issue, idx) => (
                      <div key={idx} className="pl-3 text-rose-200">
                        • {issue}
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Section 2: 51% Attack & Collusion Defense Simulator */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Swords className="h-4 w-4 text-amber-400" />
              2. จำลองการโจมตี 51% Attack & Institutional Collusion (PoIA Defense Lab)
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              พิสูจน์กลไกป้องกัน 51% Attack ของ PoIA: จำกัดเพดานโหวต ≤25%/องค์กร + Supermajority ≥66.7% + ข้าม ≥3 องค์กร + Reputation Slashing
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={busy}
              onClick={() => handleAttack('WEIGHT_DOMINANCE_51')}
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500"
            >
              จำลอง: Host Node ยึดเสียง 60% (51% Attack)
            </button>
            <button
              disabled={busy}
              onClick={() => handleAttack('COLLUSION_FORGED_BLOCK')}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
            >
              จำลอง: Host + Faculty ฮั้วกันลบหลักฐาน (2/5 Nodes)
            </button>
          </div>
        </div>

        {attackResult ? (
          <div className="space-y-4 rounded-xl border border-emerald-500/40 bg-slate-950/80 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-bold text-emerald-300">
                <Shield className="h-5 w-5" />
                ATTACK BLOCKED — {attackResult.attack_title}
              </div>
              <span className="rounded-full bg-rose-500/20 px-3 py-1 font-mono text-xs font-semibold text-rose-300">
                Approval: {attackResult.consensus.approval_percentage}% / Required ≥ {attackResult.consensus.required_threshold_pct}%
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-200">{attackResult.explanation}</p>

            <div className="flex flex-wrap gap-2">
              {attackResult.defense_mechanisms_triggered.map((mech, idx) => (
                <span
                  key={idx}
                  className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300"
                >
                  ✓ {mech}
                </span>
              ))}
            </div>

            {attackResult.slashed_nodes.length > 0 && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                <span className="font-semibold text-rose-300">Reputation Slashing Applied: </span>
                {attackResult.slashed_nodes.join(' | ')}
              </div>
            )}

            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">
              {attackResult.consensus.votes.map((v) => (
                <div
                  key={v.node_id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{v.node_name}</span>
                    <div className="text-slate-400">{v.reason}</div>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-slate-300">Weight: {v.effective_weight.toFixed(1)}%</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        v.v_credit_reward < 0
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {v.v_credit_reward >= 0 ? `+${v.v_credit_reward}` : v.v_credit_reward} VC
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-6 text-center text-sm text-slate-400">
            กดปุ่มจำลองการโจมตีด้านบนเพื่อดูการทำงานของ Weight Cap ≤ 25%, Supermajority ≥ 66.7% และระบบ Slashing แบบสดๆ
          </div>
        )}
      </div>
    </div>
  );
}
