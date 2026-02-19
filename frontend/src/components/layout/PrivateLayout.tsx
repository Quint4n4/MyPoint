import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { InactivityModal } from '../InactivityModal'
import { apiPost } from '../../lib/api/client'
import { useAuthStore } from '../../stores/authStore'

export function PrivateLayout() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = async () => {
    try {
      await apiPost('/auth/logout/', undefined)
    } finally {
      clearAuth()
      navigate('/login', { replace: true })
    }
  }

  const displayName = user ? [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email : 'Usuario'

  return (
    <div className="min-h-screen bg-gray-50">
      <InactivityModal />
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 items-center">
            <div className="flex items-center gap-6">
              <Link to="/dashboard" className="text-lg font-semibold text-gray-800">
                myPoint
              </Link>
              <nav className="hidden sm:flex gap-4">
                <Link
                  to="/dashboard"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Dashboard
                </Link>
                <Link
                  to="/products"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Productos
                </Link>
                <Link
                  to="/inventory"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Inventario
                </Link>
                <Link
                  to="/settings/branches"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Sucursales
                </Link>
                <Link
                  to="/settings/users"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Usuarios
                </Link>
                <Link
                  to="/settings/roles"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Roles
                </Link>
                <Link
                  to="/settings/general"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Configuración
                </Link>
                <Link
                  to="/settings/change-password"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Cambiar contraseña
                </Link>
                <Link
                  to="/settings/sessions"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Sesiones activas
                </Link>
              </nav>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 px-3 py-2 rounded text-gray-700 hover:bg-gray-100"
                aria-expanded={menuOpen}
                aria-haspopup="true"
              >
                <span className="text-sm font-medium truncate max-w-[120px]">{displayName}</span>
                <svg
                  className="w-4 h-4 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    aria-hidden="true"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-1 w-48 py-1 bg-white rounded-md shadow-lg border border-gray-200 z-20">
                    <Link
                      to="/products"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Productos
                    </Link>
                    <Link
                      to="/inventory"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Inventario
                    </Link>
                    <Link
                      to="/settings/users"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Usuarios
                    </Link>
                    <Link
                      to="/settings/roles"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Roles y permisos
                    </Link>
                    <Link
                      to="/settings/change-password"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Cambiar contraseña
                    </Link>
                    <Link
                      to="/settings/sessions"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Sesiones activas
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        handleLogout()
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  )
}
