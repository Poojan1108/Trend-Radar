"use client";

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RunScanModal from './components/RunScanModal';
import { api, DashboardStats, TrendItem } from './lib/api';

export default function Home() {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchData() {
    try {
      setLoading(true);
      const [statsData, trendsData] = await Promise.all([
        api.getStats(),
        api.getTrends(5),
      ]);
      setStats(statsData);
      setTrends(trendsData);
      setError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to connect to backend";
      setError(msg);
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();

    // Re-fetch when tab regains focus (user navigated away and back)
    const onFocus = () => fetchData();
    window.addEventListener("focus", onFocus);
    // Also listen for scan-complete events from other pages
    window.addEventListener("scan-complete", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("scan-complete", onFocus);
    };
  }, []);

  return (
    <>
      <header className="flex justify-between items-end mb-10 mt-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mb-2">
            Market Overview
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-base">
            Real-time market opportunities &amp; sentiment analysis
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[var(--color-primary)] text-background-dark px-5 py-2.5 rounded-xl hover:bg-[var(--color-primary)]/90 transition-colors flex items-center gap-2 font-bold shadow-sm shadow-[var(--color-primary)]/20 text-slate-900"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span className="text-sm">Run New Scan</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
          <span className="material-symbols-outlined text-[20px]">error</span>
          <span>Backend offline — showing cached data. Start the backend with: <code className="bg-red-500/20 px-2 py-0.5 rounded">uvicorn main:app --reload</code></span>
        </div>
      )}

      {/* Metric Cards Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <div className="bg-white dark:bg-background-dark/60 backdrop-blur-sm border border-slate-200 dark:border-[var(--color-primary)]/10 rounded-2xl p-6 shadow-sm dark:shadow-none hover:border-[var(--color-primary)]/30 transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--color-primary)]/10 flex items-center justify-center text-slate-600 dark:text-[var(--color-primary)]">
              <span className="material-symbols-outlined">monitoring</span>
            </div>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Total Keywords Tracked</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {loading ? "..." : stats?.total_keywords ?? 0}
          </p>
          {stats && stats.total_ranked > 0 && stats.total_ranked !== stats.total_keywords && (
            <p className="text-xs text-slate-400 mt-1">{stats.total_ranked} ranked</p>
          )}
        </div>

        <div className="bg-white dark:bg-background-dark/60 backdrop-blur-sm border border-slate-200 dark:border-[var(--color-primary)]/10 rounded-2xl p-6 shadow-sm dark:shadow-none hover:border-[var(--color-primary)]/30 transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--color-primary)]/10 flex items-center justify-center text-slate-600 dark:text-[var(--color-primary)]">
              <span className="material-symbols-outlined text-[#ff4500]">local_fire_department</span>
            </div>
            {stats && stats.active_breakouts > 0 && (
              <span className="flex items-center text-[#ff4500] text-sm font-bold bg-[#ff4500]/10 px-2 py-1 rounded-lg">
                <span className="material-symbols-outlined text-[16px] mr-1">arrow_upward</span>
                Hot
              </span>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Active Breakouts</p>
          <p className="text-3xl font-black text-[#ff4500] tracking-tight">
            {loading ? "..." : stats?.active_breakouts ?? 0}
          </p>
        </div>

        <div className="bg-white dark:bg-background-dark/60 backdrop-blur-sm border border-slate-200 dark:border-[var(--color-primary)]/10 rounded-2xl p-6 shadow-sm dark:shadow-none hover:border-[var(--color-primary)]/30 transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--color-primary)]/10 flex items-center justify-center text-slate-600 dark:text-[var(--color-primary)]">
              <span className="material-symbols-outlined">forum</span>
            </div>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Reddit Mentions (30D)</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {loading ? "..." : stats ? (stats.reddit_mentions_30d > 1000 ? `${(stats.reddit_mentions_30d / 1000).toFixed(1)}K` : stats.reddit_mentions_30d) : 0}
          </p>
        </div>

        <div className="bg-white dark:bg-background-dark/60 backdrop-blur-sm border border-slate-200 dark:border-[var(--color-primary)]/10 rounded-2xl p-6 shadow-sm dark:shadow-none hover:border-[var(--color-primary)]/30 transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--color-primary)]/10 flex items-center justify-center text-slate-600 dark:text-[var(--color-primary)]">
              <span className="material-symbols-outlined">speed</span>
            </div>
            {stats && stats.avg_velocity > 0 && (
              <span className="flex items-center text-emerald-600 dark:text-[var(--color-primary)] text-sm font-bold bg-emerald-50 dark:bg-[var(--color-primary)]/10 px-2 py-1 rounded-lg">
                <span className="material-symbols-outlined text-[16px] mr-1">arrow_upward</span>
                +{stats.avg_velocity}%
              </span>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Avg Velocity (90D)</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {loading ? "..." : stats ? `${stats.avg_velocity > 0 ? "+" : ""}${stats.avg_velocity}%` : "0%"}
          </p>
        </div>
      </section>

      {/* Top Trends Table */}
      <section className="bg-white dark:bg-background-dark/60 border border-slate-200 dark:border-[var(--color-primary)]/20 rounded-2xl overflow-hidden shadow-sm dark:shadow-none mb-8">
        <div className="p-6 border-b border-slate-200 dark:border-[var(--color-primary)]/20 flex justify-between items-center bg-slate-50/50 dark:bg-transparent">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-[var(--color-primary)]">radar</span>
            Top 5 Opportunities
          </h2>
          <Link href="/database" className="text-sm font-medium text-slate-600 dark:text-[var(--color-primary)] hover:text-slate-900 dark:hover:text-[var(--color-primary)]/80 transition-colors flex items-center gap-1">
            View Full Database
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[var(--color-primary)]/10 bg-slate-50/50 dark:bg-background-dark/40">
                <th className="px-6 py-4 font-semibold">Rank</th>
                <th className="px-6 py-4 font-semibold">Keyword</th>
                <th className="px-6 py-4 font-semibold">Category</th>
                <th className="px-6 py-4 font-semibold">Velocity (90D)</th>
                <th className="px-6 py-4 font-semibold">Opportunity Score</th>
                <th className="px-6 py-4 font-semibold">Breakout</th>
                <th className="px-6 py-4 font-semibold text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[var(--color-primary)]/5 text-sm">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-400">Loading trends...</td></tr>
              ) : trends.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-400">No trend data available. Run a scan first.</td></tr>
              ) : (
                trends.map((trend) => (
                  <tr key={trend.slug} className="group hover:bg-slate-50 dark:hover:bg-[var(--color-primary)]/5 transition-colors cursor-pointer"
                    onClick={() => router.push(`/trend/${trend.slug}`)}>
                    <td className="px-6 py-4 text-slate-500 font-medium">#{trend.rank}</td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-slate-900 dark:text-white capitalize">{trend.keyword}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-slate-100 dark:bg-[var(--color-primary)]/10 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[var(--color-primary)]/20">
                        {trend.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-900 dark:text-white font-semibold">{trend.growth_90d > 0 ? "+" : ""}{trend.growth_90d}%</span>
                        <span className={`material-symbols-outlined text-[16px] ${trend.growth_90d > 0 ? "text-[var(--color-primary)]" : "text-red-400"}`}>
                          {trend.growth_90d > 0 ? "arrow_upward" : "arrow_downward"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-[var(--color-primary)]/10 rounded-full overflow-hidden max-w-[100px]">
                          <div className="h-full bg-[var(--color-primary)] rounded-full" style={{ width: `${Math.min(trend.opportunity_score, 100)}%` }}></div>
                        </div>
                        <span className="text-slate-900 dark:text-white font-medium">{trend.opportunity_score}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {trend.breakout ? (
                        <span className="flex h-2 w-2 rounded-full bg-[var(--color-primary)]/20 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-primary)] opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-primary)]"></span>
                        </span>
                      ) : <span className="text-slate-500">-</span>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/trend/${trend.slug}`} className="text-slate-400 hover:text-[var(--color-primary)] transition-colors p-1">
                        <span className="material-symbols-outlined text-[20px]">chevron_right</span>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <RunScanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onScanComplete={() => {
          fetchData();
          window.dispatchEvent(new Event("scan-complete"));
        }}
      />
    </>
  );
}
