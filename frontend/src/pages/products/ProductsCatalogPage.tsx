import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiGet, parseJson } from '../../lib/api/client'
import type { ProductList, ProductCategory } from '../../types/products'
import { PRODUCT_TYPES } from '../../types/products'

export function ProductsCatalogPage() {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [activeFilter, setActiveFilter] = useState<string>('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const queryParams = useMemo(() => {
    const p = new URLSearchParams()
    if (search.trim()) p.set('search', search.trim())
    if (categoryFilter) p.set('category', categoryFilter)
    if (typeFilter) p.set('product_type', typeFilter)
    if (activeFilter === 'true' || activeFilter === 'false') p.set('is_active', activeFilter)
    return p.toString()
  }, [search, categoryFilter, typeFilter, activeFilter])

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', 'list', queryParams],
    queryFn: async () => {
      const url = queryParams ? `/products/?${queryParams}` : '/products/'
      const res = await apiGet(url)
      const json = await parseJson<ProductList[] | { results: ProductList[] }>(res)
      return Array.isArray(json) ? json : (json.results ?? [])
    },
  })

  const { data: categoriesRaw } = useQuery({
    queryKey: ['products', 'categories'],
    queryFn: async () => {
      const res = await apiGet('/products/categories/')
      const json = await parseJson<ProductCategory[] | { results: ProductCategory[] }>(res)
      return Array.isArray(json) ? json : (json.results ?? [])
    },
  })
  const categories = Array.isArray(categoriesRaw) ? categoriesRaw : []

  const formatPrice = (value: string) => {
    const n = parseFloat(value)
    if (Number.isNaN(n)) return value
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(n)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Catálogo de productos</h1>
        <div className="flex items-center gap-2">
          <Link
            to="/products/new"
            className="rounded border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            Nuevo producto
          </Link>
          <Link
            to="/products/categories"
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Categorías
          </Link>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[200px]">
          <input
            type="search"
            placeholder="Buscar por nombre, SKU o código de barras..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Todos los tipos</option>
          {PRODUCT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t === 'physical' ? 'Físico' : t === 'service' ? 'Servicio' : 'Digital'}
            </option>
          ))}
        </select>
        <select
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Todos</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </select>
        <div className="flex rounded border border-gray-300 overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3 py-2 ${viewMode === 'grid' ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
            title="Vista grilla"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-2 ${viewMode === 'list' ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
            title="Vista lista"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-lg border border-gray-200 bg-white p-12 text-center text-gray-500">
          Cargando productos…
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-12 text-center text-gray-500">
          No hay productos. Ajusta los filtros o crea el primero.
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <Link
              key={p.id}
              to={`/products/${p.id}`}
              className="group flex flex-col rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="relative aspect-square bg-gray-100">
                {p.primary_image_url ? (
                  <img
                    src={p.primary_image_url}
                    alt={p.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-gray-400">
                    <svg className="h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                    </svg>
                  </div>
                )}
                {!p.is_active && (
                  <span className="absolute top-2 right-2 rounded bg-gray-700 px-2 py-0.5 text-xs text-white">
                    Inactivo
                  </span>
                )}
                {p.requires_inventory && (
                  <span className="absolute bottom-2 left-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                    Inventario
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-3">
                <span className="text-xs font-medium text-gray-500">{p.sku}</span>
                <h3 className="mt-0.5 font-medium text-gray-900 group-hover:text-indigo-600 line-clamp-2">
                  {p.name}
                </h3>
                {p.category_name && (
                  <span className="mt-1 text-xs text-gray-500">{p.category_name}</span>
                )}
                <p className="mt-auto pt-2 text-lg font-semibold text-gray-900">
                  {formatPrice(p.base_price)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Producto
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  SKU
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Categoría
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Tipo
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Precio base
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium uppercase text-gray-500">
                  Estado
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="flex items-center gap-3 px-4 py-3">
                    <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded bg-gray-100">
                      {p.primary_image_url ? (
                        <img src={p.primary_image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-gray-400">
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <span className="font-medium text-gray-900">{p.name}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">{p.sku}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                    {p.category_name ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                    {p.product_type === 'physical' ? 'Físico' : p.product_type === 'service' ? 'Servicio' : 'Digital'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-900">
                    {formatPrice(p.base_price)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center">
                    {p.is_active ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">
                        Activo
                      </span>
                    ) : (
                      <span className="rounded bg-gray-200 px-2 py-0.5 text-xs text-gray-600">
                        Inactivo
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      to={`/products/${p.id}`}
                      className="text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
