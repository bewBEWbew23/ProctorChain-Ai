import { useState } from 'react';
import {
  Award,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Coins,
  GraduationCap,
  Search,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../api';
import type { AnalyticsOverview, RecruiterVerifyResponse } from '../types';

interface Props {
  analytics: AnalyticsOverview;
  onRefresh: () => Promise<void>;
}

export function AnalyticsDashboard({ analytics, onRefresh }: Props) {
  const [studentId, setStudentId] = useState('B6706876');
  const [company, setCompany] = useState('SCB TechX (HR Recruiter)');
  const [verifyRes, setVerifyRes] = useState<RecruiterVerifyResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRecruiterVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.recruiterVerify(studentId, company);
      setVerifyRes(res);
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ตรวจสอบข้อมูลไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Unified Editorial Metric Strip (no 4 identical rounded cards) */}
      <section className="panel grid grid-cols-2 divide-y divide-[var(--border)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="px-6 py-4">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            Linked Blocks
          </div>
          <div className="mt-1 font-mono text-[28px] font-semibold leading-none text-[var(--text)]">
            {analytics.total_blocks}
          </div>
          <div className="mt-1.5 text-[12px] text-[var(--muted)]">
            Genesis #0 + {analytics.total_exam_records} Exam Blocks
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            Clean Integrity Rate
          </div>
          <div className="mt-1 font-mono text-[28px] font-semibold leading-none text-[var(--ok-ink)]">
            {analytics.overall_clean_rate_pct}%
          </div>
          <div className="mt-1.5 text-[12px] text-[var(--muted)]">
            Avg AI Score {analytics.avg_ai_integrity_score}%
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            Validator V-Credits
          </div>
          <div className="mt-1 flex items-center gap-2 font-mono text-[28px] font-semibold leading-none text-[var(--warn-ink)]">
            <Coins className="h-5 w-5" strokeWidth={1.6} />
            {analytics.total_v_credits_issued}
          </div>
          <div className="mt-1.5 text-[12px] text-[var(--muted)]">Consortium Incentive Pool</div>
        </div>
        <div className="px-6 py-4">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            External HR Checks
          </div>
          <div className="mt-1 font-mono text-[28px] font-semibold leading-none text-[var(--text)]">
            {analytics.recruiter_verifications_count}
          </div>
          <div className="mt-1.5 text-[12px] text-[var(--muted)]">Fee Share +5 VC / Active Node</div>
        </div>
      </section>

      {/* External Recruiter / HR Verification Bar */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              External Recruiter / HR Verification (Node Incentive Trigger)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[var(--muted)]">
            ตรวจสอบ Badge บนเชน → แบ่งค่าธรรมเนียม +5 V-Credit ให้โหนดที่ออนไลน์
          </span>
        </div>

        <div className="p-6">
          <form onSubmit={handleRecruiterVerify} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="รหัสนักศึกษา เช่น B6706876"
              className="input-field font-mono sm:col-span-3"
            />
            <input
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="ชื่อบริษัท / องค์กรผู้ตรวจสอบ"
              className="input-field sm:col-span-6"
            />
            <button type="submit" disabled={loading} className="btn-primary sm:col-span-3">
              <Search className="h-4 w-4" strokeWidth={1.6} />
              {loading ? 'กำลังตรวจสอบ...' : 'ตรวจสอบบน Blockchain'}
            </button>
          </form>

          {verifyRes && (
            <div
              className="mt-4 rounded-[4px] border p-4 text-[13px]"
              style={
                verifyRes.verified
                  ? {
                      backgroundColor: 'var(--ok-bg)',
                      borderColor: 'var(--ok-border)',
                    }
                  : {
                      backgroundColor: 'var(--err-bg)',
                      borderColor: 'var(--err-border)',
                    }
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-2 font-medium"
                  style={{ color: verifyRes.verified ? 'var(--ok-ink)' : 'var(--err-ink)' }}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                  {verifyRes.message}
                </div>
                {verifyRes.verified && (
                  <span
                    className="rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--ok-border)',
                      color: 'var(--ok-ink)',
                    }}
                  >
                    TRUST SCORE: {verifyRes.total_trust_score} PTS
                  </span>
                )}
              </div>

              {verifyRes.verified && (
                <div className="mt-3 grid grid-cols-1 gap-4 border-t border-[var(--ok-border)] pt-3 sm:grid-cols-2">
                  <div>
                    <div className="text-[var(--text)]">
                      <strong>{verifyRes.student_name}</strong> ({verifyRes.clean_exams}/
                      {verifyRes.total_exams} Clean Exams)
                    </div>
                    <div className="mt-1 break-all font-mono text-[11px] text-[var(--muted)]">
                      PDPA HASH: {verifyRes.student_id_hash}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-start gap-1.5">
                    {verifyRes.badges.map((b, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono text-[11px]"
                        style={{
                          backgroundColor: 'var(--warn-bg)',
                          borderColor: 'var(--warn-border)',
                          color: 'var(--warn-ink)',
                        }}
                      >
                        <Award className="h-3 w-3" strokeWidth={1.6} />
                        {b}
                      </span>
                    ))}
                    {verifyRes.university_perks_unlocked.map((p, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--text)]"
                      >
                        <Check className="h-3 w-3 text-[var(--ok-ink)]" strokeWidth={1.6} />
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Consortium Validator Nodes Table */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
            <h3 className="text-[15px] font-semibold text-[var(--text)]">
              PoIA Consortium Validator Nodes &amp; Incentive Ledger
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[var(--muted)]">
            MAX WEIGHT CAP ≤ 25% / ORG • SUPERMAJORITY ≥ 66.7%
          </span>
        </div>

        <div className="overflow-x-auto px-6 py-3">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase text-[var(--muted)]">
                <th className="py-2.5 pr-4">Validator / Organization</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4 text-right">Weight</th>
                <th className="py-2.5 pr-4 text-right">V-Credit</th>
                <th className="py-2.5 pr-4 text-right">Blocks</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {analytics.validators.map((node) => (
                <tr key={node.id}>
                  <td className="py-3 pr-4">
                    <div className="font-medium text-[var(--text)]">{node.name}</div>
                    <div className="text-[12px] text-[var(--muted)]">{node.organization}</div>
                  </td>
                  <td className="py-3 pr-4 text-[12px] text-[var(--muted)]">{node.role}</td>
                  <td className="py-3 pr-4 text-right font-mono font-medium text-[var(--text)]">
                    {node.reputation_weight.toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4 text-right font-mono font-semibold text-[var(--warn-ink)]">
                    {node.v_credits} VC
                  </td>
                  <td className="py-3 pr-4 text-right font-mono text-[var(--text)]">
                    {node.blocks_validated}
                  </td>
                  <td className="py-3 text-right">
                    {node.status === 'ACTIVE' ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--ok-bg)',
                          borderColor: 'var(--ok-border)',
                          color: 'var(--ok-ink)',
                        }}
                      >
                        <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
                        ACTIVE
                      </span>
                    ) : (
                      <span
                        className="inline-flex rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold"
                        style={{
                          backgroundColor: 'var(--err-bg)',
                          borderColor: 'var(--err-border)',
                          color: 'var(--err-ink)',
                        }}
                      >
                        SLASHED ({node.slashed_count}x)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Asymmetric 7/5 Split: Course/Faculty Stats & Student Trust Registry */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="panel lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-6 py-4">
            <BarChart3 className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
            <h3 className="text-[15px] font-semibold text-[var(--text)]">
              สถิติความโปร่งใสแยกตามสาขาและรายวิชา
            </h3>
          </div>

          <div className="divide-y divide-[var(--border)]">
            <div className="space-y-4 p-6">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                By Faculty / Department
              </div>
              {analytics.faculty_stats.map((f) => (
                <div key={f.faculty}>
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium text-[var(--text)]">{f.faculty}</span>
                    <span className="font-mono text-[12px] text-[var(--ok-ink)]">
                      {f.clean_rate_pct}% Clean • AI Avg {f.avg_ai_integrity}% ({f.total_exams})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-[2px] bg-[var(--surface-sunk)]">
                    <div
                      className="h-full"
                      style={{ width: `${f.clean_rate_pct}%`, backgroundColor: 'var(--ok-ink)' }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="px-6 py-4">
              <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                By Course
              </div>
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase text-[var(--muted)]">
                    <th className="py-2 pr-3">Course</th>
                    <th className="py-2 pr-3 text-right">AI Avg</th>
                    <th className="py-2 text-right">Clean / Flagged</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {analytics.course_stats.map((c) => (
                    <tr key={c.course_code}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-[var(--text)]">
                          <span className="font-mono">{c.course_code}</span> — {c.course_name}
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">{c.faculty}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono font-semibold text-[var(--ok-ink)]">
                        {c.avg_ai_integrity}%
                      </td>
                      <td className="py-2.5 text-right font-mono text-[var(--muted)]">
                        {c.clean_count} / {c.flagged_count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="panel lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-6 py-4">
            <GraduationCap className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
            <h3 className="text-[15px] font-semibold text-[var(--text)]">
              Student Trust Score &amp; Badges
            </h3>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {analytics.student_profiles.map((s) => (
              <div key={s.student_id_hash} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[14px] font-semibold text-[var(--text)]">
                      <span className="font-mono">{s.student_id}</span> — {s.student_name}
                    </div>
                    <div className="text-[12px] text-[var(--muted)]">
                      {s.faculty} • {s.clean_exams} Clean / {s.flagged_exams} Flagged
                    </div>
                  </div>
                  <div
                    className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono text-[12px] font-semibold"
                    style={{
                      backgroundColor: 'var(--warn-bg)',
                      borderColor: 'var(--warn-border)',
                      color: 'var(--warn-ink)',
                    }}
                  >
                    <Award className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {s.total_trust_score} pts
                  </div>
                </div>

                {(s.badges.length > 0 || s.perks.length > 0) && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {s.badges.map((b, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono text-[10px]"
                        style={{
                          backgroundColor: 'var(--warn-bg)',
                          borderColor: 'var(--warn-border)',
                          color: 'var(--warn-ink)',
                        }}
                      >
                        <Award className="h-3 w-3" strokeWidth={1.6} />
                        {b}
                      </span>
                    ))}
                    {s.perks.map((p, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border)] bg-[var(--surface-sunk)] px-2 py-0.5 text-[11px] text-[var(--text)]"
                      >
                        <Check className="h-3 w-3 text-[var(--ok-ink)]" strokeWidth={1.6} />
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
