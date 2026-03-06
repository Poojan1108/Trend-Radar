"use client";

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api, TrendItem } from '../lib/api';

const CATEGORY_COLORS: Record<string, string> = {
    "Skin Concerns": "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300 border-teal-200 dark:border-teal-800/50",
    "Hair Concerns": "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300 border-pink-200 dark:border-pink-800/50",
    "Supplements": "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50",
    "Wellness": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
    "Weight Management": "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800/50",
};

function getCategoryClass(cat: string): string {
    return CATEGORY_COLORS[cat] || "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
}

function getVelocityColor(label: string): string {
    switch (label) {
        case "Very High": return "text-emerald-700 dark:text-[var(--color-primary)]";
        case "High": return "text-emerald-600 dark:text-emerald-400";
        case "Medium": return "text-orange-500 dark:text-orange-400";
        case "Low": return "text-slate-500 dark:text-slate-400";
        default: return "text-red-600 dark:text-red-400";
    }
}

function getScoreBarColor(score: number): string {
    if (score >= 80) return "bg-[var(--color-primary)]";
    if (score >= 60) return "bg-yellow-400";
    if (score >= 40) return "bg-orange-400";
    return "bg-red-500";
}

/** Heatmap background for score cells (subtle colored backgrounds) */
function getScoreHeatBg(score: number): string {
    if (score >= 80) return "bg-emerald-500/15";
    if (score >= 60) return "bg-yellow-500/10";
    if (score >= 40) return "bg-orange-500/10";
    if (score > 0) return "bg-red-500/10";
    return "";
}

type SortKey = "rank" | "keyword" | "category" | "velocity_label" | "opportunity_score" | "consistency_label" | "reddit_score";
type SortDir = "asc" | "desc";

const VELOCITY_ORDER: Record<string, number> = {
    "Very High": 5, "High": 4, "Medium": 3, "Low": 2, "Declining": 1,
};
const CONSISTENCY_ORDER: Record<string, number> = {
    "Stable": 3, "Moderate": 2, "Volatile": 1,
};

