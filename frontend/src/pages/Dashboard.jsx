import { useAuth } from '../context/AuthContext'

export default function Dashboard() {

    const { user, logout } = useAuth()

    const handleLogout = async () => {
        await logout()
    }

    return (
        <div className="min-h-screen bg-gray-100">

            <header className="border-b bg-white">

                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

                    <h1 className="text-xl font-bold text-gray-900">
                        Realtime Event Listener
                    </h1>

                    <button
                        onClick={handleLogout}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                    >
                        Logout
                    </button>

                </div>

            </header>

            <main className="mx-auto max-w-7xl px-6 py-10">

                <div className="rounded-xl bg-white p-8 shadow-sm">

                    <h2 className="text-2xl font-bold text-gray-900">
                        Welcome, {user?.name}
                    </h2>

                    <p className="mt-2 text-gray-500">
                        Your authentication is working successfully.
                    </p>

                    <div className="mt-8 grid gap-5 md:grid-cols-2">

                        <div className="rounded-lg bg-blue-50 p-5">
                            <p className="text-sm text-blue-600">
                                User ID
                            </p>

                            <p className="mt-2 text-2xl font-bold">
                                {user?.id}
                            </p>
                        </div>

                        <div className="rounded-lg bg-green-50 p-5">
                            <p className="text-sm text-green-600">
                                Account status
                            </p>

                            <p className="mt-2 text-2xl font-bold">
                                {user?.is_active ? 'Active' : 'Inactive'}
                            </p>
                        </div>

                    </div>

                    <div className="mt-6 rounded-lg border p-5">

                        <h3 className="font-semibold">
                            Account information
                        </h3>

                        <p className="mt-3 text-gray-600">
                            Name: {user?.name}
                        </p>

                        <p className="mt-2 text-gray-600">
                            Email: {user?.email}
                        </p>

                    </div>

                </div>

            </main>

        </div>
    )
}
