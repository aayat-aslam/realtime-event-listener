
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    },
})

let refreshPromise = null

// Attach JWT to every API request.
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token')

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

// Refresh expired JWT once and retry the request.
api.interceptors.response.use(
    response => response,

    async error => {
        const originalRequest = error.config

        const excludedUrls = [
            '/auth/login',
            '/auth/register',
            '/auth/refresh',
        ]

        const isAuthRequest = excludedUrls.some(url =>
            originalRequest?.url?.includes(url)
        )

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            isAuthRequest
        ) {
            return Promise.reject(error)
        }

        originalRequest._retry = true

        try {
            if (!refreshPromise) {
                const currentToken = localStorage.getItem('access_token')

                refreshPromise = axios.post(
                    `${API_URL}/auth/refresh`,
                    {},
                    {
                        headers: {
                            Authorization: `Bearer ${currentToken}`,
                            Accept: 'application/json',
                        },
                    }
                )
            }

            const response = await refreshPromise

            const newToken = response.data.access_token

            localStorage.setItem('access_token', newToken)

            originalRequest.headers.Authorization =
                `Bearer ${newToken}`

            return api(originalRequest)

        } catch (refreshError) {

            localStorage.removeItem('access_token')

            window.dispatchEvent(
                new Event('auth:expired')
            )

            return Promise.reject(refreshError)

        } finally {
            refreshPromise = null
        }
    }
)

export default api