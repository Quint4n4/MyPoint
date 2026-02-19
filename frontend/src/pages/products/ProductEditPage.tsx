import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, parseJson } from '../../lib/api/client'
import type {
  ProductCategory,
  ProductDetail,
  ProductUpdatePayload,
} from '../../types/products'
import { ProductForm } from '../../components/products/ProductForm'
import { useState } from 'react'

export function ProductEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState('')

  const { data: product, isLoading } = useQuery({
    queryKey: ['products', 'detail', id],
    queryFn: async () => {
      const res = await apiGet(`/products/${id}/`)
      return parseJson<ProductDetail>(res)
    },
    enabled: !!id,
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['products', 'categories'],
    queryFn: async () => {
      const res = await apiGet('/products/categories/')
      return parseJson<ProductCategory[]>(res)
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (payload: ProductUpdatePayload) => {
      const res = await apiPatch(`/products/${id}/`, payload)
      return parseJson<ProductDetail>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      navigate(`/products/${id}`, { replace: true })
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Error al actualizar producto')
    },
  })

  if (!id) {
    navigate('/products', { replace: true })
    return null
  }

  if (isLoading || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="text-center text-gray-500">Cargando producto…</div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <a
          href={`/products/${id}`}
          onClick={(e) => {
            e.preventDefault()
            navigate(`/products/${id}`)
          }}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          ← Volver al producto
        </a>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Editar producto</h1>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <ProductForm
          mode="edit"
          initialProduct={product}
          categoryOptions={categories.map((c) => ({ id: c.id, name: c.name }))}
          onSubmit={async (data) => {
            setFormError('')
            await updateMutation.mutateAsync(data)
          }}
          onCancel={() => navigate(`/products/${id}`)}
          loading={updateMutation.isPending}
          errorMessage={formError}
        />
      </div>
    </div>
  )
}
