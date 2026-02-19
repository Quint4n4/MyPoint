import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, parseJson } from '../../lib/api/client'
import type { UserListItem } from '../../types/users'
import type { RoleListItem } from '../../types/roles'
import type { Branch } from '../../types/branches'
import { UserForm, type UserFormData } from '../../components/settings/UserForm'

interface Paginated<T> {
  results?: T[]
}

export function UsersPage() {
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [formError, setFormError] = useState('')

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await apiGet('/users/')
      const data = await parseJson<UserListItem[] | Paginated<UserListItem>>(res)
      if (Array.isArray(data)) return data
      return data.results ?? []
    },
  })

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const res = await apiGet('/roles/')
      const data = await parseJson<RoleListItem[]>(res)
      return data
    },
  })

  const branchesQuery = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const res = await apiGet('/branches/')
      const data = await parseJson<Branch[] | Paginated<Branch>>(res)
      if (Array.isArray(data)) return data
      return data.results ?? []
    },
  })

  const createMutation = useMutation({
    mutationFn: async (payload: UserFormData) => {
      const res = await apiPost('/users/', payload)
      return parseJson<{ message: string; user: UserListItem; temporary_password: string }>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setShowCreate(false)
      setFormError('')
    },
    onError: (err: unknown) => {
      setFormError(
        err instanceof Error ? err.message : 'Error al crear usuario. Revisa los datos enviados.',
      )
    },
  })

  const users = usersQuery.data ?? []
  const roles = rolesQuery.data ?? []
  const branches = branchesQuery.data ?? []

  const handleCreate = async (data: UserFormData) => {
    await createMutation.mutateAsync(data)
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Usuarios</h1>
          <p className="text-gray-600 text-sm">
            Gestiona los usuarios de tu organización y sus roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowCreate(true)
            setFormError('')
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700"
        >
          Nuevo usuario
        </button>
      </div>

      {(usersQuery.isLoading || rolesQuery.isLoading || branchesQuery.isLoading) && (
        <p className="text-gray-600">Cargando usuarios...</p>
      )}
      {(usersQuery.error || rolesQuery.error || branchesQuery.error) && (
        <p className="text-red-600 text-sm">
          Error al cargar datos. Verifica tu conexión y permisos.
        </p>
      )}

      {!usersQuery.isLoading && !usersQuery.error && (
        <div className="overflow-x-auto bg-white border border-gray-200 rounded-lg">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Usuario</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Email</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Roles</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Estado</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Creado</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-4 text-center text-gray-500">
                    Aún no hay usuarios registrados.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="border-t border-gray-100">
                    <td className="px-4 py-2">
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900">
                          {[user.first_name, user.last_name].filter(Boolean).join(' ') ||
                            user.email}
                        </span>
                        {user.phone && (
                          <span className="text-xs text-gray-500">{user.phone}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-gray-700">{user.email}</td>
                    <td className="px-4 py-2 text-gray-700">
                      {user.roles.length === 0
                        ? 'Sin roles'
                        : user.roles.map((r) => r.display_name).join(', ')}
                    </td>
                    <td className="px-4 py-2">
                      {user.is_active ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                          Inactivo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {new Date(user.created_at).toLocaleDateString('es-MX')}
                    </td>
                    <td className="px-4 py-2">
                      <Link
                        to={`/settings/users/${user.id}`}
                        className="text-sm text-blue-600 hover:underline mr-3"
                      >
                        Ver detalle
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Nuevo usuario</h2>
            <UserForm
              roles={roles}
              branches={branches}
              onSubmit={handleCreate}
              onCancel={() => {
                setShowCreate(false)
                setFormError('')
              }}
              loading={createMutation.isPending}
              errorMessage={formError}
            />
          </div>
        </div>
      )}
    </div>
  )
}

