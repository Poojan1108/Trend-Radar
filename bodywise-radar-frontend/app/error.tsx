"use client";

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 px-4">
            <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/30">
                <span className="material-symbols-outlined text-red-400 text-[40px]">error</span>
            </div>
            <h2 className="text-2xl font-bold text-white">Something went wrong</h2>
            <p className="text-slate-400 text-center max-w-md">
                {error.message || "An unexpected error occurred. Please try again."}
            </p>
            <button
                onClick={reset}
                className="px-6 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary)]/90 text-background-dark rounded-xl text-sm font-bold transition-colors flex items-center gap-2"
            >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                Try Again
            </button>
        </div>
    );
}
