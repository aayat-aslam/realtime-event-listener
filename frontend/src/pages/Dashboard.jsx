import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, CalendarDays, CircleCheck, Hourglass, Layers, LogOut } from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import eventService from '../services/eventService'
import useEventListener from '../hooks/useEventListener'
import useNow from '../hooks/useNow'

import ConnectionBadge from '../components/dashboard/ConnectionBadge'
import EventFeed from '../components/dashboard/EventFeed'
import PublishEventForm from '../components/dashboard/PublishEventForm'
import StatCard from '../components/dashboard/StatCard'
import Toasts from '../components/dashboard/Toasts'
import TypeBreakdown from '../components/dashboard/TypeBreakdown'
import { PRESETS } from '../components/dashboard/eventTypes'

const MAX_EVENTS = 200
const OFFLINE_STATES = ['unavailable', 'disconnected', 'failed']

// Merge an event into a newest-first list. A "processed" status is never
// overwritten by a late "pending" copy (e.g. an HTTP response that arrives
// after the processed broadcast).
function upsertEvent(list, incoming) {
    const index = list.findIndex((event) => event.id === incoming.id)

    if (index === -1) {
        return [incoming, ...list].slice(0, MAX_EVENTS)
    }

    const current = list[index]
    const merged = { ...current, ...incoming }

    if (current.status === 'processed' && incoming.status !== 'processed') {
        merged.status = current.status
        merged.processed_at = current.processed_at
    }

    const next = [...list]
    next[index] = merged

    return next
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const initials = (name = '') =>
    name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')

export default function Dashboard() {
    const { user, logout } = useAuth()
    const now = useNow()

    const [events, setEvents] = useState([])
    const [buffered, setBuffered] = useState([])
    const [stats, setStats] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [paused, setPaused] = useState(false)
    const [filter, setFilter] = useState('all')
    const [search, setSearch] = useState('')
    const [toasts, setToasts] = useState([])

    const pausedRef = useRef(paused)
    const statsTimer = useRef(null)
    const toastId = useRef(0)
    const wasOffline = useRef(false)

    useEffect(() => {
        pausedRef.current = paused
    }, [paused])

    // Fetch the latest events and totals. Returns a cancel function so a
    // response that arrives after unmount is ignored.
    const loadAll = useCallback(() => {
        let active = true

        Promise.all([eventService.list({ limit: 50 }), eventService.stats()])
            .then(([list, totals]) => {
                if (!active) return

                setEvents(list)
                setStats(totals)
                setLoadError('')
            })
            .catch(() => {
                if (active) setLoadError('Could not load events. Check that the API is running.')
            })
            .finally(() => {
                if (active) setLoading(false)
            })

        return () => {
            active = false
        }
    }, [])

    useEffect(() => loadAll(), [loadAll])

    useEffect(() => () => clearTimeout(statsTimer.current), [])

    // Several events can land at once; refresh the totals once they settle.
    const refreshStats = useCallback(() => {
        clearTimeout(statsTimer.current)

        statsTimer.current = setTimeout(() => {
            eventService.stats().then(setStats).catch(() => {})
        }, 400)
    }, [])

    const dismissToast = useCallback((id) => {
        setToasts((list) => list.filter((toast) => toast.id !== id))
    }, [])

    const pushToast = useCallback((toast) => {
        const id = ++toastId.current

        setToasts((list) => [...list.slice(-3), { ...toast, id }])
        setTimeout(() => dismissToast(id), 4500)
    }, [dismissToast])

    const status = useEventListener('events', {
        'event.published': (data) => {
            const incoming = { ...data, _live: true }

            if (pausedRef.current) {
                setBuffered((list) => upsertEvent(list, incoming))
            } else {
                setEvents((list) => upsertEvent(list, incoming))
            }

            if (data.user?.id !== user?.id) {
                pushToast({
                    type: data.type,
                    title: data.name,
                    message: `Published by ${data.user?.name ?? 'someone'}`,
                })
            }

            refreshStats()
        },

        'event.processed': (data) => {
            // Update the copy wherever it is; it may still be held while paused.
            setBuffered((list) => (list.some((e) => e.id === data.id) ? upsertEvent(list, data) : list))
            setEvents((list) => (list.some((e) => e.id === data.id) ? upsertEvent(list, data) : list))

            refreshStats()
        },
    })

    // After a dropped connection, reload so events missed while offline appear.
    useEffect(() => {
        if (OFFLINE_STATES.includes(status)) {
            wasOffline.current = true
        } else if (status === 'connected' && wasOffline.current) {
            wasOffline.current = false
            return loadAll()
        }
    }, [status, loadAll])

    const handlePublish = useCallback(async (payload) => {
        const created = await eventService.publish(payload)

        // Your own events always show right away, even while paused.
        setEvents((list) => upsertEvent(list, { ...created, _live: true }))
        refreshStats()

        return created
    }, [refreshStats])

    const handleBurst = useCallback(async () => {
        for (let i = 0; i < 5; i++) {
            const preset = PRESETS[Math.floor(Math.random() * PRESETS.length)]

            await handlePublish(preset)
            await wait(300)
        }
    }, [handlePublish])

    const flushBuffered = useCallback(() => {
        setEvents((list) => buffered.reduceRight((acc, event) => upsertEvent(acc, event), list))
        setBuffered([])
    }, [buffered])

    const togglePause = () => {
        if (paused) {
            flushBuffered()
        }

        setPaused((value) => !value)
    }

    const processedRate = stats?.total
        ? `${Math.round((stats.processed / stats.total) * 100)}% of all events`
        : 'No events yet'

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
                    <div className="flex items-center gap-3">
                        <span className="rounded-lg bg-blue-600 p-2 text-white">
                            <Activity className="h-4 w-4" />
                        </span>
                        <h1 className="hidden font-bold text-gray-900 sm:block">Realtime Event Listener</h1>
                        <ConnectionBadge status={status} />
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                            <p className="text-xs text-gray-500">{user?.email}</p>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                            {initials(user?.name)}
                        </span>
                        <button
                            type="button"
                            onClick={logout}
                            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                            <LogOut className="h-4 w-4" />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            Welcome back, {user?.name?.split(' ')[0]}
                        </h2>
                        <p className="mt-1 text-gray-500">
                            Publish events and watch them move through the queue in real time.
                        </p>
                    </div>
                    <a
                        href="/dashboard"
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                        Open a second tab to see live updates →
                    </a>
                </div>

                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard label="Total events" value={stats?.total} icon={Layers} accent="bg-blue-50 text-blue-600" />
                    <StatCard label="Today" value={stats?.today} icon={CalendarDays} accent="bg-purple-50 text-purple-600" />
                    <StatCard
                        label="Pending"
                        value={stats?.pending}
                        icon={Hourglass}
                        accent="bg-amber-50 text-amber-600"
                        hint="Waiting for the queue worker"
                    />
                    <StatCard
                        label="Processed"
                        value={stats?.processed}
                        icon={CircleCheck}
                        accent="bg-emerald-50 text-emerald-600"
                        hint={processedRate}
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6">
                        <PublishEventForm onPublish={handlePublish} onBurst={handleBurst} />
                        <TypeBreakdown
                            counts={stats?.by_type}
                            total={stats?.total}
                            activeFilter={filter}
                            onSelect={setFilter}
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <EventFeed
                            events={events}
                            loading={loading}
                            error={loadError}
                            filter={filter}
                            onFilterChange={setFilter}
                            search={search}
                            onSearchChange={setSearch}
                            typeCounts={stats?.by_type}
                            total={stats?.total}
                            paused={paused}
                            onTogglePause={togglePause}
                            bufferedCount={buffered.length}
                            onFlush={flushBuffered}
                            currentUserId={user?.id}
                            now={now}
                        />
                    </div>
                </div>
            </main>

            <Toasts toasts={toasts} onDismiss={dismissToast} />
        </div>
    )
}
