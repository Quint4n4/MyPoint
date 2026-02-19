import { Link } from 'react-router-dom'

export function AccountBlockedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow text-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Cuenta bloqueada</h1>
        <p className="text-gray-600 mb-6">
          Tu cuenta ha sido bloqueada temporalmente por varios intentos fallidos de inicio de
          sesión. Intenta de nuevo en unos minutos o restablece tu contraseña.
        </p>
        <Link
          to="/forgot-password"
          className="inline-block text-blue-600 hover:underline font-medium mb-4"
        >
          ¿Olvidaste tu contraseña?
        </Link>
        <br />
        <Link to="/login" className="text-gray-600 hover:underline text-sm">
          Volver al inicio de sesión
        </Link>
      </div>
    </div>
  )
}
