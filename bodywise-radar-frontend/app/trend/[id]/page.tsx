"use client";

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { api, TrendDetail } from '../../lib/api';

function briefToHtml(md: string): string {
    return md
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/^### (.+)$/gm, '<h3 class="text-lg font-bold mt-5 mb-2 text-[var(--color-primary)]">$1</h3>')
        .replace(/^## (.+)$/gm, '<h2 class="text-xl font-black mt-6 mb-3 text-white">$1</h2>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
        .replace(/(<li[^>]*>.*<\/li>\n?)+/g, '<ul class="my-2 space-y-1">$&</ul>')
        .replace(/\n{2,}/g, '<br/><br/>')
        .replace(/\n/g, '<br/>');
}

export default function TrendDetailPage() {
    const params = useParams();
    const slug = params.id as string;
    const [trend, setTrend] = useState<TrendDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [brief, setBrief] = useState<string | null>(null);
    const [briefLoading, setBriefLoading] = useState(false);

    async function handleGenerateBrief() {
        if (!slug) return;
        setBriefLoading(true);
        try {
            const data = await api.generateBrief(slug);
            setBrief(data.brief);
        } catch {
            setBrief("Failed to generate brief. Please try again.");
        } finally {
            setBriefLoading(false);
        }
    }

    useEffect(() => {
        async function fetchTrend() {
            try {
                const data = await api.getTrendDetail(slug);
                setTrend(data);
            } catch (err: unknown) {
                setError(err instanceof Error ? err.message : "Trend not found");
            } finally {
                setLoading(false);
            }
        }
        if (slug) fetchTrend();
    }, [slug]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="text-slate-400 flex items-center gap-3">
                    <span className="material-symbols-outlined animate-spin">sync</span>
                    Loading trend data...
                </div>
            </div>
        );
    }

    if (error || !trend) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
                <span className="material-symbols-outlined text-[48px] text-red-400">error</span>
                <p className="text-red-400 text-lg">{error || "Trend not found"}</p>
                <Link href="/database" className="text-[var(--color-primary)] hover:underline">← Back to Database</Link>
            </div>
        );
    }

    return (
        <>
            <div className="mb-8 mt-6">
                <div className="flex flex-wrap gap-2 mb-4 items-center">
                    <Link href="/" className="text-slate-500 dark:text-slate-400 text-sm font-medium hover:text-[var(--color-primary)] transition-colors flex items-center gap-1">
                        <span className="material-symbols-outlined text-base">home</span> Home
                    </Link>
                    <span className="material-symbols-outlined text-slate-500 dark:text-slate-400 text-sm">chevron_right</span>
                    <Link href="/database" className="text-slate-500 dark:text-slate-400 text-sm font-medium hover:text-[var(--color-primary)] transition-colors">
                        {trend.category}
                    </Link>
                    <span className="material-symbols-outlined text-slate-500 dark:text-slate-400 text-sm">chevron_right</span>
                    <span className="text-[var(--color-primary)] text-sm font-medium capitalize">{trend.keyword}</span>
                </div>

                <div className="flex flex-wrap justify-between items-start gap-4">
                    <div className="flex flex-col gap-3">
                        <h1 className="text-5xl font-black leading-tight tracking-tight capitalize">{trend.keyword}</h1>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="px-3 py-1 bg-[var(--color-primary)]/20 text-[var(--color-primary)] border border-[var(--color-primary)]/30 rounded-full text-sm font-bold shadow-[0_0_15px_rgba(11,191,94,0.2)]">
                                Opportunity Score: {trend.opportunity_score}/100
                            </span>
                            <span className="px-3 py-1 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-sm font-medium border border-slate-300 dark:border-slate-700">
                                {trend.category}
                            </span>
                            {trend.breakout && (
                                <span className="px-3 py-1 bg-[#ff4500]/10 text-[#ff4500] border border-[#ff4500]/30 rounded-full text-sm font-bold">
                                    🔥 Breakout Detected
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <Link href="/database" className="flex cursor-pointer items-center justify-center gap-2 rounded-lg h-10 px-5 bg-transparent border border-[var(--color-primary)]/50 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 transition-colors text-sm font-bold backdrop-blur-sm">
                            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
                            Back to Radar
                        </Link>
                    </div>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
                {/* Left Column: Data */}
                <div className="w-full lg:w-[35%] flex flex-col gap-6">
                    <div className="flex flex-col gap-2 rounded-xl border border-[var(--color-primary)]/20 bg-white/5 dark:bg-background-dark/80 backdrop-blur-xl p-6 shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--color-primary)]/10 blur-[50px] rounded-full pointer-events-none"></div>
                        <h3 className="text-lg font-bold">Velocity Assessment</h3>
                        <p className="text-3xl font-black tracking-tight text-[var(--color-primary)]">{trend.velocity_label}</p>
                        <p className="text-sm text-slate-400 mt-2">
                            90-day growth of <strong className="text-white">{trend.growth_90d > 0 ? "+" : ""}{trend.growth_90d}%</strong> with a
                            180-day growth of <strong className="text-white">{trend.growth_180d > 0 ? "+" : ""}{trend.growth_180d}%</strong>
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="rounded-xl border border-[var(--color-primary)]/10 bg-white/5 dark:bg-background-dark/60 p-5 backdrop-blur-md">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-1">
                                <span className="material-symbols-outlined text-[18px]">trending_up</span>
                                <span className="text-xs font-bold uppercase tracking-wider">90D Growth</span>
                            </div>
                            <p className="text-2xl font-black text-[var(--color-primary)]">{trend.growth_90d > 0 ? "+" : ""}{trend.growth_90d}%</p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-primary)]/10 bg-white/5 dark:bg-background-dark/60 p-5 backdrop-blur-md">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-1">
                                <span className="material-symbols-outlined text-[18px]">show_chart</span>
                                <span className="text-xs font-bold uppercase tracking-wider">180D Growth</span>
                            </div>
                            <p className="text-2xl font-black text-[var(--color-primary)]">{trend.growth_180d > 0 ? "+" : ""}{trend.growth_180d}%</p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-primary)]/10 bg-white/5 dark:bg-background-dark/60 p-5 backdrop-blur-md">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-1">
                                <span className="material-symbols-outlined text-[18px]">timeline</span>
                                <span className="text-xs font-bold uppercase tracking-wider">Slope (8W)</span>
                            </div>
                            <p className="text-2xl font-black dark:text-white text-slate-900">{trend.slope_8w}</p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-primary)]/10 bg-white/5 dark:bg-background-dark/60 p-5 backdrop-blur-md">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-1">
                                <span className="material-symbols-outlined text-[18px]">bar_chart</span>
                                <span className="text-xs font-bold uppercase tracking-wider">Baseline</span>
                            </div>
                            <p className="text-2xl font-black dark:text-white text-slate-900">{trend.baseline}</p>
                        </div>
                    </div>

                    {/* Score Breakdown */}
                    <div className="rounded-xl border border-[var(--color-primary)]/20 bg-white/5 dark:bg-background-dark/80 backdrop-blur-xl p-6">
                        <h3 className="text-lg font-bold mb-4">Score Breakdown</h3>
                        <div className="space-y-3">
                            {[
                                { label: "Velocity", value: trend.velocity_score },
                                { label: "Acceleration", value: trend.acceleration_score },
                                { label: "Consistency", value: trend.consistency_score },
                                { label: "Reddit Signal", value: trend.reddit_score },
                                { label: "Baseline", value: trend.baseline_score },
                            ].map(({ label, value }) => (
                                <div key={label} className="flex items-center gap-3">
                                    <span className="text-xs text-slate-400 w-24">{label}</span>
                                    <div className="flex-1 h-1.5 bg-slate-200 dark:bg-[var(--color-primary)]/10 rounded-full overflow-hidden">
                                        <div className="h-full bg-[var(--color-primary)] rounded-full" style={{ width: `${Math.min(value, 100)}%` }}></div>
                                    </div>
                                    <span className="text-sm font-bold text-white w-8 text-right">{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column: Reddit & Social signals */}
                <div className="w-full lg:w-[65%] flex flex-col gap-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl p-8 lg:p-12 shadow-sm relative overflow-hidden">

                    <div className="flex gap-6 relative z-10 w-full">
                        <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/20 text-[var(--color-primary)] border border-[var(--color-primary)]/30 shadow-[0_0_15px_rgba(11,191,94,0.15)]">
                            <span className="material-symbols-outlined text-[24px]">forum</span>
                        </div>
                        <div className="w-full">
                            <h2 className="text-2xl font-bold mb-4">Reddit Community Signal</h2>
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="bg-slate-100 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <h4 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Total Mentions</h4>
                                    <p className="font-black text-2xl">{trend.total_mentions}</p>
                                </div>
                                <div className="bg-slate-100 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <h4 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Last 30 Days</h4>
                                    <p className="font-black text-2xl">{trend.recent_mentions_30d}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <hr className="border-slate-200 dark:border-slate-800" />

                    <div className="flex gap-6 relative z-10 w-full">
                        <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/20 text-[var(--color-primary)] border border-[var(--color-primary)]/30 shadow-[0_0_15px_rgba(11,191,94,0.15)]">
                            <span className="material-symbols-outlined text-[24px]">assessment</span>
                        </div>
                        <div className="w-full">
                            <h2 className="text-2xl font-bold mb-4">Trend Health</h2>
                            <div className="grid sm:grid-cols-3 gap-4">
                                <div className="bg-slate-100 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <h4 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Consistency</h4>
                                    <p className="font-medium text-slate-700 dark:text-slate-300">{trend.consistency_label}</p>
                                </div>
                                <div className="bg-slate-100 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <h4 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Volatility</h4>
                                    <p className="font-medium text-slate-700 dark:text-slate-300">{trend.volatility}</p>
                                </div>
                                <div className="bg-slate-100 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <h4 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Rank</h4>
                                    <p className="font-medium text-slate-700 dark:text-slate-300">#{trend.rank}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Brief Generator */}
            <div className="mt-8 rounded-xl border border-[var(--color-primary)]/20 bg-white/5 dark:bg-background-dark/80 backdrop-blur-xl p-8 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[var(--color-primary)]/5 blur-[80px] rounded-full pointer-events-none"></div>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 flex items-center justify-center rounded-full bg-[var(--color-primary)]/20 text-[var(--color-primary)] border border-[var(--color-primary)]/30">
                            <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold">AI Strategy Brief</h2>
                            <p className="text-sm text-slate-400">GPT-4o powered market intelligence</p>
                        </div>
                    </div>
                    <button
                        onClick={handleGenerateBrief}
                        disabled={briefLoading}
                        className="flex cursor-pointer items-center gap-2 rounded-lg h-10 px-6 bg-[var(--color-primary)] text-black font-bold text-sm hover:bg-[var(--color-primary)]/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(11,191,94,0.3)]"
                    >
                        {briefLoading ? (
                            <>
                                <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                                Generating...
                            </>
                        ) : (
                            <>
                                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                                {brief ? "Regenerate Brief" : "Generate Brief"}
                            </>
                        )}
                    </button>
                </div>
                {brief && (
                    <div className="prose prose-sm dark:prose-invert max-w-none bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-700/50 p-6 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: briefToHtml(brief) }}
                    />
                )}
                {!brief && !briefLoading && (
                    <div className="text-center py-8 text-slate-400">
                        <span className="material-symbols-outlined text-[40px] mb-2 block opacity-40">description</span>
                        <p className="text-sm">Click &quot;Generate Brief&quot; to create an AI-powered product opportunity analysis</p>
                    </div>
                )}
            </div>
        </>
    );
}
