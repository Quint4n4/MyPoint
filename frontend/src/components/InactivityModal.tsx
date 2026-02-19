import { useInactivityLogout } from '../hooks/useInactivityLogout'

export function InactivityModal() {
  const { showWarning, handleExtend, handleLogout } = useInactivityLogout()

  if (!showWarning) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inactivity-title"
    >
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 id="inactivity-title" className="text-lg font-semibold text-gray-800 mb-2">
          Sesión por expirar
        </h2>
        <p className="text-gray-600 text-sm mb-6">
          Llevas un tiempo sin actividad. ¿Continuar activo?
        </p>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={handleLogout}
            className="py-2 px-4 border border-gray-300 rounded font-medium text-gray-700 hover:bg-gray-50"
          >
            Cerrar sesión
          </button>
          <button
            type="button"
            onClick={handleExtend}
            className="py-2 px-4 bg-blue-600 text-white rounded font-medium hover:bg-blue-700"
          >
            Continuar activo
          </button>
        </div>
      </div>
    </div>
  )
}
