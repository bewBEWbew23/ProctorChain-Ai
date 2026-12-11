import { useState } from 'react';
import {
  Award,
  BarChart3,
  Building2,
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
      alert(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Total Linked Blocks</div>
          <div className="mt-2 text-3xl font-bold text-white">{analytics.total_blocks}</div>
          <div className="mt-1 text-xs text-indigo-300">
            Genesis #0 + {analytics.total_exam_records} Exam Records
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Clean Integrity Rate</div>
          <div className="mt-2 text-3xl font-bold text-emerald-400">
            {analytics.overall_clean_rate_pct}%
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Avg AI Score: {analytics.avg_ai_integrity_score}%
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Validator V-Credits Issued</div>
          <div className="mt-2 flex items-center gap-2 text-3xl font-bold text-amber-300">
            <Coins className="h-6 w-6" /> {analytics.total_v_credits_issued}
          </div>
          <div className="mt-1 text-xs text-slate-400">Node Incentive Pool (Active)</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">External HR Verifications</div>
          <div className="mt-2 text-3xl font-bold text-indigo-300">
            {analytics.recruiter_verifications_count}
          </div>
          <div className="mt-1 text-xs text-slate-400">Fee Sharing → +5 VC / Node</div>
        </div>
      </div>

      {/* External Recruiter / HR Verification Portal (Live Incentive Demo!) */}
      <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Building2 className="h-4 w-4 text-indigo-400" />
              External Recruiter / HR Verification Portal (Live Node Incentive Demo)
            </h3>
            <p className="mt-0.5 text-xs text-slate-300">
              บริษัทภายนอกตรวจสอบ Trust Score & Digital Badge ของนักศึกษาบนเชน → แบ่งค่าธรรมเนียมตรวจสอบ (+5 V-Credit) ให้ Validator Nodes อัตโนมัติ!
            </p>
          </div>
        </div>

        <form onSubmit={handleRecruiterVerify} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="รหัสนักศึกษา เช่น B6706876"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white sm:col-span-4"
          />
          <input
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="ชื่อบริษัทผู้ตรวจสอบ"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white sm:col-span-5"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 sm:col-span-3"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Verifying...' : 'ตรวจสอบบน Blockchain'}
          </button>
        </form>

        {verifyRes && (
          <div
            className={`mt-4 rounded-xl border p-4 text-xs ${
              verifyRes.verified
                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-100'
                : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
            }`}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                {verifyRes.message}
              </div>
              {verifyRes.verified && (
                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 font-mono font-semibold text-amber-300">
                  Trust Score: {verifyRes.total_trust_score} pts
                </span>
              )}
            </div>
            {verifyRes.verified && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-slate-400">
                    Student: <span className="font-semibold text-white">{verifyRes.student_name}</span> ({verifyRes.clean_exams}/{verifyRes.total_exams} Clean Exams)
                  </div>
                  <div className="mt-1 break-all font-mono text-[10px] text-slate-400">
                    PDPA Hash: {verifyRes.student_id_hash}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-amber-300">Badges & University Perks Unlocked:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {verifyRes.badges.map((b, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-200"
                      >
                        🏅 {b}
                      </span>
                    ))}
                    {verifyRes.university_perks_unlocked.map((p, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-[11px] text-indigo-200"
                      >
                        ✨ {p}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Validator Nodes Table (PoIA Incentive & Weight Cap) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-white">
          <Server className="h-4 w-4 text-indigo-400" />
          PoIA Consortium Validator Nodes & Incentive Ledger
        </h3>
        <p className="mb-4 text-xs text-slate-400">
          แต่ละหน่วยงานถูกจำกัดน้ำหนักโหวตสูงสุดไม่เกิน 25% และได้รับ V-Credit จากการตรวจสอบ Block + ค่าธรรมเนียมตรวจสอบจากบริษัทภายนอก
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3">Node / Organization</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Weight (Cap ≤25%)</th>
                <th className="py-2 pr-3">V-Credit Reward</th>
                <th className="py-2 pr-3">Blocks Validated</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {analytics.validators.map((node) => (
                <tr key={node.id}>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-white">{node.name}</div>
                    <div className="text-[11px] text-slate-400">{node.organization}</div>
                  </td>
                  <td className="py-3 pr-3 text-slate-300">{node.role}</td>
                  <td className="py-3 pr-3 font-mono font-semibold text-indigo-300">
                    {node.reputation_weight.toFixed(1)}%
                  </td>
                  <td className="py-3 pr-3 font-mono font-bold text-amber-300">
                    {node.v_credits} VC
                  </td>
                  <td className="py-3 pr-3 font-mono text-slate-200">{node.blocks_validated}</td>
                  <td className="py-3">
                    {node.status === 'ACTIVE' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> ACTIVE
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 font-semibold text-rose-300">
                        SLASHED ({node.slashed_count}x)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Course & Faculty Stats + Student Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Course & Faculty Stats */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <BarChart3 className="h-4 w-4 text-emerald-400" />
            สถิติความโปร่งใสแยกตามรายวิชาและสาขา
          </h3>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              By Faculty / Department
            </div>
            {analytics.faculty_stats.map((f) => (
              <div
                key={f.faculty}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
              >
                <div className="flex justify-between font-semibold text-white">
                  <span>{f.faculty}</span>
                  <span className="text-emerald-400">{f.clean_rate_pct}% Clean</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${f.clean_rate_pct}%` }}
                  />
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {f.total_exams} exams • Avg AI Integrity: {f.avg_ai_integrity}%
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              By Course
            </div>
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
              {analytics.course_stats.map((c) => (
                <div key={c.course_code} className="flex items-center justify-between p-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">
                      {c.course_code} — {c.course_name}
                    </div>
                    <div className="text-[11px] text-slate-400">{c.faculty}</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-emerald-400">AI Avg: {c.avg_ai_integrity}%</div>
                    <div className="text-[11px] text-slate-400">
                      {c.clean_count} Clean / {c.flagged_count} Flagged
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Student Trust Score & Badges */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <GraduationCap className="h-4 w-4 text-amber-400" />
            Student Trust Score & Digital Badges
          </h3>
          <div className="space-y-3">
            {analytics.student_profiles.map((s) => (
              <div
                key={s.student_id_hash}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {s.student_id} — {s.student_name}
                    </div>
                    <div className="text-slate-400">
                      {s.faculty} • {s.clean_exams} Clean / {s.flagged_exams} Flagged
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 font-mono text-sm font-bold text-amber-300">
                    <Award className="h-3.5 w-3.5" /> {s.total_trust_score} pts
                  </div>
                </div>

                {s.badges.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {s.badges.map((b, i) => (
                      <span
                        key={i}
                        className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200"
                      >
                        🏅 {b}
                      </span>
                    ))}
                  </div>
                )}

                {s.perks.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {s.perks.map((p, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] text-indigo-300"
                      >
                        ✨ {p}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
