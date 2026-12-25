import { X } from 'lucide-react'
import { EVENT_TYPES } from './eventTypes'

export default function Toasts({ toasts, onDismiss }) {
    return (
        <div
            className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2"
            aria-live="polite"
        >
            {toasts.map((toast) => {
                const type = EVENT_TYPES[toast.type] ?? EVENT_TYPES.info
                const Icon = type.icon

                return (
                    <div
                        key={toast.id}
                        className="pointer-events-auto flex animate-toast-in items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg"
                    >
                        <span className={`rounded-lg p-2 ${type.soft}`}>
                            <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900">{toast.title}</p>
                            <p className="truncate text-sm text-gray-500">{toast.message}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => onDismiss(toast.id)}
                            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                            aria-label="Dismiss notification"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )
            })}
        </div>
    )
}
