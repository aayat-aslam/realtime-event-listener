
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'

import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'

function App() {

  return (
      <BrowserRouter>

        <AuthProvider>

          <Routes>

            <Route element={<GuestRoute />}>

              <Route
                  path="/login"
                  element={<Login />}
              />

              <Route
                  path="/register"
                  element={<Register />}
              />

            </Route>

            <Route element={<ProtectedRoute />}>

              <Route
                  path="/dashboard"
                  element={<Dashboard />}
              />

            </Route>

            <Route
                path="/"
                element={<Navigate to="/dashboard" replace />}
            />

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />

          </Routes>

        </AuthProvider>

      </BrowserRouter>
  )
}

export default App
