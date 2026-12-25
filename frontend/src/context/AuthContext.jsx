import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from 'react'

import authService from '../services/authService'
import { disconnectEcho } from '../services/echo'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {

    const [user, setUser] = useState(null)

    const [loading, setLoading] = useState(true)

    const [isAuthenticated, setIsAuthenticated] =
        useState(false)

    const clearAuth = useCallback(() => {
        localStorage.removeItem('access_token')
        disconnectEcho()
        setUser(null)
        setIsAuthenticated(false)
    }, [])

    const login = async (credentials) => {
        const response = await authService.login(credentials)

        localStorage.setItem(
            'access_token',
            response.access_token
        )

        setUser(response.data.user)
        setIsAuthenticated(true)

        return response
    }

    const register = async (payload) => {
        const response = await authService.register(payload)

        localStorage.setItem(
            'access_token',
            response.access_token
        )

        setUser(response.data.user)
        setIsAuthenticated(true)

        return response
    }

    const logout = async () => {
        try {
            if (localStorage.getItem('access_token')) {
                await authService.logout()
            }
        } finally {
            clearAuth()
        }
    }

    useEffect(() => {

        const initializeAuth = async () => {

            const token = localStorage.getItem('access_token')

            if (!token) {
                setLoading(false)
                return
            }

            try {
                const currentUser = await authService.me()

                setUser(currentUser)
                setIsAuthenticated(true)

            } catch {
                clearAuth()

            } finally {
                setLoading(false)
            }
        }

        initializeAuth()

    }, [clearAuth])

    useEffect(() => {
        const handleExpired = () => clearAuth()

        window.addEventListener(
            'auth:expired',
            handleExpired
        )

        return () => {
            window.removeEventListener(
                'auth:expired',
                handleExpired
            )
        }
    }, [clearAuth])

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated,
                login,
                register,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)

    if (!context) {
        throw new Error(
            'useAuth must be used inside AuthProvider'
        )
    }

    return context
}
