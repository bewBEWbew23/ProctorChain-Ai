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
  const [targetBlock, setTargetBlock] = useState<number>(
    examBlocks[3]?.index ?? examBlocks[0]?.index ?? 1
  );
  const [busy, setBusy] = useState(false);
  const [attackResult, setAttackResult] = useState<AttackSimulationResult | null>(null);

  const handleTamper = async (tamperType: string, newValue?: string) => {
    setBusy(true);
    try {
      await api.simulateTamper(targetBlock, tamperType, newValue);
      await onStateChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'จำลองการแก้ไขข้อมูลไม่สำเร็จ');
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
      alert(err instanceof Error ? err.message : 'รีเซ็ตเชนไม่สำเร็จ');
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
      alert(err instanceof Error ? err.message : 'จำลองการโจมตีไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Integrity Status Bar */}
      <section
        className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border px-6 py-4"
        style={
          verification.chain_valid
            ? {
                backgroundColor: 'var(--ok-bg)',
                borderColor: 'var(--ok-border)',
                color: 'var(--ok-ink)',
              }
            : {
                backgroundColor: 'var(--err-bg)',
                borderColor: 'var(--err-border)',
                color: 'var(--err-ink)',
              }
        }
      >
        <div className="flex items-center gap-3">
          {verification.chain_valid ? (
            <ShieldCheck className="h-7 w-7 shrink-0" strokeWidth={1.6} />
          ) : (
            <AlertOctagon className="h-7 w-7 shrink-0" strokeWidth={1.6} />
          )}
          <div>
            <div className="font-mono text-[13px] font-semibold">
              {verification.chain_valid
                ? `CHAIN INTEGRITY VERIFIED (${verification.valid_blocks}/${verification.total_blocks} BLOCKS VALID)`
                : `TAMPERING DETECTED ON BLOCK(S): ${verification.tampered_blocks.map((i) => `#${i}`).join(', ')}`}
            </div>
            <p className="text-[13px] text-[var(--text)]">
              {verification.chain_valid
                ? 'ค่า SHA-256 Block Hash, Previous Hash Link, Off-Chain Score Hash และ AES-256 IPFS ตรงกันทุกจุด'
                : 'ตรวจพบการดัดแปลงข้อมูลย้อนหลัง ค่า Hash หรือการถอดรหัส AES-256 ไม่ตรงกับหลักฐานบนบล็อกเชน'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onStateChanged}
            className="btn-secondary !px-3 !text-[12px]"
          >
            <RefreshCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            ตรวจซ้ำ
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleReset}
            className="btn-primary !px-3 !text-[12px]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            รีเซ็ตเชนกลับสภาพปกติ
          </button>
        </div>
      </section>

      {/* Section 1: Asymmetric 5/7 Tamper Lab & Verification Matrix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="panel lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-5 py-4">
            <ShieldAlert className="h-4 w-4 text-[var(--err-ink)]" strokeWidth={1.6} />
            <h3 className="text-[15px] font-semibold text-[var(--text)]">
              1. จำลองการแอบแก้ไขข้อมูล (Tamper Test)
            </h3>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                เลือก Block เป้าหมายที่จะทดลองแก้ไข
              </label>
              <select
                value={targetBlock}
                onChange={(e) => setTargetBlock(Number(e.target.value))}
                className="input-field font-mono text-[13px]"
              >
                {examBlocks.map((b) => (
                  <option key={b.index} value={b.index}>
                    Block #{b.index} — {b.data.course_code} (AI {b.data.ai_integrity_score}%)
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-[var(--border)] rounded-[4px] border border-[var(--border)]">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleTamper('ONCHAIN_AI_SCORE', '99.9')}
                className="block w-full px-4 py-3 text-left hover:bg-[var(--err-bg)]"
              >
                <div className="text-[13px] font-semibold text-[var(--err-ink)]">
                  A. แก้ AI Integrity Score บน Block → 99.9%
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--muted)]">
                  แก้ข้อมูล On-Chain โดยตรง ทำให้ SHA-256 Block Hash ไม่ตรงทันที
                </div>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleTamper('OFFCHAIN_EXAM_SCORE', '100.0')}
                className="block w-full px-4 py-3 text-left hover:bg-[var(--warn-bg)]"
              >
                <div className="text-[13px] font-semibold text-[var(--warn-ink)]">
                  B. Admin แอบแก้คะแนนใน University DB → 100.0
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--muted)]">
                  จำลองปัญหาฐานข้อมูลกลาง ค่า Hash คะแนนจะขัดแย้งกับ On-Chain Score Hash
                </div>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleTamper('OFFCHAIN_IPFS_CLIP')}
                className="block w-full px-4 py-3 text-left hover:bg-[var(--surface-sunk)]"
              >
                <div className="text-[13px] font-semibold text-[var(--text)]">
                  C. แอบตัดต่อ/แก้ไฟล์คลิปหลักฐานบน IPFS
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--muted)]">
                  AES-256-GCM auth tag และ Evidence SHA-256 จะตรวจพบการดัดแปลงทันที
                </div>
              </button>
            </div>
          </div>
        </section>

        <section className="panel lg:col-span-7">
          <div className="border-b border-[var(--border)] px-5 py-4">
            <h3 className="text-[15px] font-semibold text-[var(--text)]">
              Cryptographic Verification Matrix
            </h3>
          </div>

          <div className="overflow-x-auto px-5 py-3">
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase text-[var(--muted)]">
                  <th className="py-2 pr-3">Block</th>
                  <th className="py-2 pr-3">SHA-256 Hash</th>
                  <th className="py-2 pr-3">Prev Link</th>
                  <th className="py-2 pr-3">DB Score</th>
                  <th className="py-2 pr-3">IPFS AES/Hash</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono">
                {verification.details.map((d) => {
                  const allOk =
                    d.hash_valid &&
                    d.previous_hash_valid &&
                    d.offchain_score_valid &&
                    d.offchain_evidence_valid;
                  return (
                    <tr
                      key={d.index}
                      style={!allOk ? { backgroundColor: 'var(--err-bg)' } : undefined}
                    >
                      <td className="py-2.5 pr-3 font-semibold text-[var(--text)]">#{d.index}</td>
                      <td
                        className="py-2.5 pr-3 font-medium"
                        style={{ color: d.hash_valid ? 'var(--ok-ink)' : 'var(--err-ink)' }}
                      >
                        {d.hash_valid ? 'PASS' : 'MISMATCH'}
                      </td>
                      <td
                        className="py-2.5 pr-3 font-medium"
                        style={{
                          color: d.previous_hash_valid ? 'var(--ok-ink)' : 'var(--err-ink)',
                        }}
                      >
                        {d.previous_hash_valid ? 'LINKED' : 'BROKEN'}
                      </td>
                      <td
                        className="py-2.5 pr-3 font-medium"
                        style={{
                          color: d.offchain_score_valid ? 'var(--ok-ink)' : 'var(--err-ink)',
                        }}
                      >
                        {d.offchain_score_valid ? 'MATCH' : 'TAMPERED'}
                      </td>
                      <td
                        className="py-2.5 pr-3 font-medium"
                        style={{
                          color: d.offchain_evidence_valid ? 'var(--ok-ink)' : 'var(--err-ink)',
                        }}
                      >
                        {d.offchain_evidence_valid ? 'MATCH' : 'TAMPERED'}
                      </td>
                      <td className="py-2.5 text-right">
                        {allOk ? (
                          <span className="inline-flex items-center gap-1 text-[var(--ok-ink)]">
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            VALID
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--err-ink)]">
                            <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.6} />
                            INVALID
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
            <div
              className="border-t px-5 py-4 text-[12px]"
              style={{
                backgroundColor: 'var(--err-bg)',
                borderColor: 'var(--err-border)',
                color: 'var(--err-ink)',
              }}
            >
              <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase">
                Diagnostic Findings
              </div>
              {verification.details
                .filter((d) => d.issues.length > 0)
                .map((d) => (
                  <div key={d.index} className="mb-1.5">
                    <span className="font-mono font-semibold">Block #{d.index}:</span>{' '}
                    {d.issues.join(' | ')}
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>

      {/* Section 2: 51% Attack & Collusion Defense Simulator */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
              <h3 className="text-[15px] font-semibold text-[var(--text)]">
                2. จำลองการโจมตี 51% Attack และ Institutional Collusion (PoIA Defense)
              </h3>
            </div>
            <p className="mt-0.5 text-[13px] text-[var(--muted)]">
              พิสูจน์กลไกป้องกัน: Weight Cap ≤ 25% ต่อองค์กร + Supermajority ≥ 66.7% ข้าม ≥ 3 องค์กร + Reputation Slashing
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAttack('WEIGHT_DOMINANCE_51')}
              className="btn-danger"
            >
              จำลอง: Host ยึดเสียง 60% (51% Attack)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAttack('COLLUSION_FORGED_BLOCK')}
              className="btn-secondary"
            >
              จำลอง: Host + Faculty ฮั้วกัน (2/5 Nodes)
            </button>
          </div>
        </div>

        <div className="p-6">
          {attackResult ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ok-ink)]">
                  <Shield className="h-5 w-5" strokeWidth={1.6} />
                  ATTACK BLOCKED — {attackResult.attack_title}
                </div>
                <span
                  className="rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-semibold"
                  style={{
                    backgroundColor: 'var(--err-bg)',
                    borderColor: 'var(--err-border)',
                    color: 'var(--err-ink)',
                  }}
                >
                  APPROVAL {attackResult.consensus.approval_percentage}% / REQUIRED ≥{' '}
                  {attackResult.consensus.required_threshold_pct}%
                </span>
              </div>

              <p className="text-[14px] text-[var(--text)]">{attackResult.explanation}</p>

              <div className="flex flex-wrap gap-2">
                {attackResult.defense_mechanisms_triggered.map((mech, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border)] bg-[var(--surface-sunk)] px-2.5 py-1 font-mono text-[11px] text-[var(--text)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok-ink)]" strokeWidth={1.6} />
                    {mech}
                  </span>
                ))}
              </div>

              {attackResult.slashed_nodes.length > 0 && (
                <div
                  className="rounded-[4px] border px-4 py-2.5 font-mono text-[12px]"
                  style={{
                    backgroundColor: 'var(--err-bg)',
                    borderColor: 'var(--err-border)',
                    color: 'var(--err-ink)',
                  }}
                >
                  <span className="font-semibold">SLASHED: </span>
                  {attackResult.slashed_nodes.join('  |  ')}
                </div>
              )}

              <div className="overflow-x-auto rounded-[4px] border border-[var(--border)]">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-sunk)] font-mono text-[10px] uppercase text-[var(--muted)]">
                      <th className="px-4 py-2">Node</th>
                      <th className="px-4 py-2">Protocol Audit Action</th>
                      <th className="px-4 py-2 text-right">Effective Weight</th>
                      <th className="px-4 py-2 text-right">V-Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {attackResult.consensus.votes.map((v) => (
                      <tr key={v.node_id}>
                        <td className="px-4 py-2.5 font-medium text-[var(--text)]">
                          {v.node_name}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--muted)]">{v.reason}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-[var(--text)]">
                          {v.effective_weight.toFixed(1)}%
                        </td>
                        <td
                          className="px-4 py-2.5 text-right font-mono font-semibold"
                          style={{
                            color: v.v_credit_reward < 0 ? 'var(--err-ink)' : 'var(--ok-ink)',
                          }}
                        >
                          {v.v_credit_reward >= 0 ? `+${v.v_credit_reward}` : v.v_credit_reward} VC
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-[4px] border border-dashed border-[var(--border-strong)] p-6 text-center text-[13px] text-[var(--muted)]">
              เลือกจำลองการโจมตีจากปุ่มด้านบนเพื่อทดสอบการบังคับเพดานน้ำหนัก ≤ 25%, เกณฑ์ Supermajority ≥ 66.7% และระบบ Slashing
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
