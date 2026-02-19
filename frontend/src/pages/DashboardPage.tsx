import { useAuthStore } from '../stores/authStore'

export function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-gray-800">
        Bienvenido{user?.first_name ? `, ${user.first_name}` : ''}
      </h1>
      <p className="mt-2 text-gray-600">Dashboard (Fase 1 – placeholder)</p>
    </div>
  )
}
