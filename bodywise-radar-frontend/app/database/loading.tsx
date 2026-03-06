export default function DatabaseLoading() {
    return (
        <div className="animate-pulse mt-6">
            {/* Header skeleton */}
            <div className="mb-6">
                <div className="h-7 bg-white/5 rounded-lg w-40 mb-2"></div>
                <div className="h-4 bg-white/5 rounded w-64"></div>
            </div>

            {/* Filter bar skeleton */}
            <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex gap-3 mb-6">
                <div className="h-9 bg-white/5 rounded-lg w-40"></div>
                <div className="h-9 bg-white/5 rounded-lg w-48"></div>
                <div className="flex-1"></div>
                <div className="h-9 bg-white/5 rounded-lg w-24"></div>
            </div>

            {/* Table skeleton */}
            <div className="bg-white/5 border border-white/5 rounded-xl overflow-hidden">
                <div className="h-10 bg-white/5 mb-1"></div>
                <div className="p-2 space-y-2">
                    {[...Array(10)].map((_, i) => (
                        <div key={i} className="h-11 bg-white/5 rounded-lg"></div>
                    ))}
                </div>
            </div>
        </div>
    );
}
