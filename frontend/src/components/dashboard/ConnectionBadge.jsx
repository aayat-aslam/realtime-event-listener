const STATES = {
    connected: { label: 'Live', dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50', pulse: true },
    connecting: { label: 'Connecting…', dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50', pulse: true },
    unauthorized: { label: 'Not authorized', dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
    offline: { label: 'Offline', dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
}

export default function ConnectionBadge({ status }) {
    const state = STATES[status] ?? STATES.offline

    return (
        <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${state.bg} ${state.text}`}
            title={`WebSocket: ${status}`}
        >
            <span className="relative flex h-2 w-2">
                {state.pulse && (
                    <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${state.dot}`} />
                )}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${state.dot}`} />
            </span>
            {state.label}
        </span>
    )
}
