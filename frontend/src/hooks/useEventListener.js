import { useEffect, useRef, useState } from 'react'
import { getEcho } from '../services/echo'

/**
 * Subscribe to a private Echo channel.
 *
 * handlers maps broadcast names (from broadcastAs) to callbacks, e.g.
 * { 'event.published': fn }. The latest callbacks are always used, so
 * they may read fresh state without resubscribing.
 *
 * Returns the socket state: connecting, connected, unavailable,
 * disconnected, failed, or unauthorized when channel auth is refused.
 */
export default function useEventListener(channelName, handlers) {
    // Start from the shared socket's real state; it may already be connected.
    const [status, setStatus] = useState(() => {
        const state = getEcho().connector.pusher.connection.state

        return state === 'initialized' ? 'connecting' : state
    })
    const handlersRef = useRef(handlers)

    useEffect(() => {
        handlersRef.current = handlers
    })

    useEffect(() => {
        const echo = getEcho()
        const connection = echo.connector.pusher.connection

        const onStateChange = ({ current }) => setStatus(current)

        connection.bind('state_change', onStateChange)

        const channel = echo.private(channelName)

        Object.keys(handlersRef.current).forEach((name) => {
            channel.listen(`.${name}`, (data) => handlersRef.current[name]?.(data))
        })

        channel.error(() => setStatus('unauthorized'))

        return () => {
            connection.unbind('state_change', onStateChange)
            echo.leave(channelName)
        }
    }, [channelName])

    return status
}
