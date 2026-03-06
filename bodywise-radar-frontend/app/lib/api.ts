import { logger } from './logger';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// === TYPES ===
export interface TrendItem {
    rank: number;
    keyword: string;
    slug: string;
    category: string;
    opportunity_score: number;
    velocity_score: number;
    acceleration_score: number;
    consistency_score: number;
    reddit_score: number;
    baseline_score: number;
    growth_90d: number;
    growth_180d: number;
    breakout: boolean;
    velocity_label: string;
    consistency_label: string;
}

export interface TrendDetail extends TrendItem {
    slope_8w: number;
    volatility: number;
    baseline: number;
    total_mentions: number;
    recent_mentions_30d: number;
}

export interface DashboardStats {
    total_keywords: number;
    active_breakouts: number;
    avg_velocity: number;
    reddit_mentions_30d: number;
}

export interface KeywordItem {
    Bucket: string;
    keyword: string;
    Reason: string;
}

export interface ScanStatus {
    running: boolean;
    progress: number;
    step: number;
    total_steps: number;
    message: string;
    started_at: string | null;
    completed_at: string | null;
    error: boolean;
}

// === FETCH HELPERS ===
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...options?.headers },
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        logger.error(`API ${options?.method || "GET"} ${path} → ${res.status}`, err);
        throw new Error(err.detail || `API error ${res.status}`);
    }
    logger.debug(`API ${options?.method || "GET"} ${path} → ${res.status}`);
    return res.json();
}

// === API FUNCTIONS ===
export const api = {
    // Dashboard stats
    getStats: () => apiFetch<DashboardStats>("/api/stats"),

    // Trends
    getTrends: (limit = 0, minScore = 0) =>
        apiFetch<TrendItem[]>(`/api/trends?limit=${limit}&min_score=${minScore}`),

    getTrendDetail: (slug: string) =>
        apiFetch<TrendDetail>(`/api/trends/${slug}`),

    // Keywords
    getKeywords: () => apiFetch<KeywordItem[]>("/api/keywords"),

    addKeyword: (keyword: string, bucket = "Uncategorized", reason = "") =>
        apiFetch<{ status: string; keyword: string }>("/api/keywords", {
            method: "POST",
            body: JSON.stringify({ keyword, bucket, reason }),
        }),

    deleteKeyword: (keyword: string) =>
        apiFetch<{ status: string; deleted: string }>(`/api/keywords/${keyword.replace(/ /g, "-")}`, {
            method: "DELETE",
        }),

    // Scan
    startScan: () =>
        apiFetch<{ status: string; message: string }>("/api/scan", { method: "POST" }),

    getScanStatus: () => apiFetch<ScanStatus>("/api/scan/status"),
};
