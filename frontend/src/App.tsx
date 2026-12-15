import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Blocks,
  Camera,
  PlusSquare,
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

const NAV_TABS: { id: Tab; keyHint: string; label: string; icon: typeof Camera }[] = [
  { id: 'exam', keyHint: '1', label: 'ห้องสอบ AI', icon: Camera },
  { id: 'explorer', keyHint: '2', label: 'บัญชีบล็อกเชน', icon: Blocks },
  { id: 'submit', keyHint: '3', label: 'บันทึกผลสอบ', icon: PlusSquare },
  { id: 'verify', keyHint: '4', label: 'ตรวจสอบ & 51% Lab', icon: Activity },
  { id: 'analytics', keyHint: '5', label: 'สถิติ & HR Verify', icon: BarChart3 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('exam');
  const [chainData, setChainData] = useState<ChainOverviewResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setSyncing(true);
    try {
      setError(null);
      const [chainRes, analyticsRes] = await Promise.all([
        api.getChain(),
        api.getAnalytics(),
      ]);
      setChainData(chainRes);
      setAnalytics(analyticsRes);
      setLastSync(new Date().toTimeString().slice(0, 8));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'เชื่อมต่อ Rust Blockchain Node (127.0.0.1:3001) ไม่สำเร็จ'
      );
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < NAV_TABS.length) {
        setActiveTab(NAV_TABS[idx].id);
      } else if (e.key.toLowerCase() === 'r') {
        loadAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loadAll]);

  const chainValid = chainData?.verification.chain_valid ?? true;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Solid Editorial Masthead */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--text)] bg-[var(--text)] font-mono text-xs font-semibold tracking-tight text-[var(--surface)]">
              PC
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="text-[16px] font-semibold leading-none text-[var(--text)]">
                  ProctorChain-AI
                </h1>
                <span className="font-mono text-[11px] text-[var(--muted)]">v1.0 • PoIA</span>
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                ทะเบียนคุมสอบออนไลน์และตรวจสอบความโปร่งใสบนบล็อกเชน (Rust Core)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {chainData && (
              <div
                className="inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium"
                style={
                  chainValid
                    ? {
                        backgroundColor: 'var(--ok-bg)',
                        color: 'var(--ok-ink)',
                        borderColor: 'var(--ok-border)',
                      }
                    : {
                        backgroundColor: 'var(--err-bg)',
                        color: 'var(--err-ink)',
                        borderColor: 'var(--err-border)',
                      }
                }
              >
                {chainValid ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                    CHAIN VALID • {chainData.blocks.length} BLOCKS
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.6} />
                    TAMPER DETECTED ({chainData.verification.tampered_blocks.length})
                  </>
                )}
              </div>
            )}

            {lastSync && (
              <span className="hidden font-mono text-[11px] text-[var(--muted)] md:inline">
                SYNC {lastSync}
              </span>
            )}

            <button
              type="button"
              onClick={loadAll}
              disabled={syncing}
              className="btn-secondary !py-1.5 !px-3 !text-[12px]"
              title="ซิงค์ข้อมูลจาก Rust Node (ปุ่ม R)"
            >
              <RefreshCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>ซิงค์โหนด</span>
              <kbd className="kbd-hint hidden sm:inline">R</kbd>
            </button>
          </div>
        </div>

        {/* Hairline Bottom-Rule Navigation */}
        <nav
          aria-label="Primary workspaces"
          className="mx-auto flex max-w-[1320px] items-center gap-1 overflow-x-auto border-t border-[var(--border)] px-4 sm:px-6"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors duration-150 ${
                  active
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.6} />
                <span style={{ fontFamily: 'var(--font-display)' }}>{tab.label}</span>
                <kbd className="kbd-hint hidden md:inline">{tab.keyHint}</kbd>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6">
        {loading && (
          <div className="panel p-8 text-center">
            <div className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
              CONNECTING TO RUST NODE 127.0.0.1:3001
            </div>
            <p className="mt-2 text-sm text-[var(--text)]">
              กำลังโหลดข้อมูลบล็อกเชนและสถานะ Validator Nodes...
            </p>
          </div>
        )}

        {error && !loading && (
          <div
            className="rounded-[8px] border p-6"
            style={{
              backgroundColor: 'var(--err-bg)',
              borderColor: 'var(--err-border)',
              color: 'var(--err-ink)',
            }}
          >
            <div className="font-mono text-xs font-semibold uppercase tracking-wider">
              NODE CONNECTION ERROR
            </div>
            <p className="mt-1 text-sm font-medium">{error}</p>
            <p className="mt-2 font-mono text-xs">
              ตรวจสอบเซิร์ฟเวอร์ฝั่ง Rust ด้วยคำสั่ง: cd backend &amp;&amp; cargo run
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

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-3">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-4 font-mono text-[11px] text-[var(--muted)] sm:px-6">
          <span>ENG23 3055 • PROCTORCHAIN-AI (B6706876 / B6707590)</span>
          <span>RUST AXUM + SHA-256 + AES-256-GCM + TENSORFLOW.JS COCO-SSD</span>
        </div>
      </footer>
    </div>
  );
}
