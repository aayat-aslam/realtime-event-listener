import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import api from './api'

window.Pusher = Pusher

let echo = null

/**
 * Lazily create one Echo connection to Reverb. Private channel auth goes
 * through the shared axios client, so the JWT is attached and refreshed.
 */
export function getEcho() {
    if (echo) {
        return echo
    }

    echo = new Echo({
        broadcaster: 'reverb',
        key: import.meta.env.VITE_REVERB_APP_KEY,
        wsHost: import.meta.env.VITE_REVERB_HOST,
        wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 80),
        wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
        forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'https') === 'https',
        enabledTransports: ['ws', 'wss'],
        authorizer: (channel) => ({
            authorize: (socketId, callback) => {
                api.post('/broadcasting/auth', {
                    socket_id: socketId,
                    channel_name: channel.name,
                })
                    .then((response) => callback(null, response.data))
                    .catch((error) => callback(error, null))
            },
        }),
    })

    return echo
}

/**
 * Close the socket, e.g. on logout, so the next user gets a fresh connection.
 */
export function disconnectEcho() {
    if (echo) {
        echo.disconnect()
        echo = null
    }
}
