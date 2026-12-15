import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Database,
  Eye,
  KeyRound,
  Link2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { api } from '../api';
import type {
  Block,
  BlockVerificationDetail,
  DecryptResponse,
  OffChainDbSummary,
  OffChainIpfsObject,
} from '../types';

interface Props {
  blocks: Block[];
  verificationDetails: BlockVerificationDetail[];
  ipfsObjects: OffChainIpfsObject[];
  dbRecords: OffChainDbSummary[];
  initialBlockIndex?: number;
}

function shortHash(h: string, len = 10) {
  if (!h || h.length <= len * 2) return h;
  return `${h.slice(0, len)}…${h.slice(-8)}`;
}

export function ChainExplorer({
  blocks,
  verificationDetails,
  ipfsObjects,
  dbRecords,
  initialBlockIndex,
}: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number>(
    initialBlockIndex !== undefined ? initialBlockIndex : blocks.length > 1 ? blocks.length - 1 : 0
  );
  const [decryptResult, setDecryptResult] = useState<DecryptResponse | null>(null);
  const [decryptLoading, setDecryptLoading] = useState(false);

  useEffect(() => {
    if (initialBlockIndex !== undefined) {
      setSelectedIndex(initialBlockIndex);
      setDecryptResult(null);
    }
  }, [initialBlockIndex]);

  const selectedBlock = blocks.find((b) => b.index === selectedIndex) ?? blocks[0];
  const verifyMap = new Map(verificationDetails.map((d) => [d.index, d]));
  const selectedVerify = selectedBlock ? verifyMap.get(selectedBlock.index) : undefined;
  const selectedDb = selectedBlock
    ? dbRecords.find((r) => r.record_id === selectedBlock.data.record_id)
    : undefined;
  const selectedIpfs = selectedBlock
    ? ipfsObjects.find((o) => o.cid === selectedBlock.data.ipfs_cid)
    : undefined;

  const handleSelectBlock = (idx: number) => {
    setSelectedIndex(idx);
    setDecryptResult(null);
  };

  const handleDecrypt = async (role: 'EXAM_COMMITTEE' | 'PUBLIC_OUTSIDER') => {
    if (!selectedBlock || selectedBlock.index === 0) return;
    setDecryptLoading(true);
    try {
      const res = await api.decryptEvidence(selectedBlock.index, role);
      setDecryptResult(res);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'คำขอถอดรหัสล้มเหลว');
    } finally {
      setDecryptLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Horizontal Linked Chain Strip */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3.5">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              IMMUTABLE CHAIN LEDGER • {blocks.length} LINKED BLOCKS
            </div>
            <h2 className="mt-0.5 text-[17px] font-semibold text-[var(--text)]">
              สำรวจบล็อกและสายโซ่ SHA-256
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[var(--muted)]">
            คลิกเลือก Block เพื่อตรวจ Hash, มติ PoIA และทดสอบถอดรหัส AES-256
          </span>
        </div>

        <div className="flex items-stretch gap-1.5 overflow-x-auto p-5">
          {blocks.map((block, idx) => {
            const v = verifyMap.get(block.index);
            const isValid = v
              ? v.hash_valid &&
                v.previous_hash_valid &&
                v.offchain_score_valid &&
                v.offchain_evidence_valid
              : true;
            const isSelected = selectedBlock?.index === block.index;
            const isGenesis = block.index === 0;
            const isFlagged = block.data.integrity_status === 'FLAGGED_REVIEW';

            return (
              <div key={block.index} className="flex items-center">
                <button
                  type="button"
                  onClick={() => handleSelectBlock(block.index)}
                  className="flex w-60 shrink-0 flex-col rounded-[4px] border p-3.5 text-left"
                  style={
                    !isValid
                      ? {
                          backgroundColor: 'var(--err-bg)',
                          borderColor: 'var(--err-ink)',
                          borderLeftWidth: '3px',
                        }
                      : isSelected
                      ? {
                          backgroundColor: 'var(--accent-tint)',
                          borderColor: 'var(--accent)',
                          borderLeftWidth: '3px',
                        }
                      : {
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                        }
                  }
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono text-[12px] font-semibold text-[var(--text)]">
                      BLOCK #{block.index}
                    </span>
                    {!isValid ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                        style={{ backgroundColor: 'var(--err-ink)', color: 'var(--surface)' }}
                      >
                        <AlertTriangle className="h-3 w-3" strokeWidth={1.6} />
                        TAMPERED
                      </span>
                    ) : isGenesis ? (
                      <span className="rounded-[2px] border border-[var(--border)] bg-[var(--surface-sunk)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                        GENESIS
                      </span>
                    ) : isFlagged ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                        style={{
                          backgroundColor: 'var(--warn-bg)',
                          borderColor: 'var(--warn-border)',
                          color: 'var(--warn-ink)',
                        }}
                      >
                        <ShieldAlert className="h-3 w-3" strokeWidth={1.6} />
                        FLAGGED
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                        style={{
                          backgroundColor: 'var(--ok-bg)',
                          borderColor: 'var(--ok-border)',
                          color: 'var(--ok-ink)',
                        }}
                      >
                        <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
                        CLEAN
                      </span>
                    )}
                  </div>

                  <div className="truncate font-mono text-[13px] font-medium text-[var(--text)]">
                    {isGenesis ? 'GENESIS-ROOT' : block.data.course_code}
                  </div>
                  <div className="mb-2.5 truncate text-[12px] text-[var(--muted)]">
                    {block.data.course_name}
                  </div>

                  <div className="space-y-1 border-t border-[var(--border)] pt-2 font-mono text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">AI INTEGRITY</span>
                      <span
                        className="font-semibold"
                        style={{
                          color:
                            block.data.ai_integrity_score >= 80
                              ? 'var(--ok-ink)'
                              : 'var(--warn-ink)',
                        }}
                      >
                        {block.data.ai_integrity_score.toFixed(1)}%
                      </span>
                    </div>
                    <div className="truncate text-[var(--muted)]">
                      PREV {shortHash(block.previous_hash, 8)}
                    </div>
                    <div
                      className="truncate font-medium"
                      style={{ color: !isValid ? 'var(--err-ink)' : 'var(--text)' }}
                    >
                      HASH {shortHash(block.block_hash, 8)}
                    </div>
                  </div>
                </button>

                {idx < blocks.length - 1 && (
                  <div className="flex shrink-0 items-center px-1">
                    <Link2
                      className="h-4 w-4"
                      strokeWidth={1.6}
                      style={{
                        color:
                          verifyMap.get(blocks[idx + 1].index)?.previous_hash_valid === false
                            ? 'var(--err-ink)'
                            : 'var(--muted)',
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Asymmetric 8/4 Deep Block Inspector */}
      {selectedBlock && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 8 cols: On-Chain Record & Consensus Table */}
          <section className="panel lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-6 py-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                  ON-CHAIN RECORD • BLOCK #{selectedBlock.index}
                </div>
                <h3 className="mt-0.5 text-[17px] font-semibold text-[var(--text)]">
                  {selectedBlock.data.course_code} — {selectedBlock.data.course_name}
                </h3>
              </div>
              {selectedBlock.data.badge_awarded && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--warn-bg)',
                    borderColor: 'var(--warn-border)',
                    color: 'var(--warn-ink)',
                  }}
                >
                  <Award className="h-3.5 w-3.5" strokeWidth={1.6} />
                  {selectedBlock.data.badge_awarded} (+{selectedBlock.data.trust_score_awarded})
                </span>
              )}
            </div>

            {selectedVerify && selectedVerify.issues.length > 0 && (
              <div
                className="border-b px-6 py-3.5 text-[13px]"
                style={{
                  backgroundColor: 'var(--err-bg)',
                  borderColor: 'var(--err-border)',
                  color: 'var(--err-ink)',
                }}
              >
                <div className="mb-1 flex items-center gap-2 font-mono text-[12px] font-semibold">
                  <AlertTriangle className="h-4 w-4" strokeWidth={1.6} />
                  INTEGRITY VIOLATION ON BLOCK #{selectedBlock.index}
                </div>
                <ul className="list-disc space-y-0.5 pl-5 text-[12px]">
                  {selectedVerify.issues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Flat Definition List for Mandatory Block Fields */}
            <dl className="divide-y divide-[var(--border)] text-[13px]">
              <div className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] uppercase text-[var(--muted)]">
                  Index / Record ID
                </dt>
                <dd className="font-mono font-medium text-[var(--text)] sm:col-span-3">
                  #{selectedBlock.index} • {selectedBlock.data.record_id} ({selectedBlock.data.faculty})
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] uppercase text-[var(--muted)]">Timestamp</dt>
                <dd className="font-mono text-[var(--text)] sm:col-span-3">
                  {selectedBlock.timestamp}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] uppercase text-[var(--muted)]">
                  Previous Hash
                </dt>
                <dd className="break-all font-mono text-[12px] text-[var(--muted)] sm:col-span-3">
                  {selectedBlock.previous_hash}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 bg-[var(--surface-sunk)] px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] font-semibold uppercase text-[var(--text)]">
                  Block Hash (SHA-256)
                </dt>
                <dd className="break-all font-mono text-[12px] font-semibold text-[var(--text)] sm:col-span-3">
                  {selectedBlock.block_hash}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] uppercase text-[var(--muted)]">
                  Student ID Hash (PDPA)
                </dt>
                <dd className="break-all font-mono text-[12px] text-[var(--text)] sm:col-span-3">
                  {selectedBlock.data.student_id_hash}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] uppercase text-[var(--muted)]">
                  Score Hash (SHA-256)
                </dt>
                <dd className="break-all font-mono text-[12px] text-[var(--text)] sm:col-span-3">
                  {selectedBlock.data.score_sha256}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] uppercase text-[var(--muted)]">
                  Evidence Hash (SHA-256)
                </dt>
                <dd className="break-all font-mono text-[12px] text-[var(--text)] sm:col-span-3">
                  {selectedBlock.data.evidence_sha256}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-4">
                <dt className="font-mono text-[11px] uppercase text-[var(--muted)]">
                  Encrypted IPFS CID
                </dt>
                <dd className="break-all font-mono text-[12px] font-medium text-[var(--ok-ink)] sm:col-span-3">
                  {selectedBlock.data.ipfs_cid}
                </dd>
              </div>
            </dl>

            {/* PoIA Votes Ledger */}
            {selectedBlock.consensus.votes.length > 0 && (
              <div className="border-t border-[var(--border)] px-6 py-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    PoIA Consensus Audit Trail
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[var(--ok-ink)]">
                    APPROVED {selectedBlock.consensus.approval_percentage}% (
                    {selectedBlock.consensus.approved_organizations}/
                    {selectedBlock.consensus.votes.length} ORGS)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase text-[var(--muted)]">
                        <th className="py-2 pr-3">Validator Node</th>
                        <th className="py-2 pr-3">Weight</th>
                        <th className="py-2 pr-3">Vote</th>
                        <th className="py-2 text-right">Reward</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {selectedBlock.consensus.votes.map((vote) => (
                        <tr key={vote.node_id}>
                          <td className="py-2 pr-3">
                            <span className="font-medium text-[var(--text)]">{vote.node_name}</span>{' '}
                            <span className="text-[var(--muted)]">({vote.organization})</span>
                          </td>
                          <td className="py-2 pr-3 font-mono text-[var(--muted)]">
                            {vote.effective_weight.toFixed(1)}%
                          </td>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            <span
                              style={{
                                color: vote.approved ? 'var(--ok-ink)' : 'var(--err-ink)',
                              }}
                            >
                              {vote.approved ? 'APPROVE' : 'REJECT'}
                            </span>
                          </td>
                          <td className="py-2 text-right font-mono text-[var(--warn-ink)]">
                            +{vote.v_credit_reward} VC
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Right 4 cols: Off-Chain Storage & PDPA Committee Decryption */}
          <aside className="panel lg:col-span-4">
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-5 py-4">
              <Database className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
              <h3 className="text-[14px] font-semibold text-[var(--text)]">
                Off-Chain Storage &amp; PDPA Access
              </h3>
            </div>

            {selectedBlock.index === 0 ? (
              <div className="p-5 text-[13px] text-[var(--muted)]">
                Genesis Block ทำหน้าที่เป็นจุดเริ่มต้นของสายโซ่ ไม่มีไฟล์หลักฐานหรือข้อมูลนักศึกษา Off-Chain
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {/* 1. University DB */}
                <div className="space-y-2 p-5 text-[13px]">
                  <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-[var(--muted)]">
                    <span>1. University DB (PII + Key)</span>
                    <KeyRound className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </div>
                  {selectedDb ? (
                    <dl className="space-y-1 text-[13px]">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--muted)]">นักศึกษา</dt>
                        <dd className="text-right font-medium text-[var(--text)]">
                          {selectedDb.student_id} • {selectedDb.student_name}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--muted)]">คะแนนสอบจริง</dt>
                        <dd className="font-mono font-semibold text-[var(--text)]">
                          {selectedDb.exam_score} / 100
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--muted)]">AES-256 Key</dt>
                        <dd className="font-mono text-[12px] text-[var(--warn-ink)]">
                          {selectedDb.aes_key_preview}
                        </dd>
                      </div>
                      <div className="pt-1 text-[12px] text-[var(--muted)]">
                        {selectedDb.ai_events_summary}
                      </div>
                    </dl>
                  ) : (
                    <div className="text-[var(--err-ink)]">ไม่พบข้อมูลใน University DB</div>
                  )}
                </div>

                {/* 2. IPFS Encrypted Ciphertext */}
                <div className="space-y-2 p-5 text-[13px]">
                  <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-[var(--muted)]">
                    <span>2. IPFS Encrypted Object</span>
                    <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </div>
                  {selectedIpfs ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[11px] text-[var(--muted)]">
                        <span>
                          {selectedIpfs.encryption_algo} • {selectedIpfs.file_size_kb} KB
                        </span>
                        {selectedIpfs.has_video_clip && (
                          <span
                            className="rounded-[2px] border px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: 'var(--accent-tint)',
                              borderColor: 'var(--accent)',
                              color: 'var(--accent)',
                            }}
                          >
                            VIDEO CLIP RECORDED
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text)]">
                        <span className="text-[var(--muted)]">Storage: </span>
                        {selectedIpfs.storage_provider}
                      </div>
                      {selectedIpfs.gateway_url && (
                        <a
                          href={selectedIpfs.gateway_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block font-mono text-[11px] underline text-[var(--accent)]"
                        >
                          เปิดไฟล์เข้ารหัส (.enc) บน Pinata Cloud →
                        </a>
                      )}
                      <div className="break-all rounded-[4px] border border-[var(--border)] bg-[var(--surface-sunk)] p-2.5 font-mono text-[10px] text-[var(--muted)]">
                        {selectedIpfs.ciphertext_hex.slice(0, 140)}…
                      </div>
                    </>
                  ) : (
                    <div className="text-[var(--err-ink)]">ไม่พบไฟล์บน IPFS</div>
                  )}
                </div>

                {/* 3. Role-based Decryption Verification */}
                <div className="space-y-3 p-5">
                  <div className="font-mono text-[11px] font-semibold uppercase text-[var(--muted)]">
                    3. ทดสอบสิทธิ์ถอดรหัส (PDPA)
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={decryptLoading}
                      onClick={() => handleDecrypt('PUBLIC_OUTSIDER')}
                      className="btn-secondary w-full !justify-start"
                    >
                      <Eye className="h-4 w-4" strokeWidth={1.6} />
                      เปิดแบบบุคคลภายนอก (มีแค่ CID)
                    </button>
                    <button
                      type="button"
                      disabled={decryptLoading}
                      onClick={() => handleDecrypt('EXAM_COMMITTEE')}
                      className="btn-primary w-full !justify-start"
                    >
                      <Unlock className="h-4 w-4" strokeWidth={1.6} />
                      ถอดรหัสแบบคณะกรรมการ (ใช้ AES Key)
                    </button>
                  </div>

                  {decryptResult && (
                    <div
                      className="rounded-[4px] border p-3 text-[12px]"
                      style={
                        decryptResult.authorized && decryptResult.hash_matches_onchain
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
                      <div className="mb-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                        {decryptResult.authorized && decryptResult.hash_matches_onchain ? (
                          <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                        ) : (
                          <ShieldAlert className="h-4 w-4" strokeWidth={1.6} />
                        )}
                        {decryptResult.authorized ? 'COMMITTEE DECRYPTED' : 'ACCESS DENIED (PDPA)'}
                      </div>
                      <p className="leading-snug">{decryptResult.message}</p>
                      {decryptResult.decrypted_video_data_url && (
                        <div className="mt-2.5 space-y-1">
                          <div className="font-mono text-[10px] font-semibold uppercase text-[var(--ok-ink)]">
                            Decrypted Webcam Evidence Clip (AES-256-GCM → Verified SHA-256)
                          </div>
                          <video
                            src={decryptResult.decrypted_video_data_url}
                            controls
                            playsInline
                            className="w-full rounded-[4px] border border-[var(--ok-border)] bg-[#1b1917]"
                          />
                        </div>
                      )}
                      {decryptResult.decrypted_evidence && (
                        <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-[2px] border border-[var(--ok-border)] bg-[var(--surface)] p-2 font-mono text-[10px] text-[var(--text)]">
                          {decryptResult.decrypted_evidence}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
