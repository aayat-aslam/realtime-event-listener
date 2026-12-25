import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {

    const navigate = useNavigate()

    const { register } = useAuth()

    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    })

    const [error, setError] = useState('')
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)

    const handleChange = (event) => {
        setForm({
            ...form,
            [event.target.name]: event.target.value,
        })
    }

    const handleSubmit = async (event) => {
        event.preventDefault()

        setError('')
        setErrors({})
        setLoading(true)

        try {
            await register(form)

            navigate('/dashboard', {
                replace: true,
            })

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Registration failed.'
            )

            setErrors(
                err.response?.data?.errors || {}
            )
        } finally {
            setLoading(false)
        }
    }

    const fieldError = (field) =>
        errors[field]?.[0]

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-8">

            <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">

                <h1 className="mb-2 text-3xl font-bold">
                    Create account
                </h1>

                <p className="mb-6 text-gray-500">
                    Register to access the event monitoring platform.
                </p>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4"
                >

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Full name
                        </label>

                        <input
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            required
                            className="w-full rounded-lg border p-3"
                        />

                        {fieldError('name') && (
                            <p className="mt-1 text-sm text-red-600">
                                {fieldError('name')}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Email
                        </label>

                        <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            required
                            className="w-full rounded-lg border p-3"
                        />

                        {fieldError('email') && (
                            <p className="mt-1 text-sm text-red-600">
                                {fieldError('email')}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Password
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={form.password}
                            onChange={handleChange}
                            required
                            minLength={8}
                            className="w-full rounded-lg border p-3"
                        />

                        {fieldError('password') && (
                            <p className="mt-1 text-sm text-red-600">
                                {fieldError('password')}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Confirm password
                        </label>

                        <input
                            type="password"
                            name="password_confirmation"
                            value={form.password_confirmation}
                            onChange={handleChange}
                            required
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {loading ? 'Creating account...' : 'Register'}
                    </button>

                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    Already have an account?{' '}
                    <Link
                        to="/login"
                        className="font-semibold text-blue-600"
                    >
                        Login
                    </Link>
                </p>

            </div>
        </div>
    )
}
