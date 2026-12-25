import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react'

export const EVENT_TYPES = {
    info: {
        label: 'Info',
        icon: Info,
        soft: 'bg-blue-50 text-blue-600',
        pill: 'border-blue-200 bg-blue-50 text-blue-700',
        bar: 'bg-blue-500',
    },
    success: {
        label: 'Success',
        icon: CircleCheck,
        soft: 'bg-emerald-50 text-emerald-600',
        pill: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        bar: 'bg-emerald-500',
    },
    warning: {
        label: 'Warning',
        icon: TriangleAlert,
        soft: 'bg-amber-50 text-amber-600',
        pill: 'border-amber-200 bg-amber-50 text-amber-700',
        bar: 'bg-amber-500',
    },
    error: {
        label: 'Error',
        icon: CircleX,
        soft: 'bg-red-50 text-red-600',
        pill: 'border-red-200 bg-red-50 text-red-700',
        bar: 'bg-red-500',
    },
}

export const PRESETS = [
    { name: 'User signed up', type: 'success', payload: { plan: 'free' } },
    { name: 'Payment received', type: 'success', payload: { amount: 49.99, currency: 'USD' } },
    { name: 'Deploy started', type: 'info', payload: { version: 'v1.4.2' } },
    { name: 'Disk usage high', type: 'warning', payload: { usage: '91%' } },
    { name: 'Checkout failed', type: 'error', payload: { code: 'CARD_DECLINED' } },
]
