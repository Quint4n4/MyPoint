import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, parseJson } from '../../lib/api/client'
import type { ProductCategory, ProductCreatePayload } from '../../types/products'
import { ProductForm } from '../../components/products/ProductForm'
import { useState } from 'react'

export function ProductNewPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState('')

  const { data: categoriesRaw } = useQuery({
    queryKey: ['products', 'categories'],
    queryFn: async () => {
      const res = await apiGet('/products/categories/')
      const json = await parseJson<ProductCategory[] | { results: ProductCategory[] }>(res)
      return Array.isArray(json) ? json : (json.results ?? [])
    },
  })
  const categories = Array.isArray(categoriesRaw) ? categoriesRaw : []

  const createMutation = useMutation({
    mutationFn: async (payload: ProductCreatePayload) => {
      const res = await apiPost('/products/', payload)
      return parseJson<{ id: string }>(res)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      navigate(`/products/${data.id}`, { replace: true })
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Error al crear producto')
    },
  })

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <a
          href="/products"
          onClick={(e) => {
            e.preventDefault()
            navigate('/products')
          }}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          ← Volver al catálogo
        </a>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Nuevo producto</h1>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <ProductForm
          mode="create"
          categoryOptions={categories.map((c) => ({ id: c.id, name: c.name }))}
          onSubmit={async (data) => {
            setFormError('')
            await createMutation.mutateAsync(data)
          }}
          onCancel={() => navigate('/products')}
          loading={createMutation.isPending}
          errorMessage={formError}
        />
      </div>
    </div>
  )
}