export default function Database() {
    const router = useRouter();
    const [trends, setTrends] = useState<TrendItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [minScore, setMinScore] = useState(0);
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [categories, setCategories] = useState<string[]>([]);

    // Toggle filters
    const [breakoutsOnly, setBreakoutsOnly] = useState(false);
    const [hasReddit, setHasReddit] = useState(false);
    const [highConsistency, setHighConsistency] = useState(false);

    // Sort
    const [sortKey, setSortKey] = useState<SortKey>("rank");
    const [sortDir, setSortDir] = useState<SortDir>("asc");

    useEffect(() => {
        async function fetchTrends() {
            try {
                const data = await api.getTrends();
                setTrends(data);
                const cats = [...new Set(data.map((t) => t.category))].sort();
                setCategories(cats);
            } catch (err) {
                console.error("Failed to fetch trends:", err);
            } finally {
                setLoading(false);
            }
        }
        fetchTrends();

        const onFocus = () => fetchTrends();
        window.addEventListener("focus", onFocus);
        window.addEventListener("scan-complete", onFocus);
        return () => {
            window.removeEventListener("focus", onFocus);
            window.removeEventListener("scan-complete", onFocus);
        };
    }, []);

    const filtered = useMemo(() => {
        let result = [...trends];
        if (selectedCategory !== "All") {
            result = result.filter((t) => t.category === selectedCategory);
        }
        if (minScore > 0) {
            result = result.filter((t) => t.opportunity_score >= minScore);
        }
        if (breakoutsOnly) {
            result = result.filter((t) => t.breakout);
        }
        if (hasReddit) {
            result = result.filter((t) => t.reddit_score > 0);
        }
        if (highConsistency) {
            result = result.filter((t) => t.consistency_label === "Stable");
        }

        // Sort
        result.sort((a, b) => {
            let cmp = 0;
            switch (sortKey) {
                case "rank":
                    cmp = a.rank - b.rank;
                    break;
                case "keyword":
                    cmp = a.keyword.localeCompare(b.keyword);
                    break;
                case "category":
                    cmp = a.category.localeCompare(b.category);
                    break;
                case "velocity_label":
                    cmp = (VELOCITY_ORDER[a.velocity_label] ?? 0) - (VELOCITY_ORDER[b.velocity_label] ?? 0);
                    break;
                case "opportunity_score":
                    cmp = a.opportunity_score - b.opportunity_score;
                    break;
                case "consistency_label":
                    cmp = (CONSISTENCY_ORDER[a.consistency_label] ?? 0) - (CONSISTENCY_ORDER[b.consistency_label] ?? 0);
                    break;
                case "reddit_score":
                    cmp = a.reddit_score - b.reddit_score;
                    break;
            }
            return sortDir === "asc" ? cmp : -cmp;
        });

        return result;
    }, [trends, selectedCategory, minScore, breakoutsOnly, hasReddit, highConsistency, sortKey, sortDir]);

    function toggleSort(key: SortKey) {
        if (sortKey === key) {
            setSortDir(sortDir === "asc" ? "desc" : "asc");
        } else {
            setSortKey(key);
            setSortDir(key === "opportunity_score" || key === "reddit_score" ? "desc" : "asc");
        }
    }

    function SortIcon({ col }: { col: SortKey }) {
        if (sortKey !== col) return <span className="material-symbols-outlined text-[14px] opacity-0 group-hover/th:opacity-40">unfold_more</span>;
        return <span className="material-symbols-outlined text-[14px] text-[var(--color-primary)]">{sortDir === "asc" ? "arrow_upward" : "arrow_downward"}</span>;
    }

    function clearAllFilters() {
        setSelectedCategory("All");
        setMinScore(0);
        setBreakoutsOnly(false);
        setHasReddit(false);
        setHighConsistency(false);
    }

    const hasActiveFilters = selectedCategory !== "All" || minScore > 0 || breakoutsOnly || hasReddit || highConsistency;

    return (
        <>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6 mt-6">
                <div className="flex flex-col gap-1">
                    <h1 className="text-slate-900 dark:text-white text-2xl font-bold leading-tight tracking-tight">Master Radar</h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-normal">
                        Full database view of {trends.length} market opportunities.
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="sticky top-0 z-40 bg-white/80 dark:bg-background-dark/80 backdrop-blur-md border border-slate-200 dark:border-[var(--color-primary)]/20 rounded-xl p-3 flex gap-3 flex-wrap mb-6 shadow-sm">
                <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="h-9 rounded-lg bg-slate-100 dark:bg-[var(--color-primary)]/10 px-3 min-w-[160px] border border-transparent hover:border-[var(--color-primary)]/30 transition-colors text-slate-700 dark:text-slate-200 text-sm font-medium appearance-none cursor-pointer"
                >
                    <option value="All">Category: All</option>
                    {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                    ))}
                </select>

                <div className="relative group flex items-center bg-slate-100 dark:bg-[var(--color-primary)]/10 rounded-lg px-3 h-9 border border-transparent hover:border-[var(--color-primary)]/30 transition-colors">
                    <span className="text-slate-700 dark:text-slate-200 text-sm font-medium mr-3 whitespace-nowrap">Opp Score:</span>
                    <input
                        className="w-24 h-1 bg-slate-300 dark:bg-[var(--color-primary)]/30 rounded-lg appearance-none cursor-pointer accent-[var(--color-primary)]"
                        max="100" min="0" type="range"
                        value={minScore}
                        onChange={(e) => setMinScore(Number(e.target.value))}
                    />
                    <span className="text-[var(--color-primary)] text-xs font-bold ml-3 w-8 text-right">&gt;{minScore}</span>
                </div>

                {/* Toggle Filters */}
                <button
                    onClick={() => setBreakoutsOnly(!breakoutsOnly)}
                    className={`h-9 px-3 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 border ${
                        breakoutsOnly
                            ? "bg-[#ff4500]/15 text-[#ff4500] border-[#ff4500]/30"
                            : "bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-transparent hover:border-[var(--color-primary)]/20"
                    }`}
                >
                    <span className="material-symbols-outlined text-[16px]">local_fire_department</span>
                    Breakouts
                </button>
                <button
                    onClick={() => setHasReddit(!hasReddit)}
                    className={`h-9 px-3 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 border ${
                        hasReddit
                            ? "bg-[var(--color-primary)]/15 text-[var(--color-primary)] border-[var(--color-primary)]/30"
                            : "bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-transparent hover:border-[var(--color-primary)]/20"
                    }`}
                >
                    <span className="material-symbols-outlined text-[16px]">forum</span>
                    Has Reddit
                </button>
                <button
                    onClick={() => setHighConsistency(!highConsistency)}
                    className={`h-9 px-3 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 border ${
                        highConsistency
                            ? "bg-[var(--color-primary)]/15 text-[var(--color-primary)] border-[var(--color-primary)]/30"
                            : "bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-transparent hover:border-[var(--color-primary)]/20"
                    }`}
                >
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    Stable Only
                </button>

                <div className="flex-1"></div>
                <span className="text-sm text-slate-400 self-center">{filtered.length} results</span>
                {hasActiveFilters && (
                    <button
                        onClick={clearAllFilters}
                        className="flex h-9 items-center justify-center gap-2 rounded-lg text-slate-500 hover:text-[var(--color-primary)] px-3 transition-colors text-sm font-medium"
                    >
                        <span className="material-symbols-outlined text-[18px]">filter_list_off</span>
                        Clear Filters
                    </button>
                )}
            </div>

            {/* Data Table */}
            <div className="flex-1 overflow-hidden flex flex-col rounded-xl border border-slate-200 dark:border-[var(--color-primary)]/20 bg-white dark:bg-[#0a1610] shadow-lg">
                <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 z-30 bg-slate-50 dark:bg-[#0d1d15] shadow-[0_1px_0_rgba(11,191,94,0.2)]">
                            <tr>
                                <th className="px-5 py-3 text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider w-12 cursor-pointer group/th select-none" onClick={() => toggleSort("rank")}>
                                    <span className="flex items-center gap-1"># <SortIcon col="rank" /></span>
                                </th>
                                <th className="px-5 py-3 text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider cursor-pointer group/th select-none" onClick={() => toggleSort("keyword")}>
                                    <span className="flex items-center gap-1">Trend Name <SortIcon col="keyword" /></span>
                                </th>
                                <th className="px-5 py-3 text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider cursor-pointer group/th select-none" onClick={() => toggleSort("category")}>
                                    <span className="flex items-center gap-1">Category <SortIcon col="category" /></span>
                                </th>
                                <th className="px-5 py-3 text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider cursor-pointer group/th select-none" onClick={() => toggleSort("velocity_label")}>
                                    <span className="flex items-center gap-1">Velocity <SortIcon col="velocity_label" /></span>
                                </th>
                                <th className="px-5 py-3 text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider cursor-pointer group/th select-none" onClick={() => toggleSort("opportunity_score")}>
                                    <span className="flex items-center gap-1">Opp Score <SortIcon col="opportunity_score" /></span>
                                </th>
                                <th className="px-5 py-3 text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider cursor-pointer group/th select-none" onClick={() => toggleSort("consistency_label")}>
                                    <span className="flex items-center gap-1">Consistency <SortIcon col="consistency_label" /></span>
                                </th>
                                <th className="px-5 py-3 text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider text-right cursor-pointer group/th select-none" onClick={() => toggleSort("reddit_score")}>
                                    <span className="flex items-center gap-1 justify-end">Reddit <SortIcon col="reddit_score" /></span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[var(--color-primary)]/10">
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">Loading trends data...</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">No trends match your filters.</td></tr>
                            ) : (
                                filtered.map((trend, idx) => (
                                    <tr
                                        key={`${trend.slug}-${idx}`}
                                        onClick={() => router.push(`/trend/${trend.slug}`)}
                                        className="hover:bg-slate-50 dark:hover:bg-[var(--color-primary)]/5 transition-colors cursor-pointer group/row"
                                    >
                                        <td className="px-5 py-3 whitespace-nowrap text-slate-400 text-sm">{trend.rank}</td>
                                        <td className="px-5 py-3 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                {trend.breakout && (
                                                    <div className="w-2 h-2 rounded-full bg-[var(--color-primary)] shadow-[0_0_8px_rgba(11,191,94,0.8)]"></div>
                                                )}
                                                <span className="text-slate-900 dark:text-white text-sm font-semibold capitalize">{trend.keyword}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${getCategoryClass(trend.category)}`}>
                                                {trend.category}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 whitespace-nowrap">
                                            <span className={`text-sm font-semibold ${getVelocityColor(trend.velocity_label)}`}>
                                                {trend.velocity_label}
                                            </span>
                                        </td>
                                        <td className={`px-5 py-3 whitespace-nowrap ${getScoreHeatBg(trend.opportunity_score)} rounded-sm`}>
                                            <div className="flex items-center gap-2">
                                                <span className="text-slate-900 dark:text-white text-sm font-bold w-8">{trend.opportunity_score}</span>
                                                <div className="w-full h-1.5 bg-slate-200 dark:bg-[var(--color-primary)]/10 rounded-full overflow-hidden max-w-[80px]">
                                                    <div className={`h-full rounded-full ${getScoreBarColor(trend.opportunity_score)}`} style={{ width: `${Math.min(trend.opportunity_score, 100)}%` }}></div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 whitespace-nowrap text-slate-600 dark:text-slate-400 text-sm">{trend.consistency_label}</td>
                                        <td className={`px-5 py-3 whitespace-nowrap text-right text-slate-900 dark:text-white text-sm font-medium ${getScoreHeatBg(trend.reddit_score * 10)} rounded-sm`}>{trend.reddit_score}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
