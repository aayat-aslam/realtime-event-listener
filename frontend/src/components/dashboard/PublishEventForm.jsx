import { useState } from 'react'
import { Braces, LoaderCircle, Send, Zap } from 'lucide-react'
import { EVENT_TYPES, PRESETS } from './eventTypes'

const parsePayload = (text) => {
    if (!text.trim()) {
        return { value: null, error: '' }
    }

    try {
        const value = JSON.parse(text)

        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
            return { value: null, error: 'Payload must be a JSON object, e.g. {"amount": 10}' }
        }

        return { value, error: '' }
    } catch {
        return { value: null, error: 'Invalid JSON.' }
    }
}

export default function PublishEventForm({ onPublish, onBurst }) {
    const [name, setName] = useState('')
    const [type, setType] = useState('info')
    const [payloadText, setPayloadText] = useState('')
    const [showPayload, setShowPayload] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [sendingPreset, setSendingPreset] = useState(null)
    const [bursting, setBursting] = useState(false)
    const [error, setError] = useState('')

    const payload = parsePayload(payloadText)
    const canSubmit = name.trim().length >= 2 && !payload.error && !submitting

    const publish = async (event) => {
        setError('')

        try {
            await onPublish(event)
            return true
        } catch (err) {
            setError(err.response?.data?.message || 'Could not publish the event.')
            return false
        }
    }

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (!canSubmit) return

        setSubmitting(true)

        const ok = await publish({
            name: name.trim(),
            type,
            payload: payload.value,
        })

        setSubmitting(false)

        if (ok) {
            setName('')
            setPayloadText('')
        }
    }

    // Cmd/Ctrl + Enter publishes from any field.
    const handleKeyDown = (event) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            handleSubmit(event)
        }
    }

    const handlePreset = async (preset) => {
        setSendingPreset(preset.name)
        await publish(preset)
        setSendingPreset(null)
    }

    const handleBurst = async () => {
        setBursting(true)
        setError('')

        try {
            await onBurst()
        } catch (err) {
            setError(err.response?.data?.message || 'Burst stopped early.')
        } finally {
            setBursting(false)
        }
    }

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-gray-900">Publish an event</h2>
            <p className="mt-1 text-sm text-gray-500">
                It is broadcast instantly, then processed by the queue worker.
            </p>

            {error && (
                <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="mt-5 space-y-4">
                <div>
                    <label htmlFor="event-name" className="mb-1.5 block text-sm font-medium text-gray-700">
                        Event name
                    </label>
                    <input
                        id="event-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={120}
                        placeholder="e.g. Order shipped"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                </div>

                <fieldset>
                    <legend className="mb-1.5 block text-sm font-medium text-gray-700">Type</legend>
                    <div className="grid grid-cols-2 gap-2">
                        {Object.entries(EVENT_TYPES).map(([key, option]) => {
                            const Icon = option.icon
                            const selected = type === key

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setType(key)}
                                    aria-pressed={selected}
                                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                                        selected
                                            ? `${option.pill} ring-2 ring-offset-1 ring-current/30`
                                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                                    }`}
                                >
                                    <Icon className="h-4 w-4" />
                                    {option.label}
                                </button>
                            )
                        })}
                    </div>
                </fieldset>

                <div>
                    <button
                        type="button"
                        onClick={() => setShowPayload((value) => !value)}
                        className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                        <Braces className="h-4 w-4" />
                        {showPayload ? 'Hide payload' : 'Add JSON payload'}
                    </button>

                    {showPayload && (
                        <div className="mt-2">
                            <textarea
                                value={payloadText}
                                onChange={(e) => setPayloadText(e.target.value)}
                                rows={4}
                                spellCheck={false}
                                placeholder={'{\n  "orderId": 1042\n}'}
                                aria-invalid={Boolean(payload.error)}
                                className={`w-full rounded-lg border px-3 py-2 font-mono text-xs outline-none focus:ring-2 ${
                                    payload.error
                                        ? 'border-red-300 focus:ring-red-100'
                                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-100'
                                }`}
                            />
                            {payload.error && (
                                <p className="mt-1 text-xs text-red-600">{payload.error}</p>
                            )}
                        </div>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={!canSubmit}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting
                        ? <LoaderCircle className="h-4 w-4 animate-spin" />
                        : <Send className="h-4 w-4" />}
                    {submitting ? 'Publishing…' : 'Publish'}
                    <kbd className="ml-1 hidden rounded bg-blue-500/60 px-1.5 text-[10px] font-medium sm:inline">⌘↵</kbd>
                </button>
            </form>

            <div className="mt-6 border-t border-gray-100 pt-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-gray-700">Quick events</h3>
                    <button
                        type="button"
                        onClick={handleBurst}
                        disabled={bursting}
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-purple-700 hover:bg-purple-50 disabled:opacity-50"
                    >
                        {bursting
                            ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                            : <Zap className="h-3.5 w-3.5" />}
                        {bursting ? 'Sending…' : 'Send burst of 5'}
                    </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                    {PRESETS.map((preset) => {
                        const option = EVENT_TYPES[preset.type]
                        const sending = sendingPreset === preset.name

                        return (
                            <button
                                key={preset.name}
                                type="button"
                                onClick={() => handlePreset(preset)}
                                disabled={sending}
                                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-60 ${option.pill}`}
                            >
                                {sending && <LoaderCircle className="h-3 w-3 animate-spin" />}
                                {preset.name}
                            </button>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
