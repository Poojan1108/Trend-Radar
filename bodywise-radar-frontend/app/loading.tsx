export default function DashboardLoading() {
    return (
        <div className="animate-pulse mt-6">
            {/* Header skeleton */}
            <div className="flex justify-between items-end mb-10">
                <div>
                    <div className="h-8 bg-white/5 rounded-lg w-56 mb-2"></div>
                    <div className="h-4 bg-white/5 rounded w-80"></div>
                </div>
                <div className="h-10 bg-white/5 rounded-xl w-36"></div>
            </div>

            {/* Metric cards skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="bg-white/5 border border-white/5 rounded-2xl p-6 h-[140px]">
                        <div className="w-10 h-10 rounded-xl bg-white/5 mb-4"></div>
                        <div className="h-3 bg-white/5 rounded w-28 mb-2"></div>
                        <div className="h-8 bg-white/5 rounded w-16"></div>
                    </div>
                ))}
            </div>

            {/* Table skeleton */}
            <div className="bg-white/5 border border-white/5 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-white/5">
                    <div className="h-6 bg-white/5 rounded w-48"></div>
                </div>
                <div className="p-4 space-y-3">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="h-12 bg-white/5 rounded-lg"></div>
                    ))}
                </div>
            </div>
        </div>
    );
}
