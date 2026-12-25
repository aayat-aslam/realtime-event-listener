import { useEffect, useState } from 'react'

/**
 * Current time that re-renders every intervalMs, for "2m ago" labels.
 */
export default function useNow(intervalMs = 15000) {
    const [now, setNow] = useState(() => Date.now())

    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), intervalMs)

        return () => clearInterval(id)
    }, [intervalMs])

    return now
}
