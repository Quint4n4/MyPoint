import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiGet, parseJson } from '../../lib/api/client'
import type { Inventory } from '../../types/inventory'
import type { Branch } from '../../types/branches'
import type { ProductList } from '../../types/products'
import { AdjustStockModal } from '../../components/inventory/AdjustStockModal'

function normalizeInventoryList(
  json: Inventory[] | { results: Inventory[] }
): Inventory[] {
  return Array.isArray(json) ? json : json.results ?? []
}

export function StockPage() {
  const [branchFilter, setBranchFilter] = useState<string>('')
  const [productFilter, setProductFilter] = useState<string>('')
  const [stockStatusFilter, setStockStatusFilter] = useState<string>('')
  const [viewMode, setViewMode] = useState<'all' | 'low_stock'>('all')
  const [adjustingInventory, setAdjustingInventory] = useState<Inventory | null>(null)

  const queryParams = useMemo(() => {
    const p = new URLSearchParams()
    if (branchFilter) p.set('branch', branchFilter)
    if (productFilter) p.set('product', productFilter)
    if (stockStatusFilter) p.set('stock_status', stockStatusFilter)
    return p.toString()
  }, [branchFilter, productFilter, stockStatusFilter])

  const { data: stockRaw, isLoading } = useQuery({
    queryKey: ['inventory', 'stock', queryParams],
    queryFn: async () => {
      const url = queryParams ? `/inventory/stock/?${queryParams}` : '/inventory/stock/'
      const res = await apiGet(url)
      const json = await parseJson<Inventory[] | { results: Inventory[] }>(res)
      return normalizeInventoryList(json)
    },
    enabled: viewMode === 'all',
  })

  const { data: lowStockRaw, isLoading: lowStockLoading } = useQuery({
    queryKey: ['inventory', 'stock', 'low_stock', branchFilter],
    queryFn: async () => {
      const url = branchFilter
        ? `/inventory/stock/low_stock/?branch=${branchFilter}`
        : '/inventory/stock/low_stock/'
      const res = await apiGet(url)
      const json = await parseJson<Inventory[]>(res)
      return Array.isArray(json) ? json : []
    },
    enabled: viewMode === 'low_stock',
  })

  const { data: branchesRaw } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const res = await apiGet('/branches/')
      const json = await parseJson<Branch[] | { results: Branch[] }>(res)
      return Array.isArray(json) ? json : json.results ?? []
    },
  })
  const branches = Array.isArray(branchesRaw) ? branchesRaw : []

  const { data: productsRaw } = useQuery({
    queryKey: ['products', 'list'],
    queryFn: async () => {
      const res = await apiGet('/products/')
      const json = await parseJson<ProductList[] | { results: ProductList[] }>(res)
      return Array.isArray(json) ? json : json.results ?? []
    },
  })
  const products = Array.isArray(productsRaw) ? productsRaw : []

  const stockList = viewMode === 'all' ? (stockRaw ?? []) : (lowStockRaw ?? [])
  const loading = viewMode === 'all' ? isLoading : lowStockLoading

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
        <div className="flex items-center gap-2">
          <Link
            to="/inventory/initial"
            className="rounded border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            Carga inicial
          </Link>
          <Link
            to="/inventory/movements"
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Movimientos
          </Link>
          <Link
            to="/inventory/transfers"
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Transferencias
          </Link>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <div className="flex rounded border border-gray-300 overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`px-4 py-2 text-sm font-medium ${viewMode === 'all' ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            Todo el stock
          </button>
          <button
            type="button"
            onClick={() => setViewMode('low_stock')}
            className={`px-4 py-2 text-sm font-medium ${viewMode === 'low_stock' ? 'bg-amber-100 text-amber-800' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            Stock bajo
          </button>
        </div>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Todas las sucursales</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        {viewMode === 'all' && (
          <>
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Todos los productos</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
            <select
              value={stockStatusFilter}
              onChange={(e) => setStockStatusFilter(e.target.value)}
              className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Todos los estados</option>
              <option value="out_of_stock">Sin stock</option>
              <option value="low">Stock bajo</option>
            </select>
          </>
        )}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Cargando inventario…</div>
        ) : stockList.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            {viewMode === 'low_stock'
              ? 'No hay productos con stock bajo.'
              : 'No hay registros de inventario. Usa "Carga inicial" para agregar.'}
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Producto
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Sucursal
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Cantidad
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Reservado
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Disponible
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Estado
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Punto reorden
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {stockList.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900">{row.product_name}</span>
                    <span className="ml-1 text-sm text-gray-500">{row.product_sku}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                    {row.branch_name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-900">
                    {row.quantity}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-500">
                    {row.reserved_quantity}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-medium text-gray-900">
                    {row.available_quantity}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {row.stock_status === 'out_of_stock' && (
                      <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-800">
                        Sin stock
                      </span>
                    )}
                    {row.stock_status === 'low' && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                        Bajo
                      </span>
                    )}
                    {row.stock_status === 'sufficient' && (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">
                        OK
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-500">
                    {row.reorder_point ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm">
                    <button
                      type="button"
                      onClick={() => setAdjustingInventory(row)}
                      className="text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Ajustar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {adjustingInventory && (
        <AdjustStockModal
          inventory={adjustingInventory}
          onClose={() => setAdjustingInventory(null)}
          onSuccess={() => setAdjustingInventory(null)}
        />
      )}
    </div>
  )
}
