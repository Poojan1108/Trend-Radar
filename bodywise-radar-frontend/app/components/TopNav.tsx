"use client";

import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { api, TrendItem } from '../lib/api';

export default function TopNav() {
    const pathname = usePathname();
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<TrendItem[]>([]);
    const [showResults, setShowResults] = useState(false);
    const [allTrends, setAllTrends] = useState<TrendItem[]>([]);
    const searchRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api.getTrends().then(setAllTrends).catch(() => {});
    }, []);

    // Re-fetch search index when a scan completes
    useEffect(() => {
        function onScanComplete() {
            api.getTrends().then(setAllTrends).catch(() => {});
        }
        window.addEventListener("scan-complete", onScanComplete);
        return () => window.removeEventListener("scan-complete", onScanComplete);
    }, []);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
                setShowResults(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            setShowResults(false);
            return;
        }
        const q = searchQuery.toLowerCase();
        const results = allTrends.filter(t =>
            t.keyword.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
        ).slice(0, 8);
        setSearchResults(results);
        setShowResults(results.length > 0);
    }, [searchQuery, allTrends]);

    const getPageTitle = () => {
        if (pathname === "/") return "Dashboard";
        if (pathname === "/database") return "Database";
        if (pathname === "/settings") return "Settings";
        if (pathname.startsWith("/trend/")) return "Trend Detail";
        return "";
    };

    return (
        <header className="sticky top-0 z-50 flex items-center justify-between whitespace-nowrap border-b border-[var(--color-primary)]/20 px-6 lg:px-10 py-4 bg-white/80 dark:bg-[#0a1510]/80 backdrop-blur-xl shadow-sm dark:shadow-none">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{getPageTitle()}</h2>

            <div className="flex items-center gap-4">
                {/* Global Search */}
                <div ref={searchRef} className="relative hidden sm:block">
                    <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
                        <input
                            type="text"
                            placeholder="Search trends..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onFocus={() => searchQuery && searchResults.length > 0 && setShowResults(true)}
                            className="w-64 pl-10 pr-4 py-2 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder:text-slate-400 focus:ring-1 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)]/50 outline-none transition-all"
                        />
                    </div>

                    {showResults && (
                        <div className="absolute top-full mt-2 left-0 right-0 bg-white dark:bg-[#0d1d15] border border-slate-200 dark:border-[var(--color-primary)]/20 rounded-xl shadow-2xl overflow-hidden z-[60]">
                            {searchResults.map((t) => (
                                <button
                                    key={t.slug}
                                    onClick={() => {
                                        router.push(`/trend/${t.slug}`);
                                        setSearchQuery("");
                                        setShowResults(false);
                                    }}
                                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-[var(--color-primary)]/5 text-left transition-colors border-b border-slate-100 dark:border-[var(--color-primary)]/10 last:border-0"
                                >
                                    <span className="material-symbols-outlined text-[16px] text-[var(--color-primary)]">trending_up</span>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-900 dark:text-white capitalize truncate">{t.keyword}</p>
                                        <p className="text-xs text-slate-400">{t.category} • Score: {t.opportunity_score}</p>
                                    </div>
                                    {t.breakout && (
                                        <span className="text-[10px] font-bold text-[#ff4500] bg-[#ff4500]/10 px-1.5 py-0.5 rounded">🔥</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <button className="relative text-slate-600 dark:text-slate-300 hover:text-[var(--color-primary)] transition-colors">
                    <span className="material-symbols-outlined">notifications</span>
                </button>
                <div className="bg-[var(--color-primary)]/20 rounded-full size-10 border border-[var(--color-primary)]/30 flex items-center justify-center text-[var(--color-primary)]">
                    <span className="material-symbols-outlined">person</span>
                </div>
            </div>
        </header>
    );
}
