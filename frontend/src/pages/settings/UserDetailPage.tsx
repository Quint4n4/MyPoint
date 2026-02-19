import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiDelete, apiGet, apiPost, parseJson } from '../../lib/api/client'
import type { Branch } from '../../types/branches'
import type { RoleListItem } from '../../types/roles'
import type { UserListItem } from '../../types/users'

interface UserDetail extends UserListItem {
  avatar_url?: string | null
  language?: string | null
  timezone?: string | null
  preferences?: Record<string, unknown> | null
}

interface UserRoleAssignment {
  id: string
  role: string
  role_name: string
  role_slug: string
  all_branches: boolean
  branch_ids: string[]
  valid_from: string | null
  valid_until: string | null
  is_active: boolean
  assigned_at: string
  notes: string
}

interface AssignRolePayload {
  role_id: string
  all_branches?: boolean
  branch_ids?: string[]
  notes?: string
}

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [roleError, setRoleError] = useState('')
  const [selectedRoleId, setSelectedRoleId] = useState<string>('')
  const [allBranches, setAllBranches] = useState(true)
  const [selectedBranches, setSelectedBranches] = useState<string[]>([])
  const [notes, setNotes] = useState('')

  if (!id) {
    navigate('/settings/users', { replace: true })
    return null
  }

  const userQuery = useQuery({
    queryKey: ['user', id],
    queryFn: async () => {
      const res = await apiGet(`/users/${id}/`)
      return parseJson<UserDetail>(res)
    },
  })

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const res = await apiGet('/roles/')
      return parseJson<RoleListItem[]>(res)
    },
  })

  const branchesQuery = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const res = await apiGet('/branches/')
      const data = await parseJson<Branch[] | { results?: Branch[] }>(res)
      if (Array.isArray(data)) return data
      return data.results ?? []
    },
  })

  const rolesForUserQuery = useQuery({
    queryKey: ['user-roles', id],
    queryFn: async () => {
      const res = await apiGet(`/users/${id}/roles/`)
      return parseJson<UserRoleAssignment[]>(res)
    },
  })

  const assignMutation = useMutation({
    mutationFn: async (payload: AssignRolePayload) => {
      const res = await apiPost(`/users/${id}/roles/assign/`, payload)
      return parseJson<UserRoleAssignment>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-roles', id] })
      setRoleError('')
      setSelectedRoleId('')
      setAllBranches(true)
      setSelectedBranches([])
      setNotes('')
    },
    onError: (err: unknown) => {
      setRoleError(
        err instanceof Error ? err.message : 'Error al asignar rol. Revisa los permisos.'
      )
    },
  })

  const removeMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const res = await apiDelete(`/users/${id}/roles/${roleId}/`)
      return parseJson<{ message: string }>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-roles', id] })
      setRoleError('')
    },
    onError: (err: unknown) => {
      setRoleError(
        err instanceof Error ? err.message : 'Error al quitar rol. Revisa los permisos.'
      )
    },
  })

  const user = userQuery.data
  const roles = rolesQuery.data ?? []
  const branches = branchesQuery.data ?? []
  const userRoles = rolesForUserQuery.data ?? []

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRoleId) {
      setRoleError('Selecciona un rol.')
      return
    }
    await assignMutation.mutateAsync({
      role_id: selectedRoleId,
      all_branches: allBranches,
      branch_ids: allBranches ? [] : selectedBranches,
      notes: notes || undefined,
    })
  }

  const handleBranchSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const options = Array.from(e.target.selectedOptions)
    setSelectedBranches(options.map((o) => o.value))
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <button
        type="button"
        onClick={() => navigate('/settings/users')}
        className="mb-4 text-sm text-gray-600 hover:text-gray-900 hover:underline"
      >
        ← Volver a usuarios
      </button>

      {userQuery.isLoading && <p className="text-gray-600">Cargando usuario...</p>}
      {userQuery.error && (
        <p className="text-red-600 text-sm">
          Error al cargar usuario. Verifica que exista y tengas permisos.
        </p>
      )}

      {user && (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-800">
              {[user.first_name, user.last_name].filter(Boolean).join(' ') || user.email}
            </h1>
            <p className="text-gray-600 text-sm">{user.email}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Perfil básico (read-only por ahora) */}
            <section>
              <h2 className="text-lg font-semibold text-gray-800 mb-3">Perfil</h2>
              <div className="bg-white border border-gray-200 rounded-lg p-4 text-sm">
                <p>
                  <span className="font-medium text-gray-700">Nombre:</span>{' '}
                  {[user.first_name, user.last_name].filter(Boolean).join(' ') || '—'}
                </p>
                <p className="mt-1">
                  <span className="font-medium text-gray-700">Teléfono:</span>{' '}
                  {user.phone || '—'}
                </p>
                <p className="mt-1">
                  <span className="font-medium text-gray-700">Estado:</span>{' '}
                  {user.is_active ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Activo
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                      Inactivo
                    </span>
                  )}
                </p>
                <p className="mt-1">
                  <span className="font-medium text-gray-700">Último acceso:</span>{' '}
                  {user.last_login_at
                    ? new Date(user.last_login_at).toLocaleString('es-MX')
                    : 'Nunca'}
                </p>
              </div>
            </section>

            {/* Roles del usuario */}
            <section>
              <h2 className="text-lg font-semibold text-gray-800 mb-3">Roles asignados</h2>

              {rolesForUserQuery.isLoading && (
                <p className="text-gray-600 text-sm">Cargando roles del usuario...</p>
              )}

              {!rolesForUserQuery.isLoading && userRoles.length === 0 && (
                <p className="text-gray-600 text-sm">Este usuario no tiene roles asignados.</p>
              )}

              {!rolesForUserQuery.isLoading && userRoles.length > 0 && (
                <ul className="space-y-3 mb-4">
                  {userRoles.map((ur) => (
                    <li
                      key={ur.id}
                      className="bg-white border border-gray-200 rounded-lg p-3 flex justify-between items-start gap-3"
                    >
                      <div className="text-sm">
                        <p className="font-medium text-gray-900">
                          {ur.role_name}{' '}
                          <span className="text-xs text-gray-500">({ur.role_slug})</span>
                        </p>
                        <p className="text-gray-600 text-xs mt-0.5">
                          Alcance:{' '}
                          {ur.all_branches
                            ? 'Todas las sucursales'
                            : ur.branch_ids.length === 0
                              ? 'No asignado'
                              : `${ur.branch_ids.length} sucursal(es)`}
                        </p>
                        <p className="text-gray-600 text-xs mt-0.5">
                          Asignado:{' '}
                          {ur.assigned_at
                            ? new Date(ur.assigned_at).toLocaleString('es-MX')
                            : '—'}
                        </p>
                        {ur.valid_until && (
                          <p className="text-gray-600 text-xs mt-0.5">
                            Vigente hasta:{' '}
                            {new Date(ur.valid_until).toLocaleDateString('es-MX')}
                          </p>
                        )}
                        {ur.notes && (
                          <p className="text-gray-600 text-xs mt-0.5">
                            Nota: <span className="italic">{ur.notes}</span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMutation.mutate(ur.role)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Quitar rol
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAssign} className="bg-white border border-gray-200 rounded-lg p-4 mt-2 text-sm space-y-3">
                <h3 className="font-medium text-gray-800 mb-1">Agregar rol</h3>
                {roleError && (
                  <div className="p-2 bg-red-50 text-red-700 rounded text-xs" role="alert">
                    {roleError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Rol</label>
                  <select
                    value={selectedRoleId}
                    onChange={(e) => setSelectedRoleId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  >
                    <option value="">Selecciona un rol</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.display_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Alcance de sucursales
                  </label>
                  <div className="flex items-center gap-2 mb-1">
                    <input
                      id="all_branches_role"
                      type="checkbox"
                      checked={allBranches}
                      onChange={(e) => setAllBranches(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="all_branches_role" className="text-xs text-gray-700">
                      Todas las sucursales
                    </label>
                  </div>
                  {!allBranches && (
                    <select
                      multiple
                      value={selectedBranches}
                      onChange={handleBranchSelectChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white h-20"
                    >
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name} ({branch.code})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Notas</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Opcional: motivo o contexto del rol"
                  />
                </div>
                <button
                  type="submit"
                  disabled={assignMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {assignMutation.isPending ? 'Asignando...' : 'Asignar rol'}
                </button>
              </form>
            </section>
          </div>

          <div className="mt-8 text-xs text-gray-500">
            <p>
              Para ver el detalle completo de cada rol y sus permisos, visita{' '}
              <Link to="/settings/roles" className="text-blue-600 hover:underline">
                Configuración &gt; Roles
              </Link>
              .
            </p>
          </div>
        </>
      )}
    </div>
  )
}

