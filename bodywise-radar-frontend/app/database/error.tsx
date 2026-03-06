"use client";

export default function DatabaseError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-6 px-4 mt-10">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/30">
                <span className="material-symbols-outlined text-red-400 text-[32px]">cloud_off</span>
            </div>
            <h2 className="text-xl font-bold text-white">Failed to load database</h2>
            <p className="text-slate-400 text-center max-w-md text-sm">
                {error.message || "Could not connect to the backend API. Please check that the server is running."}
            </p>
            <button
                onClick={reset}
                className="px-5 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary)]/90 text-background-dark rounded-xl text-sm font-bold transition-colors flex items-center gap-2"
            >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                Retry
            </button>
        </div>
    );
}
