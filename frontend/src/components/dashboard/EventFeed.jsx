import { useState } from 'react'
import {
    ArrowUp,
    ChevronDown,
    CircleCheck,
    Inbox,
    LoaderCircle,
    Pause,
    Play,
    Search,
} from 'lucide-react'
import { EVENT_TYPES } from './eventTypes'
import { formatTime, processingTime, timeAgo } from '../../utils/time'

function StatusBadge({ status }) {
    if (status === 'processed') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <CircleCheck className="h-3.5 w-3.5" />
                Processed
            </span>
        )
    }

    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            Pending
        </span>
    )
}

function Detail({ label, children }) {
    return (
        <div>
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="mt-0.5 font-medium text-gray-800">{children}</dd>
        </div>
    )
}

function EventRow({ event, now, isOwn, expanded, onToggle }) {
    const type = EVENT_TYPES[event.type] ?? EVENT_TYPES.info
    const Icon = type.icon

    return (
        <li className={event._live ? 'animate-arrive' : ''}>
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={expanded}
                className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-gray-50"
            >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${type.soft}`}>
                    <Icon className="h-4 w-4" />
                </span>

                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{event.name}</p>
                    <p className="text-xs text-gray-500">
                        {isOwn ? 'You' : (event.user?.name ?? 'Unknown')}
                        {' · '}
                        {timeAgo(event.created_at, now)}
                    </p>
                </div>

                <StatusBadge status={event.status} />

                <ChevronDown
                    className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                />
            </button>

            {expanded && (
                <div className="space-y-3 border-t border-gray-100 bg-gray-50 px-5 py-4 text-sm">
                    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Detail label="Event ID">#{event.id}</Detail>
                        <Detail label="Type">{type.label}</Detail>
                        <Detail label="Published at">{formatTime(event.created_at)}</Detail>
                        <Detail label="Processed in">{processingTime(event) ?? 'Waiting for worker…'}</Detail>
                    </dl>

                    <pre className="max-h-48 overflow-auto rounded-lg bg-gray-900 p-3 font-mono text-xs text-gray-100">
                        {event.payload ? JSON.stringify(event.payload, null, 2) : 'No payload'}
                    </pre>
                </div>
            )}
        </li>
    )
}

export default function EventFeed({
    events,
    loading,
    error,
    filter,
    onFilterChange,
    search,
    onSearchChange,
    typeCounts,
    total,
    paused,
    onTogglePause,
    bufferedCount,
    onFlush,
    currentUserId,
    now,
}) {
    const [expandedId, setExpandedId] = useState(null)

    const term = search.trim().toLowerCase()

    const visible = events.filter((event) =>
        (filter === 'all' || event.type === filter) &&
        (!term ||
            event.name.toLowerCase().includes(term) ||
            event.user?.name?.toLowerCase().includes(term))
    )

    const tabs = [
        { key: 'all', label: 'All', count: total },
        ...Object.entries(EVENT_TYPES).map(([key, type]) => ({
            key,
            label: type.label,
            count: typeCounts?.[key],
        })),
    ]

    return (
        <section className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="space-y-4 border-b border-gray-100 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="font-semibold text-gray-900">Live event feed</h2>
                        <p className="text-sm text-gray-500">
                            {paused ? 'Paused: new events are held until you resume.' : 'New events appear at the top as they happen.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onTogglePause}
                        className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                            paused
                                ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                    >
                        {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                        {paused ? 'Resume' : 'Pause'}
                    </button>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter by type">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={filter === tab.key}
                                onClick={() => onFilterChange(tab.key)}
                                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                    filter === tab.key
                                        ? 'bg-gray-900 text-white'
                                        : 'text-gray-600 hover:bg-gray-100'
                                }`}
                            >
                                {tab.label}
                                {tab.count != null && (
                                    <span className={`ml-1 tabular-nums ${filter === tab.key ? 'text-gray-300' : 'text-gray-400'}`}>
                                        {tab.count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    <label className="relative sm:ml-auto sm:w-56">
                        <span className="sr-only">Search events</span>
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search name or user"
                            className="w-full rounded-lg border border-gray-200 py-1.5 pl-8 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </label>
                </div>
            </div>

            {bufferedCount > 0 && (
                <button
                    type="button"
                    onClick={onFlush}
                    className="flex animate-toast-in items-center justify-center gap-1.5 bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <ArrowUp className="h-4 w-4" />
                    Show {bufferedCount} new {bufferedCount === 1 ? 'event' : 'events'}
                </button>
            )}

            <div className="max-h-[640px] min-h-[320px] overflow-y-auto">
                {loading && (
                    <div className="flex h-64 items-center justify-center gap-2 text-sm text-gray-500">
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                        Loading events…
                    </div>
                )}

                {!loading && error && (
                    <div className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div>
                )}

                {!loading && !error && visible.length === 0 && (
                    <div className="flex h-64 flex-col items-center justify-center gap-2 px-6 text-center">
                        <Inbox className="h-8 w-8 text-gray-300" />
                        <p className="text-sm font-medium text-gray-700">
                            {events.length === 0 ? 'No events yet' : 'No events match your filters'}
                        </p>
                        <p className="text-sm text-gray-500">
                            {events.length === 0
                                ? 'Publish one, or click a quick event to see it arrive live.'
                                : 'Try another type or clear the search.'}
                        </p>
                    </div>
                )}

                {!loading && !error && visible.length > 0 && (
                    <ul className="divide-y divide-gray-100">
                        {visible.map((event) => (
                            <EventRow
                                key={event.id}
                                event={event}
                                now={now}
                                isOwn={event.user?.id === currentUserId}
                                expanded={expandedId === event.id}
                                onToggle={() => setExpandedId((id) => (id === event.id ? null : event.id))}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </section>
    )
}
