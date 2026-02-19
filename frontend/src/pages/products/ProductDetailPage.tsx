import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiDelete, apiGet, parseJson } from '../../lib/api/client'
import type { ProductDetail } from '../../types/products'
import { BranchPricesModal } from '../../components/products/BranchPricesModal'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [showPricesModal, setShowPricesModal] = useState(false)

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['products', 'detail', id],
    queryFn: async () => {
      const res = await apiGet(`/products/${id}/`)
      return parseJson<ProductDetail>(res)
    },
    enabled: !!id,
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiDelete(`/products/${id}/`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      navigate('/products', { replace: true })
    },
  })

  const formatPrice = (value: string) => {
    const n = parseFloat(value)
    if (Number.isNaN(n)) return value
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)
  }

  const formatDate = (value: string) => {
    try {
      return new Date(value).toLocaleDateString('es-MX', {
        dateStyle: 'medium',
      })
    } catch {
      return value
    }
  }

  if (!id) {
    navigate('/products', { replace: true })
    return null
  }

  if (isLoading || error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        {isLoading && <p className="text-gray-500">Cargando producto…</p>}
        {error && (
          <p className="text-red-600">
            {error instanceof Error ? error.message : 'Error al cargar el producto'}
          </p>
        )}
      </div>
    )
  }

  if (!product) {
    return null
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/products"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            ← Catálogo
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">{product.name}</h1>
          <p className="mt-1 text-sm text-gray-500">SKU: {product.sku}</p>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/products/${id}/edit`}
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Editar
          </Link>
          <button
            type="button"
            onClick={() => setShowPricesModal(true)}
            className="rounded border border-indigo-600 bg-white px-4 py-2 text-sm font-medium text-indigo-600 shadow-sm hover:bg-indigo-50"
          >
            Precios por sucursal
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Eliminar este producto? Se hará borrado lógico.')) {
                deleteMutation.mutate()
              }
            }}
            disabled={deleteMutation.isPending}
            className="rounded border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 shadow-sm hover:bg-red-50 disabled:opacity-50"
          >
            Eliminar
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Información general</h2>
          <div className="aspect-square max-w-sm overflow-hidden rounded bg-gray-100">
            {product.primary_image_url ? (
              <img
                src={product.primary_image_url}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-gray-400">
                <svg className="h-24 w-24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                </svg>
              </div>
            )}
          </div>
          <dl className="mt-4 space-y-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">Categoría</dt>
              <dd className="text-gray-900">{product.category_name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Tipo</dt>
              <dd className="text-gray-900">
                {product.product_type === 'physical'
                  ? 'Físico'
                  : product.product_type === 'service'
                    ? 'Servicio'
                    : 'Digital'}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Código de barras</dt>
              <dd className="text-gray-900">{product.barcode || '—'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Estado</dt>
              <dd>
                {product.is_active ? (
                  <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">
                    Activo
                  </span>
                ) : (
                  <span className="rounded bg-gray-200 px-2 py-0.5 text-xs text-gray-600">
                    Inactivo
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Precios</h2>
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-gray-500">Precio base</dt>
                <dd className="font-semibold text-gray-900">{formatPrice(product.base_price)}</dd>
              </div>
              {product.cost_price && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Costo</dt>
                  <dd className="text-gray-900">{formatPrice(product.cost_price)}</dd>
                </div>
              )}
              {product.compare_at_price && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Precio comparación</dt>
                  <dd className="text-gray-900">{formatPrice(product.compare_at_price)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-gray-500">Impuesto</dt>
                <dd className="text-gray-900">
                  {product.tax_rate}% {product.tax_included ? '(incluido)' : ''}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setShowPricesModal(true)}
              className="mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              Ver / asignar precios por sucursal →
            </button>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Inventario</h2>
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-gray-500">Requiere inventario</dt>
                <dd className="text-gray-900">{product.requires_inventory ? 'Sí' : 'No'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Unidad</dt>
                <dd className="text-gray-900">{product.unit_of_measure}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Stock mínimo</dt>
                <dd className="text-gray-900">{product.min_stock_level}</dd>
              </div>
              {product.max_stock_level != null && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Stock máximo</dt>
                  <dd className="text-gray-900">{product.max_stock_level}</dd>
                </div>
              )}
              {product.reorder_point != null && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Punto de reorden</dt>
                  <dd className="text-gray-900">{product.reorder_point}</dd>
                </div>
              )}
            </dl>
          </div>

          {product.description && (
            <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Descripción</h2>
              <p className="text-gray-700 whitespace-pre-wrap">{product.description}</p>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Precios por sucursal</h2>
            {product.branch_prices && product.branch_prices.length > 0 ? (
              <ul className="divide-y divide-gray-200">
                {product.branch_prices.map((pr) => (
                  <li key={pr.id} className="flex justify-between py-2">
                    <span className="font-medium text-gray-900">{pr.branch_name}</span>
                    <span className="text-gray-700">{formatPrice(pr.price)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">Sin precios por sucursal.</p>
            )}
            <button
              type="button"
              onClick={() => setShowPricesModal(true)}
              className="mt-3 text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              Asignar precio a sucursal
            </button>
          </div>

          <div className="text-xs text-gray-400">
            Creado: {formatDate(product.created_at)} · Actualizado: {formatDate(product.updated_at)}
          </div>
        </div>
      </div>

      {showPricesModal && (
        <BranchPricesModal
          productId={id}
          productName={product.name}
          onClose={() => setShowPricesModal(false)}
        />
      )}
    </div>
  )
}
