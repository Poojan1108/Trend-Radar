"use client";

import { useState, useEffect, useRef } from "react";
import { api, ScanStatus } from "../lib/api";

const STEP_LABELS = [
    { icon: "trending_up", title: "Google Search Trends", sub: "Querying API for top keywords..." },
    { icon: "forum", title: "Reddit Community Insights", sub: "Scraping relevant subreddits..." },
    { icon: "psychology", title: "AI Opportunity Scoring", sub: "Computing weighted scores..." },
];

const FUN_FACTS = [
    { label: "Trending Ingredient", text: 'Searches for "magnesium glycinate for sleep" increased by 80% last week.' },
    { label: "Market Insight", text: "Vegan collagen alternatives are showing a 200% growth in search volume YoY." },
    { label: "Daily Habit Shift", text: 'Interest in "electrolytes for daily use" (not just post-workout) is up 150% this month.' },
];

type ModalPhase = "confirm" | "scanning" | "complete" | "error";
type ScanMode = "quick" | "full";

export default function RunScanModal({ isOpen, onClose, onScanComplete }: { isOpen: boolean; onClose: () => void; onScanComplete?: () => void }) {
    const [status, setStatus] = useState<ScanStatus | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [phase, setPhase] = useState<ModalPhase>("confirm");
    const [scanMode, setScanMode] = useState<ScanMode>("quick");
    const pollRef = useRef<NodeJS.Timeout | null>(null);

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setPhase("confirm");
            setStatus(null);
            setError(null);
        }
        return () => {
            if (pollRef.current) clearInterval(pollRef.current);
        };
    }, [isOpen]);

    async function startScan() {
        try {
            setPhase("scanning");
            setError(null);
            const res = await api.startScan(scanMode);
            if (res.status === "already_running") {
                // Another scan is running, just start polling to follow it
                startPolling();
                return;
            }
            startPolling();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to start scan. Is the backend running?");
            setPhase("error");
        }
    }

    function startPolling() {
        pollRef.current = setInterval(async () => {
            try {
                const s = await api.getScanStatus();
                setStatus(s);
                if (!s.running && s.progress >= 100) {
                    if (pollRef.current) clearInterval(pollRef.current);
                    setPhase(s.error ? "error" : "complete");
                }
            } catch {
                // Backend might be busy, keep polling
            }
        }, 2000);
    }

    function handleClose() {
        if (pollRef.current) clearInterval(pollRef.current);
        const wasComplete = phase === "complete";
        setPhase("confirm");
        setStatus(null);
        setError(null);
        onClose();
        if (wasComplete && onScanComplete) {
            onScanComplete();
        }
    }

    if (!isOpen) return null;

    const progress = status?.progress ?? 0;
    const currentStep = status?.step ?? 0;
    const isComplete = phase === "complete";
    const isError = phase === "error";

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
            <div className="w-full max-w-5xl bg-[#0a1510] border border-[var(--color-primary)]/20 rounded-2xl p-8 shadow-2xl relative flex flex-col items-center justify-center gap-8 overflow-y-auto max-h-[90vh]">

                {/* === CONFIRMATION PHASE === */}
                {phase === "confirm" && (
                    <>
                        <div className="w-full text-center space-y-4 mb-2">
                            <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--color-primary)]/10 flex items-center justify-center border border-[var(--color-primary)]/20">
                                <span className="material-symbols-outlined text-[var(--color-primary)] text-[32px]">radar</span>
                            </div>
                            <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
                                Run Scan
                            </h1>
                            <p className="text-slate-400 max-w-lg mx-auto">
                                Choose a scan mode below. Quick Scan is perfect for demos.
                            </p>
                        </div>

                        {/* Scan Mode Toggle */}
                        <div className="w-full max-w-md flex gap-3">
                            <button
                                onClick={() => setScanMode("quick")}
                                className={`flex-1 p-4 rounded-xl border text-left transition-all ${
                                    scanMode === "quick"
                                        ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-[0_0_15px_rgba(11,191,94,0.15)]"
                                        : "border-white/10 bg-white/5 hover:bg-white/10"
                                }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="material-symbols-outlined text-[var(--color-primary)] text-[20px]">bolt</span>
                                    <span className="text-sm font-bold text-white">Quick Scan</span>
                                </div>
                                <p className="text-xs text-slate-400">~15 keywords, finishes in 1-2 min. Great for demos.</p>
                            </button>
                            <button
                                onClick={() => setScanMode("full")}
                                className={`flex-1 p-4 rounded-xl border text-left transition-all ${
                                    scanMode === "full"
                                        ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-[0_0_15px_rgba(11,191,94,0.15)]"
                                        : "border-white/10 bg-white/5 hover:bg-white/10"
                                }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="material-symbols-outlined text-[var(--color-primary)] text-[20px]">full_coverage</span>
                                    <span className="text-sm font-bold text-white">Full Scan</span>
                                </div>
                                <p className="text-xs text-slate-400">All 160 keywords, takes 6-8 min. Complete analysis.</p>
                            </button>
                        </div>

                        {/* Pipeline preview */}
                        <div className="w-full max-w-md space-y-3">
                            {STEP_LABELS.map((step, i) => (
                                <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                                    <div className="w-10 h-10 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] shrink-0">
                                        <span className="material-symbols-outlined">{step.icon}</span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-white">{step.title}</p>
                                        <p className="text-xs text-slate-400">{step.sub}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-4 mt-2">
                            <button
                                onClick={handleClose}
                                className="px-6 py-2.5 text-sm text-slate-400 hover:text-white border border-white/10 rounded-xl hover:bg-white/5 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={startScan}
                                className="px-6 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary)]/90 text-background-dark rounded-xl text-sm font-bold transition-colors flex items-center gap-2"
                            >
                                <span className="material-symbols-outlined text-[18px]">{scanMode === "quick" ? "bolt" : "play_arrow"}</span>
                                {scanMode === "quick" ? "Start Quick Scan" : "Start Full Scan"}
                            </button>
                        </div>
                    </>
                )}

                {/* === SCANNING PHASE === */}
                {phase === "scanning" && (
                    <>
                        <div className="w-full text-center space-y-4 mb-4">
                            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-primary)] to-emerald-400">
                                Scanning the Horizon...
                            </h1>
                            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
                                Our Python bots are currently scraping and analyzing data across the web.
                            </p>
                        </div>

                        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                            {/* Progress */}
                            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-8 space-y-8 relative overflow-hidden">
                                <div className="absolute -top-24 -right-24 w-48 h-48 bg-[var(--color-primary)]/20 rounded-full blur-[60px] pointer-events-none"></div>

                                <div>
                                    <div className="flex justify-between items-end mb-4">
                                        <h3 className="text-xl font-bold">Analysis Progress</h3>
                                        <span className="text-[var(--color-primary)] font-bold text-2xl">{progress}%</span>
                                    </div>
                                    <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-emerald-500 to-[var(--color-primary)] rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(11,191,94,0.5)]"
                                            style={{ width: `${progress}%` }}></div>
                                    </div>
                                    <p className="text-sm text-slate-400 mt-3 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                                        {status?.message || "Initializing..."}
                                    </p>
                                </div>

                                <div className="space-y-6">
                                    {STEP_LABELS.map((step, i) => {
                                        const stepNum = i + 1;
                                        const isDone = currentStep > stepNum;
                                        const isActive = currentStep === stepNum;
                                        const isPending = currentStep < stepNum;

                                        return (
                                            <div key={i} className={`flex items-center gap-4 ${isPending ? "opacity-50" : ""}`}>
                                                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border ${isDone ? "bg-[var(--color-primary)]/20 text-[var(--color-primary)] border-[var(--color-primary)]/50 shadow-[0_0_15px_rgba(11,191,94,0.2)]" :
                                                        isActive ? "bg-slate-800 text-emerald-400 border-emerald-500/50 shadow-[0_0_15px_rgba(52,211,153,0.3)]" :
                                                            "bg-slate-800 text-slate-500 border-slate-700"
                                                    }`}>
                                                    <span className={`material-symbols-outlined ${isActive ? "animate-pulse" : ""}`}>
                                                        {isDone ? "check_circle" : step.icon}
                                                    </span>
                                                </div>
                                                <div className="flex-1">
                                                    <h4 className={`font-bold text-lg ${isDone ? "text-slate-200" : isActive ? "text-white" : "text-slate-300"}`}>
                                                        {step.title}
                                                    </h4>
                                                    <p className={`text-sm ${isActive ? "text-[var(--color-primary)] animate-pulse" : "text-slate-400"}`}>
                                                        {isDone ? "Complete" : isActive ? (status?.message || step.sub) : step.sub}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Fun Facts */}
                            <div className="flex flex-col gap-6 h-full">
                                <h3 className="text-lg font-medium text-slate-300 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[var(--color-primary)]">lightbulb</span>
                                    While you wait...
                                </h3>
                                <div className="grid grid-rows-3 gap-4 flex-1">
                                    {FUN_FACTS.map((fact, i) => (
                                        <div key={i} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-lg p-5 flex gap-4 items-center hover:bg-white/10 transition-colors cursor-default">
                                            <div>
                                                <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] mb-1 block">{fact.label}</span>
                                                <p className="text-sm text-slate-200">{fact.text}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-2">
                            <button onClick={handleClose} className="text-sm text-slate-500 hover:text-slate-300 flex items-center gap-2 transition-colors">
                                <span className="material-symbols-outlined text-[18px]">close</span> Cancel Scan
                            </button>
                        </div>
                    </>
                )}

                {/* === COMPLETE PHASE === */}
                {isComplete && (
                    <>
                        <div className="w-full text-center space-y-4">
                            <div className="w-20 h-20 mx-auto rounded-full bg-[var(--color-primary)]/20 flex items-center justify-center border border-[var(--color-primary)]/30 shadow-[0_0_30px_rgba(11,191,94,0.2)]">
                                <span className="material-symbols-outlined text-[var(--color-primary)] text-[40px]">check_circle</span>
                            </div>
                            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-primary)] to-emerald-400">
                                Scan Complete!
                            </h1>
                            <p className="text-lg text-slate-400">
                                All data has been refreshed. Your trend radar is up to date.
                            </p>
                        </div>
                        <button onClick={handleClose} className="px-6 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary)]/90 text-background-dark rounded-xl text-sm font-bold transition-colors flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px]">check</span> View Updated Data
                        </button>
                    </>
                )}

                {/* === ERROR PHASE === */}
                {isError && (
                    <>
                        <div className="w-full text-center space-y-4">
                            <div className="w-20 h-20 mx-auto rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/30">
                                <span className="material-symbols-outlined text-red-400 text-[40px]">error</span>
                            </div>
                            <h1 className="text-3xl font-black text-red-400">
                                Scan Failed
                            </h1>
                            <p className="text-slate-400 max-w-md mx-auto">
                                {error || status?.message || "An unexpected error occurred during the scan."}
                            </p>
                            {!error && (
                                <p className="text-sm text-slate-500">
                                    Make sure the backend is running: <code className="bg-red-500/20 px-2 py-0.5 rounded text-red-300">cd bodywise-radar-backend && uvicorn main:app --reload</code>
                                </p>
                            )}
                        </div>
                        <div className="flex gap-4">
                            <button onClick={handleClose} className="px-6 py-2.5 text-sm text-slate-400 hover:text-white border border-white/10 rounded-xl hover:bg-white/5 transition-colors">
                                Close
                            </button>
                            <button onClick={startScan} className="px-6 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary)]/90 text-background-dark rounded-xl text-sm font-bold transition-colors flex items-center gap-2">
                                <span className="material-symbols-outlined text-[18px]">refresh</span> Retry Scan
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
