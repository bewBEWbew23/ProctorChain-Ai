import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Blocks,
  Camera,
  PlusCircle,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { api } from './api';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { ChainExplorer } from './components/ChainExplorer';
import { ExamRoom } from './components/ExamRoom';
import { ExamSubmitter } from './components/ExamSubmitter';
import { VerificationLab } from './components/VerificationLab';
import type { AnalyticsOverview, ChainOverviewResponse } from './types';

type Tab = 'exam' | 'explorer' | 'submit' | 'verify' | 'analytics';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('exam');
  const [chainData, setChainData] = useState<ChainOverviewResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [chainRes, analyticsRes] = await Promise.all([
        api.getChain(),
        api.getAnalytics(),
      ]);
      setChainData(chainRes);
      setAnalytics(analyticsRes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถเชื่อมต่อ Rust Blockchain Node (พอร์ต 3001) ได้'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const chainValid = chainData?.verification.chain_valid ?? true;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 shadow-lg shadow-indigo-950/60">
              <Blocks className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                ProctorChain-AI
              </h1>
              <p className="text-xs text-slate-400">
                AI Online Proctoring & Integrity Blockchain • Rust Core + PoIA Consensus
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {chainData && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  chainValid
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                }`}
              >
                {chainValid ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Chain Valid ({chainData.blocks.length} Blocks)
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Tamper Detected!
                  </>
                )}
              </div>
            )}
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              <RefreshCcw className="h-3.5 w-3.5" /> Sync Node
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3 sm:px-6">
          {[
            { id: 'exam' as Tab, label: 'AI Exam Room (Live)', icon: Camera },
            { id: 'explorer' as Tab, label: 'Blockchain Explorer', icon: Blocks },
            { id: 'submit' as Tab, label: 'Quick Add Block', icon: PlusCircle },
            { id: 'verify' as Tab, label: 'Verify, Tamper & 51% Lab', icon: Activity },
            { id: 'analytics' as Tab, label: 'Stats, Badges & HR Verify', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/60'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-12 text-center text-sm text-slate-400">
            กำลังเชื่อมต่อกับ Rust Blockchain Node...
          </div>
        )}

        {error && !loading && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-6 text-sm text-rose-200">
            <div className="font-semibold">Backend Connection Error</div>
            <p className="mt-1">{error}</p>
            <p className="mt-2 font-mono text-xs text-rose-300">
              กรุณาตรวจสอบว่า Rust server รันอยู่ที่ http://127.0.0.1:3001 (คำสั่ง: cd backend && cargo run)
            </p>
          </div>
        )}

        {!loading && !error && chainData && analytics && (
          <>
            {activeTab === 'exam' && (
              <ExamRoom
                onExamSubmitted={async () => {
                  await loadAll();
                }}
                onGoToExplorer={() => setActiveTab('explorer')}
              />
            )}
            {activeTab === 'explorer' && (
              <ChainExplorer
                blocks={chainData.blocks}
                verificationDetails={chainData.verification.details}
                ipfsObjects={chainData.ipfs_objects}
                dbRecords={chainData.university_db_records}
              />
            )}
            {activeTab === 'submit' && (
              <ExamSubmitter
                onBlockAdded={async () => {
                  await loadAll();
                }}
              />
            )}
            {activeTab === 'verify' && (
              <VerificationLab
                blocks={chainData.blocks}
                verification={chainData.verification}
                onStateChanged={loadAll}
              />
            )}
            {activeTab === 'analytics' && (
              <AnalyticsDashboard analytics={analytics} onRefresh={loadAll} />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-900 py-5 text-center text-xs text-slate-500">
        ENG23 3055 Introduction to Blockchain Technology • ProctorChain-AI Prototype (B6706876 & B6707590) • Rust + Axum + React/TypeScript
      </footer>
    </div>
  );
}
