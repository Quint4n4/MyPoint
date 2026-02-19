import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet, parseJson } from '../../lib/api/client'
import type { Permission, RoleDetail, RoleListItem } from '../../types/roles'

interface Paginated<T> {
  results?: T[]
}

export function RolesPage() {
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const res = await apiGet('/roles/')
      const data = await parseJson<RoleListItem[] | Paginated<RoleListItem>>(res)
      if (Array.isArray(data)) return data
      return data.results ?? []
    },
  })

  const roleDetailQuery = useQuery({
    queryKey: ['role-detail', selectedRoleId],
    enabled: !!selectedRoleId,
    queryFn: async () => {
      const res = await apiGet(`/roles/${selectedRoleId}/`)
      return parseJson<RoleDetail>(res)
    },
  })

  const roles = rolesQuery.data ?? []
  const selectedRole = roleDetailQuery.data

  const renderPermissions = (perms: Permission[]) => {
    if (!perms.length) {
      return <p className="text-xs text-gray-500">Este rol aún no tiene permisos asociados.</p>
    }
    const byCategory: Record<string, Permission[]> = {}
    perms.forEach((p) => {
      if (!byCategory[p.category]) byCategory[p.category] = []
      byCategory[p.category].push(p)
    })
    return (
      <div className="space-y-3 mt-2">
        {Object.entries(byCategory).map(([category, list]) => (
          <div key={category}>
            <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">
              {category}
            </p>
            <ul className="space-y-1">
              {list.map((p) => (
                <li key={p.id} className="text-xs text-gray-700">
                  <span className="font-medium">{p.display_name}</span>
                  {p.description && <span className="text-gray-500"> – {p.description}</span>}
                  <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                    {p.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Roles y permisos</h1>
        <p className="text-gray-600 text-sm">
          Consulta los roles disponibles en el sistema y los permisos asociados a cada uno.
        </p>
      </div>

      {rolesQuery.isLoading && <p className="text-gray-600">Cargando roles...</p>}
      {rolesQuery.error && (
        <p className="text-red-600 text-sm">Error al cargar roles. Verifica tus permisos.</p>
      )}

      {!rolesQuery.isLoading && !rolesQuery.error && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
                <p className="text-sm font-semibold text-gray-700">Roles</p>
              </div>
              <ul className="max-h-[480px] overflow-y-auto">
                {roles.length === 0 ? (
                  <li className="px-4 py-3 text-sm text-gray-500">
                    No hay roles configurados. Ejecuta el seed en el backend.
                  </li>
                ) : (
                  roles.map((role) => {
                    const isSelected = role.id === selectedRoleId
                    return (
                      <li key={role.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedRoleId(role.id)}
                          className={`w-full text-left px-4 py-3 text-sm border-b border-gray-100 hover:bg-gray-50 ${
                            isSelected ? 'bg-blue-50' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-gray-800">{role.display_name}</span>
                            {role.is_system_role && (
                              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                                Sistema
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">{role.description}</p>
                        </button>
                      </li>
                    )
                  })
                )}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-2">
            {!selectedRoleId && (
              <p className="text-gray-600 text-sm">
                Selecciona un rol de la lista para ver sus permisos.
              </p>
            )}

            {selectedRoleId && roleDetailQuery.isLoading && (
              <p className="text-gray-600 text-sm">Cargando detalle del rol...</p>
            )}

            {selectedRole && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-gray-800">{selectedRole.display_name}</h2>
                <p className="text-sm text-gray-600">
                  Nombre interno:{' '}
                  <span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                    {selectedRole.name}
                  </span>
                </p>
                {selectedRole.description && (
                  <p className="text-sm text-gray-600 mt-1">{selectedRole.description}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Nivel jerárquico: {selectedRole.hierarchy_level}
                </p>

                <div className="mt-4">
                  <h3 className="text-sm font-semibold text-gray-800 mb-1">Permisos</h3>
                  {renderPermissions(selectedRole.permissions)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

