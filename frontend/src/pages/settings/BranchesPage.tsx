import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, apiPost, parseJson } from '../../lib/api/client'
import type { Branch } from '../../types/branches'
import { BranchForm } from '../../components/settings/BranchForm'

interface BranchListResponse {
  results?: Branch[]
}

export function BranchesPage() {
  const queryClient = useQueryClient()
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [formError, setFormError] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const res = await apiGet('/branches/')
      const json = await parseJson<Branch[] | BranchListResponse>(res)
      if (Array.isArray(json)) return json
      return json.results ?? []
    },
  })

  const branches = data ?? []

  const createMutation = useMutation({
    mutationFn: async (payload: Partial<Branch>) => {
      const res = await apiPost('/branches/', payload)
      return parseJson<Branch>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] })
      setIsCreating(false)
      setFormError('')
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Error al crear sucursal')
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (args: { id: string; payload: Partial<Branch> }) => {
      const res = await apiPatch(`/branches/${args.id}/`, args.payload)
      return parseJson<Branch>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] })
      setSelectedBranch(null)
      setFormError('')
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Error al actualizar sucursal')
    },
  })

  const setMainMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiPost(`/branches/${id}/set_main/`, undefined)
      return parseJson<Branch>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] })
    },
  })

  const closeForm = () => {
    setIsCreating(false)
    setSelectedBranch(null)
    setFormError('')
  }

  const handleCreateSubmit = async (formData: Parameters<typeof BranchForm>[0]['onSubmit']) => {
    // This signature is just for type inference; see usage below
    return formData
  }

  const handleCreate = async (data: Parameters<typeof BranchForm>[0]['onSubmit'] extends (d: infer T) => any ? T : never) => {
    await createMutation.mutateAsync({
      name: data.name,
      code: data.code,
      email: data.email,
      phone: data.phone,
      address: data.address,
      city: data.city,
      state: data.state,
      country: data.country,
      is_main: data.is_main,
    } as Partial<Branch>)
  }

  const handleEdit = async (data: Parameters<typeof BranchForm>[0]['onSubmit'] extends (d: infer T) => any ? T : never) => {
    if (!selectedBranch) return
    await updateMutation.mutateAsync({
      id: selectedBranch.id,
      payload: {
        name: data.name,
        code: data.code,
        email: data.email,
        phone: data.phone,
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country,
        is_main: data.is_main,
      } as Partial<Branch>,
    })
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Sucursales</h1>
          <p className="text-gray-600 text-sm">
            Administra las sucursales de tu negocio. La primera se marca automáticamente como
            principal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsCreating(true)
            setSelectedBranch(null)
            setFormError('')
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700"
        >
          Nueva sucursal
        </button>
      </div>

      {isLoading && <p className="text-gray-600">Cargando sucursales...</p>}
      {error && !isLoading && (
        <p className="text-red-600 text-sm">
          {(error as Error).message || 'Error al cargar sucursales.'}
        </p>
      )}

      {!isLoading && !error && (
        <div className="overflow-x-auto bg-white border border-gray-200 rounded-lg">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Nombre</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Código</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Ubicación</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Contacto</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Principal</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-700">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {branches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-4 text-center text-gray-500">
                    Aún no tienes sucursales registradas.
                  </td>
                </tr>
              ) : (
                branches.map((branch) => (
                  <tr key={branch.id} className="border-t border-gray-100">
                    <td className="px-4 py-2">
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900">{branch.name}</span>
                        {!branch.is_active && (
                          <span className="text-xs text-red-600">Inactiva</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-gray-700">{branch.code}</td>
                    <td className="px-4 py-2 text-gray-700">
                      {[branch.city, branch.state, branch.country].filter(Boolean).join(', ')}
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      <div className="flex flex-col">
                        {branch.email && <span>{branch.email}</span>}
                        {branch.phone && <span>{branch.phone}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      {branch.is_main ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Principal
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setMainMutation.mutate(branch.id)}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Marcar principal
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBranch(branch)
                          setIsCreating(false)
                          setFormError('')
                        }}
                        className="text-sm text-blue-600 hover:underline mr-3"
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {(isCreating || selectedBranch) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              {isCreating ? 'Nueva sucursal' : 'Editar sucursal'}
            </h2>
            <BranchForm
              mode={isCreating ? 'create' : 'edit'}
              initialBranch={selectedBranch ?? undefined}
              onSubmit={isCreating ? handleCreate : handleEdit}
              onCancel={closeForm}
              loading={createMutation.isPending || updateMutation.isPending}
              errorMessage={formError}
            />
          </div>
        </div>
      )}
    </div>
  )
}

