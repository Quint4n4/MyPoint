import { Link, Navigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

export function HomePage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated())

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <h1 className="text-3xl font-bold text-gray-800">myPoint</h1>
      <p className="mt-2 text-gray-600">Sistema de inventario y punto de venta</p>
      <div className="mt-8 flex gap-4">
        <Link
          to="/login"
          className="py-2 px-6 bg-blue-600 text-white rounded font-medium hover:bg-blue-700"
        >
          Iniciar sesión
        </Link>
        <Link
          to="/register"
          className="py-2 px-6 border border-gray-300 rounded font-medium text-gray-700 hover:bg-gray-100"
        >
          Registrarse
        </Link>
      </div>
    </div>
  )
}
