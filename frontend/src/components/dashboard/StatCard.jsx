export default function StatCard({ label, value, icon: Icon, accent, hint }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">{label}</p>
                <span className={`rounded-lg p-2 ${accent}`}>
                    <Icon className="h-4 w-4" />
                </span>
            </div>

            {/* key restarts the bump animation whenever the value changes */}
            <p
                key={value}
                className="mt-3 origin-left animate-bump text-3xl font-bold tabular-nums text-gray-900"
            >
                {value ?? '—'}
            </p>

            {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
        </div>
    )
}
