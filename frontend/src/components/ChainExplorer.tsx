import { useState } from 'react';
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
}

function shortHash(h: string, len = 14) {
  if (!h || h.length <= len * 2) return h;
  return `${h.slice(0, len)}…${h.slice(-8)}`;
}

export function ChainExplorer({
  blocks,
  verificationDetails,
  ipfsObjects,
  dbRecords,
}: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number>(blocks.length > 1 ? blocks.length - 1 : 0);
  const [decryptResult, setDecryptResult] = useState<DecryptResponse | null>(null);
  const [decryptLoading, setDecryptLoading] = useState(false);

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
      alert(err instanceof Error ? err.message : 'Decryption request failed');
    } finally {
      setDecryptLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Horizontal Visual Chain Strip */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Blockchain Ledger Explorer ({blocks.length} Linked Blocks)
            </h2>
            <p className="text-sm text-slate-400">
              คลิกที่แต่ละ Block เพื่อดูรายละเอียด SHA-256, ผลโหวต PoIA Consensus และทดสอบถอดรหัสหลักฐาน Off-Chain (AES-256)
            </p>
          </div>
          <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            SHA-256 Linked Chain • PDPA On-Chain/Off-Chain Split
          </span>
        </div>

        <div className="flex items-stretch gap-2 overflow-x-auto pb-3">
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
                  onClick={() => handleSelectBlock(block.index)}
                  className={`group flex w-64 shrink-0 flex-col rounded-xl border p-4 text-left transition ${
                    !isValid
                      ? 'border-rose-500 bg-rose-950/40 shadow-lg shadow-rose-950/50'
                      : isSelected
                      ? 'border-indigo-400 bg-indigo-950/40 shadow-lg shadow-indigo-950/40'
                      : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-indigo-300">
                      BLOCK #{block.index}
                    </span>
                    {!isValid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                        <AlertTriangle className="h-3 w-3" /> TAMPERED
                      </span>
                    ) : isGenesis ? (
                      <span className="rounded-full bg-slate-700/80 px-2 py-0.5 text-[11px] text-slate-200">
                        GENESIS
                      </span>
                    ) : isFlagged ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                        <ShieldAlert className="h-3 w-3" /> FLAGGED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> CLEAN
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-medium text-white truncate">
                    {isGenesis ? 'ProctorChain Genesis' : block.data.course_code}
                  </div>
                  <div className="mb-3 text-xs text-slate-400 truncate">
                    {block.data.course_name}
                  </div>

                  <div className="space-y-1.5 border-t border-slate-800/80 pt-2.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">AI Integrity:</span>
                      <span
                        className={`font-semibold ${
                          block.data.ai_integrity_score >= 80
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {block.data.ai_integrity_score.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <div className="text-slate-500">Prev Hash:</div>
                      <div className="font-mono text-[10px] text-slate-400 truncate">
                        {shortHash(block.previous_hash, 10)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Block Hash (SHA-256):</div>
                      <div
                        className={`font-mono text-[10px] truncate ${
                          !isValid ? 'text-rose-300' : 'text-indigo-300'
                        }`}
                      >
                        {shortHash(block.block_hash, 10)}
                      </div>
                    </div>
                  </div>
                </button>

                {idx < blocks.length - 1 && (
                  <div className="flex shrink-0 flex-col items-center px-1.5">
                    <Link2
                      className={`h-5 w-5 ${
                        verifyMap.get(blocks[idx + 1].index)?.previous_hash_valid === false
                          ? 'text-rose-500'
                          : 'text-emerald-500/80'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Block Deep Inspector */}
      {selectedBlock && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left 2 cols: On-Chain Block Data */}
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Block #{selectedBlock.index} — On-Chain Data (Immutable)
                </h3>
                <p className="font-mono text-xs text-slate-400">
                  Timestamp: {selectedBlock.timestamp}
                </p>
              </div>
              {selectedBlock.data.badge_awarded && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  {selectedBlock.data.badge_awarded} (+{selectedBlock.data.trust_score_awarded} Trust)
                </span>
              )}
            </div>

            {selectedVerify && selectedVerify.issues.length > 0 && (
              <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 p-4">
                <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-rose-300">
                  <AlertTriangle className="h-4 w-4" /> Integrity Alert Detected on Block #{selectedBlock.index}
                </div>
                <ul className="list-disc space-y-1 pl-5 text-xs text-rose-200">
                  {selectedVerify.issues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Core 5 Mandatory Block Fields */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-xs text-slate-400">Block Index & Record ID</div>
                <div className="mt-1 font-mono text-sm font-semibold text-white">
                  #{selectedBlock.index} • {selectedBlock.data.record_id}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-xs text-slate-400">Course & Faculty</div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {selectedBlock.data.course_code} — {selectedBlock.data.faculty}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:col-span-2">
                <div className="text-xs text-slate-400">Previous Hash (Link to Block #{Math.max(0, selectedBlock.index - 1)})</div>
                <div className="mt-1 break-all font-mono text-xs text-slate-300">
                  {selectedBlock.previous_hash}
                </div>
              </div>
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-3 sm:col-span-2">
                <div className="text-xs text-indigo-300">Block Hash (SHA-256)</div>
                <div className="mt-1 break-all font-mono text-xs font-semibold text-indigo-200">
                  {selectedBlock.block_hash}
                </div>
              </div>
            </div>

            {/* PDPA On-Chain Commitments */}
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                On-Chain Privacy & Evidence Commitments (Activity 4)
              </div>
              <div className="grid grid-cols-1 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Student ID Hash (PDPA Anonymized):</span>
                  <div className="break-all font-mono text-slate-300">
                    {selectedBlock.data.student_id_hash}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Exam Score Hash (SHA-256):</span>
                  <div className="break-all font-mono text-slate-300">
                    {selectedBlock.data.score_sha256}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Evidence Clip Hash (SHA-256):</span>
                  <div className="break-all font-mono text-slate-300">
                    {selectedBlock.data.evidence_sha256}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Encrypted IPFS CID:</span>
                  <div className="break-all font-mono text-emerald-300">
                    {selectedBlock.data.ipfs_cid}
                  </div>
                </div>
              </div>
            </div>

            {/* PoIA Consensus Votes */}
            {selectedBlock.consensus.votes.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    PoIA Consensus Audit Trail
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                    Approved {selectedBlock.consensus.approval_percentage}% ({selectedBlock.consensus.approved_organizations}/{selectedBlock.consensus.votes.length} Orgs)
                  </span>
                </div>
                <div className="divide-y divide-slate-800/80">
                  {selectedBlock.consensus.votes.map((vote) => (
                    <div
                      key={vote.node_id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">{vote.node_name}</span>{' '}
                        <span className="text-slate-400">({vote.organization})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-slate-400">
                          Weight: {vote.effective_weight.toFixed(1)}%
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            vote.approved
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {vote.approved ? 'APPROVE' : 'REJECT'}
                        </span>
                        <span className="font-mono text-amber-300">+{vote.v_credit_reward} VC</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right 1 col: Off-Chain Storage & AES-256 Committee Decrypt */}
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Database className="h-4 w-4 text-indigo-400" />
              Off-Chain Storage (PDPA)
            </h3>

            {selectedBlock.index === 0 ? (
              <p className="text-sm text-slate-400">
                Genesis Block ทำหน้าที่เป็นจุดเริ่มต้นของเชน ไม่มีไฟล์วิดีโอหรือข้อมูลนักศึกษา Off-Chain
              </p>
            ) : (
              <>
                {/* University DB */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between font-semibold text-indigo-300">
                    <span>1. University Database (PII + AES Key)</span>
                    <KeyRound className="h-3.5 w-3.5" />
                  </div>
                  {selectedDb ? (
                    <div className="space-y-1 text-slate-300">
                      <div>
                        <span className="text-slate-500">Student:</span> {selectedDb.student_id} ({selectedDb.student_name})
                      </div>
                      <div>
                        <span className="text-slate-500">Exam Score:</span>{' '}
                        <span className="font-semibold text-white">{selectedDb.exam_score} / 100</span>
                      </div>
                      <div>
                        <span className="text-slate-500">AI Events:</span> {selectedDb.ai_events_summary}
                      </div>
                      <div>
                        <span className="text-slate-500">AES-256 Key:</span>{' '}
                        <span className="font-mono text-amber-300">{selectedDb.aes_key_preview}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-rose-400">DB Record missing</div>
                  )}
                </div>

                {/* IPFS Encrypted Storage */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between font-semibold text-emerald-300">
                    <span>2. IPFS Encrypted Storage</span>
                    <Lock className="h-3.5 w-3.5" />
                  </div>
                  {selectedIpfs ? (
                    <div className="space-y-1.5 text-slate-300">
                      <div>
                        <span className="text-slate-500">Algorithm:</span> {selectedIpfs.encryption_algo} ({selectedIpfs.file_size_kb} KB)
                      </div>
                      <div>
                        <span className="text-slate-500">Ciphertext (Encrypted):</span>
                        <div className="mt-1 break-all rounded bg-slate-900 p-2 font-mono text-[10px] text-slate-400">
                          {selectedIpfs.ciphertext_hex.slice(0, 120)}...
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-rose-400">IPFS Object missing</div>
                  )}
                </div>

                {/* PDPA Access Control & Decryption Test */}
                <div className="space-y-2.5 rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4">
                  <div className="text-xs font-semibold text-indigo-200">
                    ทดสอบเปิดดูคลิปหลักฐานบน IPFS (PDPA + AES-256)
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      disabled={decryptLoading}
                      onClick={() => handleDecrypt('PUBLIC_OUTSIDER')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      ลองเปิดแบบบุคคลภายนอก (มีแค่ CID)
                    </button>
                    <button
                      disabled={decryptLoading}
                      onClick={() => handleDecrypt('EXAM_COMMITTEE')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      ถอดรหัสแบบคณะกรรมการสอบสวน (ใช้ AES Key)
                    </button>
                  </div>

                  {decryptResult && (
                    <div
                      className={`mt-2 rounded-lg border p-3 text-xs ${
                        decryptResult.authorized && decryptResult.hash_matches_onchain
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                          : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-1.5 font-semibold">
                        {decryptResult.authorized && decryptResult.hash_matches_onchain ? (
                          <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <ShieldAlert className="h-4 w-4 text-rose-400" />
                        )}
                        {decryptResult.authorized ? 'Committee Access' : 'Access Denied (PDPA)'}
                      </div>
                      <p className="mb-2 leading-relaxed">{decryptResult.message}</p>
                      {decryptResult.decrypted_evidence && (
                        <div className="rounded bg-slate-950/80 p-2 font-mono text-[11px] text-emerald-300">
                          {decryptResult.decrypted_evidence}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
