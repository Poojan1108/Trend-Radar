"use client";

import { useState, useEffect } from 'react';
import { api, KeywordItem, Weights } from '../lib/api';

const DEFAULT_WEIGHTS = {
    velocity: 40,
    acceleration: 20,
    consistency: 15,
    reddit: 15,
    baseline: 10,
};

const WEIGHT_META: { key: keyof typeof DEFAULT_WEIGHTS; label: string; icon: string; color: string }[] = [
    { key: "velocity", label: "Velocity (Growth Speed)", icon: "speed", color: "text-emerald-400" },
    { key: "acceleration", label: "Acceleration (Momentum)", icon: "rocket_launch", color: "text-blue-400" },
    { key: "consistency", label: "Consistency (Stability)", icon: "verified", color: "text-purple-400" },
    { key: "reddit", label: "Reddit Signal (Social)", icon: "forum", color: "text-orange-400" },
    { key: "baseline", label: "Baseline (Volume)", icon: "bar_chart", color: "text-cyan-400" },
];

export default function Settings() {
    const [keywords, setKeywords] = useState<KeywordItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [newKeyword, setNewKeyword] = useState("");
    const [newBucket, setNewBucket] = useState("Uncategorized");
    const [searchTerm, setSearchTerm] = useState("");
    const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
    const [weightsSaved, setWeightsSaved] = useState(false);
    const [weightsSaving, setWeightsSaving] = useState(false);

    useEffect(() => {
        fetchKeywords();
        api.getWeights().then((w) => setWeights(w)).catch(() => {});
    }, []);

    async function fetchKeywords() {
        try {
            const data = await api.getKeywords();
            setKeywords(data);
        } catch (err) {
            console.error("Failed to fetch keywords:", err);
        } finally {
            setLoading(false);
        }
    }

    async function handleAddKeyword() {
        if (!newKeyword.trim()) return;
        try {
            await api.addKeyword(newKeyword.trim(), newBucket);
            setNewKeyword("");
            fetchKeywords();
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : "Failed to add keyword");
        }
    }

    async function handleDeleteKeyword(kw: string) {
        try {
            await api.deleteKeyword(kw);
            fetchKeywords();
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : "Failed to delete keyword");
        }
    }

    function handleWeightChange(key: keyof typeof DEFAULT_WEIGHTS, value: number) {
        setWeights(prev => ({ ...prev, [key]: value }));
        setWeightsSaved(false);
    }

    async function handleSaveWeights() {
        if (totalWeight !== 100) return;
        setWeightsSaving(true);
        try {
            await api.saveWeights(weights as Weights);
            setWeightsSaved(true);
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : "Failed to save weights");
        } finally {
            setWeightsSaving(false);
        }
    }

    function resetWeights() {
        setWeights(DEFAULT_WEIGHTS);
        setWeightsSaved(false);
    }

    const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);

    const filteredKeywords = keywords.filter((k) =>
        k.keyword.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const buckets = [...new Set(keywords.map((k) => k.Bucket))].sort();

    return (
        <>
            <div className="flex flex-col gap-3 px-4 mb-8 mt-6">
                <h1 className="text-slate-900 dark:text-slate-100 tracking-light text-[32px] font-bold leading-tight">
                    Settings &amp; Configuration
                </h1>
                <p className="text-slate-600 dark:text-slate-400 text-sm font-normal leading-normal">
                    Manage your API keys, master keyword list ({keywords.length} keywords), and adjust algorithm weights.
                </p>
            </div>

            <div className="flex flex-col gap-4 px-4 pb-10 max-w-[960px]">
                {/* API Configuration */}
                <details className="flex flex-col rounded-xl border border-slate-200 dark:border-[var(--color-primary)]/20 bg-white dark:bg-black/20 backdrop-blur-sm group" open>
                    <summary className="flex cursor-pointer items-center justify-between gap-6 px-6 py-5 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-4">
                            <span className="material-symbols-outlined text-[var(--color-primary)]">api</span>
                            <p className="text-slate-900 dark:text-slate-100 text-lg font-medium leading-normal">API Configuration</p>
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 group-open:rotate-180 transition-transform duration-200">
                            <span className="material-symbols-outlined">expand_more</span>
                        </div>
                    </summary>
                    <div className="px-6 pb-6 pt-2 border-t border-slate-200 dark:border-[var(--color-primary)]/10">
                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">Backend API: <code className="bg-slate-800 px-2 py-0.5 rounded text-[var(--color-primary)]">http://localhost:8000</code></p>
                        <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-black/30 border border-slate-100 dark:border-white/5">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center justify-center rounded-lg bg-slate-200 dark:bg-[var(--color-primary)]/20 shrink-0 size-12 text-slate-700 dark:text-[var(--color-primary)]">
                                    <span className="material-symbols-outlined">key</span>
                                </div>
                                <div className="flex flex-col justify-center">
                                    <p className="text-slate-900 dark:text-slate-100 text-base font-medium">FastAPI Backend</p>
                                    <p className="text-slate-500 dark:text-slate-400 text-sm">uvicorn main:app --reload</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800/50">
                                <div className="size-2 rounded-full bg-emerald-500"></div>
                                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Ready</span>
                            </div>
                        </div>
                    </div>
                </details>

                {/* Keyword Master List */}
                <details className="flex flex-col rounded-xl border border-slate-200 dark:border-[var(--color-primary)]/20 bg-white dark:bg-black/20 backdrop-blur-sm group" open>
                    <summary className="flex cursor-pointer items-center justify-between gap-6 px-6 py-5 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-4">
                            <span className="material-symbols-outlined text-[var(--color-primary)]">list_alt</span>
                            <p className="text-slate-900 dark:text-slate-100 text-lg font-medium">Keyword Master List ({keywords.length})</p>
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 group-open:rotate-180 transition-transform duration-200">
                            <span className="material-symbols-outlined">expand_more</span>
                        </div>
                    </summary>
                    <div className="px-6 pb-6 pt-2 border-t border-slate-200 dark:border-[var(--color-primary)]/10">
                        <div className="flex items-center justify-between gap-4 mb-4">
                            <div className="relative flex-1">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
                                <input
                                    className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg text-sm focus:ring-1 focus:ring-[var(--color-primary)] dark:text-slate-200 outline-none transition-all"
                                    placeholder="Search keywords..."
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Add keyword form */}
                        <div className="flex gap-2 mb-4">
                            <input
                                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg text-sm dark:text-slate-200 outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
                                placeholder="New keyword..."
                                value={newKeyword}
                                onChange={(e) => setNewKeyword(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleAddKeyword()}
                            />
                            <select
                                value={newBucket}
                                onChange={(e) => setNewBucket(e.target.value)}
                                className="px-3 py-2 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg text-sm dark:text-slate-200 outline-none"
                            >
                                {buckets.map((b) => <option key={b} value={b}>{b}</option>)}
                                <option value="Uncategorized">Uncategorized</option>
                            </select>
                            <button
                                onClick={handleAddKeyword}
                                className="px-4 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary)]/90 text-background-dark rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                            >
                                <span className="material-symbols-outlined text-sm">add</span> Add
                            </button>
                        </div>

                        {loading ? (
                            <p className="text-slate-400 text-sm py-4">Loading keywords...</p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {filteredKeywords.map((kw, idx) => (
                                    <span key={`${kw.keyword}-${idx}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm">
                                        {kw.keyword}
                                        <button
                                            onClick={() => handleDeleteKeyword(kw.keyword)}
                                            className="text-slate-400 hover:text-red-500 transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-sm">close</span>
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </details>

                {/* Algorithm Weight Tuner */}
                <details className="flex flex-col rounded-xl border border-slate-200 dark:border-[var(--color-primary)]/20 bg-white dark:bg-black/20 backdrop-blur-sm group" open>
                    <summary className="flex cursor-pointer items-center justify-between gap-6 px-6 py-5 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-4">
                            <span className="material-symbols-outlined text-[var(--color-primary)]">tune</span>
                            <p className="text-slate-900 dark:text-slate-100 text-lg font-medium">Algorithm Weight Tuner</p>
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 group-open:rotate-180 transition-transform duration-200">
                            <span className="material-symbols-outlined">expand_more</span>
                        </div>
                    </summary>
                    <div className="px-6 pb-6 pt-2 border-t border-slate-200 dark:border-[var(--color-primary)]/10">
                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">
                            Adjust how the Opportunity Score is calculated. Weights should sum to 100%.
                            Currently: <span className={`font-bold ${totalWeight === 100 ? "text-[var(--color-primary)]" : "text-red-400"}`}>{totalWeight}%</span>
                        </p>

                        <div className="space-y-5">
                            {WEIGHT_META.map(({ key, label, icon, color }) => (
                                <div key={key} className="flex items-center gap-4">
                                    <div className="flex items-center gap-2 w-52 shrink-0">
                                        <span className={`material-symbols-outlined text-[18px] ${color}`}>{icon}</span>
                                        <span className="text-sm font-medium text-slate-300">{label}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="5"
                                        value={weights[key]}
                                        onChange={(e) => handleWeightChange(key, Number(e.target.value))}
                                        className="flex-1 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[var(--color-primary)]"
                                    />
                                    <span className="text-sm font-bold text-white w-10 text-right">{weights[key]}%</span>
                                </div>
                            ))}
                        </div>

                        {/* Weight visualization */}
                        <div className="mt-6 h-3 rounded-full overflow-hidden flex bg-slate-800">
                            <div className="bg-emerald-500 transition-all" style={{ width: `${weights.velocity}%` }} title="Velocity"></div>
                            <div className="bg-blue-500 transition-all" style={{ width: `${weights.acceleration}%` }} title="Acceleration"></div>
                            <div className="bg-purple-500 transition-all" style={{ width: `${weights.consistency}%` }} title="Consistency"></div>
                            <div className="bg-orange-500 transition-all" style={{ width: `${weights.reddit}%` }} title="Reddit"></div>
                            <div className="bg-cyan-500 transition-all" style={{ width: `${weights.baseline}%` }} title="Baseline"></div>
                        </div>
                        <div className="flex gap-4 mt-2 flex-wrap">
                            {WEIGHT_META.map(({ key, label, color }) => (
                                <span key={key} className={`text-xs ${color} flex items-center gap-1`}>
                                    <span className="w-2 h-2 rounded-full inline-block" style={{
                                        backgroundColor: key === "velocity" ? "#10b981" : key === "acceleration" ? "#3b82f6" : key === "consistency" ? "#a855f7" : key === "reddit" ? "#f97316" : "#06b6d4"
                                    }}></span>
                                    {label.split(" (")[0]}
                                </span>
                            ))}
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleSaveWeights}
                                disabled={totalWeight !== 100 || weightsSaving}
                                className="px-4 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary)]/90 text-background-dark rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                <span className="material-symbols-outlined text-sm">{weightsSaving ? "sync" : "save"}</span>
                                {weightsSaving ? "Saving..." : "Apply Weights"}
                            </button>
                            <button
                                onClick={resetWeights}
                                className="px-4 py-2 text-sm text-slate-400 hover:text-white border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
                            >
                                Reset to Defaults
                            </button>
                            {weightsSaved && (
                                <span className="text-[var(--color-primary)] text-sm self-center flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                                    Saved! Run a scan to recalculate scores.
                                </span>
                            )}
                            {totalWeight !== 100 && (
                                <span className="text-red-400 text-sm self-center flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[16px]">warning</span>
                                    Weights must sum to 100%
                                </span>
                            )}
                        </div>
                    </div>
                </details>
            </div>
        </>
    );
}
