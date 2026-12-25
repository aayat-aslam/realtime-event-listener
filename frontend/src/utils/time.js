export function timeAgo(value, now = Date.now()) {
    const seconds = Math.max(0, Math.round((now - new Date(value).getTime()) / 1000))

    if (seconds < 10) return 'just now'
    if (seconds < 60) return `${seconds}s ago`

    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`

    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`

    return new Date(value).toLocaleDateString()
}

export function formatTime(value) {
    return new Date(value).toLocaleTimeString()
}

export function processingTime(event) {
    if (!event.processed_at) return null

    const ms = new Date(event.processed_at) - new Date(event.created_at)

    return ms < 1000 ? '<1s' : `${Math.round(ms / 1000)}s`
}
