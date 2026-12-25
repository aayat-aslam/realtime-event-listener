import { EVENT_TYPES } from './eventTypes'

export default function TypeBreakdown({ counts, total, activeFilter, onSelect }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-gray-900">By type</h2>
            <p className="mt-1 text-sm text-gray-500">Click a type to filter the feed.</p>

            <ul className="mt-5 space-y-4">
                {Object.entries(EVENT_TYPES).map(([key, type]) => {
                    const count = counts?.[key] ?? 0
                    const percent = total ? Math.round((count / total) * 100) : 0
                    const active = activeFilter === key

                    return (
                        <li key={key}>
                            <button
                                type="button"
                                onClick={() => onSelect(active ? 'all' : key)}
                                aria-pressed={active}
                                className={`w-full rounded-lg p-2 text-left transition ${active ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                            >
                                <div className="flex items-center justify-between text-sm">
                                    <span className="font-medium text-gray-700">{type.label}</span>
                                    <span className="tabular-nums text-gray-500">
                                        {count} <span className="text-gray-400">({percent}%)</span>
                                    </span>
                                </div>
                                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${type.bar}`}
                                        style={{ width: `${percent}%` }}
                                    />
                                </div>
                            </button>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
