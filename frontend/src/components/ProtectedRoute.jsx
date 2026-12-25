import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute() {

    const { isAuthenticated, loading } = useAuth()

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-600">
                    Checking authentication...
                </p>
            </div>
        )
    }

    return isAuthenticated
        ? <Outlet />
        : <Navigate to="/login" replace />
}
