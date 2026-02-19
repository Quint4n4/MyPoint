import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiDelete, apiGet, apiPatch, apiPost, parseJson } from '../../lib/api/client'
import type {
  ProductCategory,
  CategoryTreeNode,
  CategoryCreatePayload,
} from '../../types/products'
import { CategoryForm, type CategoryFormSubmit } from '../../components/products/CategoryForm'

export function CategoriesPage() {
  const queryClient = useQueryClient()
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'tree'>('list')
  const [formError, setFormError] = useState('')

  const { data: list, isLoading: listLoading } = useQuery({
    queryKey: ['products', 'categories'],
    queryFn: async () => {
      const res = await apiGet('/products/categories/')
      const json = await parseJson<ProductCategory[] | { results: ProductCategory[] }>(res)
      return Array.isArray(json) ? json : (json.results ?? [])
    },
  })

  const { data: tree, isLoading: treeLoading } = useQuery({
    queryKey: ['products', 'categories', 'tree'],
    queryFn: async () => {
      const res = await apiGet('/products/categories/tree/')
      return parseJson<CategoryTreeNode[]>(res)
    },
    enabled: viewMode === 'tree',
  })

  const categories = list ?? []
  const parentOptions = categories.filter((c) => !c.parent || c.parent !== selectedCategory?.id)

  const createMutation = useMutation({
    mutationFn: async (payload: CategoryCreatePayload) => {
      const res = await apiPost('/products/categories/', payload)
      return parseJson<ProductCategory>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products', 'categories'] })
      setIsCreating(false)
      setFormError('')
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Error al crear categoría')
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (args: { id: string; payload: CategoryCreatePayload }) => {
      const res = await apiPatch(`/products/categories/${args.id}/`, args.payload)
      return parseJson<ProductCategory>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products', 'categories'] })
      setSelectedCategory(null)
      setFormError('')
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Error al actualizar categoría')
    },
  })

  const deactivateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiPost(`/products/categories/${id}/deactivate/`, undefined)
      return parseJson<{ detail: string }>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products', 'categories'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiDelete(`/products/categories/${id}/`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products', 'categories'] })
      setSelectedCategory(null)
    },
  })

  const handleCreate = async (data: CategoryFormSubmit) => {
    await createMutation.mutateAsync({
      name: data.name,
      parent: data.parent,
      description: data.description,
      display_order: data.display_order,
      icon: data.icon,
      color: data.color,
      image_url: data.image_url,
    })
  }

  const handleUpdate = async (data: CategoryFormSubmit) => {
    if (!selectedCategory) return
    await updateMutation.mutateAsync({
      id: selectedCategory.id,
      payload: {
        name: data.name,
        parent: data.parent,
        description: data.description,
        display_order: data.display_order,
        icon: data.icon,
        color: data.color,
        image_url: data.image_url,
      },
    })
  }

  function renderTree(nodes: CategoryTreeNode[], level = 0) {
    return (
      <ul className={level ? 'ml-4 mt-1 border-l border-gray-200 pl-4' : 'space-y-1'}>
        {nodes.map((node) => (
          <li key={node.id} className="py-1">
            <div
              className="flex items-center gap-2 rounded px-2 py-1 hover:bg-gray-50"
              style={node.color ? { borderLeft: `3px solid ${node.color}` } : undefined}
            >
              <span className="font-medium text-gray-900">{node.name}</span>
              {!node.is_active && (
                <span className="rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-600">
                  Inactiva
                </span>
              )}
            </div>
            {node.children.length > 0 && renderTree(node.children, level + 1)}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Categorías de productos</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'list' ? 'tree' : 'list')}
            className="rounded border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            {viewMode === 'list' ? 'Vista árbol' : 'Vista lista'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(null)
              setIsCreating(true)
              setFormError('')
            }}
            className="rounded border border-transparent bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            Nueva categoría
          </button>
        </div>
      </div>

      {(isCreating || selectedCategory) && (
        <div className="mb-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            {isCreating ? 'Nueva categoría' : 'Editar categoría'}
          </h2>
          <CategoryForm
            mode={isCreating ? 'create' : 'edit'}
            initialCategory={selectedCategory ?? undefined}
            parentOptions={parentOptions.map((c) => ({ id: c.id, name: c.name }))}
            onSubmit={isCreating ? handleCreate : handleUpdate}
            onCancel={() => {
              setIsCreating(false)
              setSelectedCategory(null)
              setFormError('')
            }}
            loading={createMutation.isPending || updateMutation.isPending}
            errorMessage={formError}
          />
        </div>
      )}

      {viewMode === 'list' && (
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
          {listLoading ? (
            <div className="p-8 text-center text-gray-500">Cargando categorías…</div>
          ) : categories.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No hay categorías. Crea una para empezar.
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                    Nombre
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                    Slug
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                    Hijos
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                      {cat.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                      {cat.slug}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                      {cat.children_count ?? 0}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {cat.is_active ? (
                        <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">
                          Activa
                        </span>
                      ) : (
                        <span className="rounded bg-gray-200 px-2 py-0.5 text-xs text-gray-600">
                          Inactiva
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat)
                          setIsCreating(false)
                          setFormError('')
                        }}
                        className="text-indigo-600 hover:text-indigo-800"
                      >
                        Editar
                      </button>
                      {cat.is_active && (
                        <>
                          <span className="mx-2 text-gray-300">|</span>
                          <button
                            type="button"
                            onClick={() => deactivateMutation.mutate(cat.id)}
                            disabled={deactivateMutation.isPending}
                            className="text-amber-600 hover:text-amber-800 disabled:opacity-50"
                          >
                            Desactivar
                          </button>
                        </>
                      )}
                      <span className="mx-2 text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar categoría "${cat.name}"?`)) {
                            deleteMutation.mutate(cat.id)
                          }
                        }}
                        disabled={deleteMutation.isPending}
                        className="text-red-600 hover:text-red-800 disabled:opacity-50"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {viewMode === 'tree' && (
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          {treeLoading ? (
            <div className="py-8 text-center text-gray-500">Cargando árbol…</div>
          ) : tree && tree.length > 0 ? (
            renderTree(tree)
          ) : (
            <div className="py-8 text-center text-gray-500">No hay categorías.</div>
          )}
        </div>
      )}
    </div>
  )
}
