import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiGet, parseJson } from '../../lib/api/client'
import type { InventoryMovement } from '../../types/inventory'
import type { Branch } from '../../types/branches'
import type { ProductList } from '../../types/products'
import { MOVEMENT_TYPES } from '../../types/inventory'

const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  initial: 'Carga inicial',
  purchase: 'Compra',
  sale: 'Venta',
  adjustment: 'Ajuste',
  transfer_out: 'Transferencia salida',
  transfer_in: 'Transferencia entrada',
  return: 'Devolución',
  damage: 'Daño',
  theft: 'Robo',
  recount: 'Conteo',
}

function normalizeMovements(
  json: InventoryMovement[] | { results: InventoryMovement[] }
): InventoryMovement[] {
  return Array.isArray(json) ? json : json.results ?? []
}

export function MovementsPage() {
  const [productFilter, setProductFilter] = useState<string>('')
  const [branchFilter, setBranchFilter] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [page, setPage] = useState(1)

  const queryParams = useMemo(() => {
    const p = new URLSearchParams()
    if (productFilter) p.set('product', productFilter)
    if (branchFilter) p.set('branch', branchFilter)
    if (typeFilter) p.set('type', typeFilter)
    p.set('page', String(page))
    return p.toString()
  }, [productFilter, branchFilter, typeFilter, page])

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', 'movements', queryParams],
    queryFn: async () => {
      const res = await apiGet(`/inventory/movements/?${queryParams}`)
      const json = await parseJson<
        InventoryMovement[] | { results: InventoryMovement[]; count: number; next: string | null; previous: string | null }
      >(res)
      const results = normalizeMovements(json)
      const count = typeof json === 'object' && !Array.isArray(json) ? json.count : results.length
      const next = typeof json === 'object' && !Array.isArray(json) ? json.next : null
      const previous = typeof json === 'object' && !Array.isArray(json) ? json.previous : null
      return { results, count, next, previous }
    },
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

  const movements = data?.results ?? []
  const hasNext = !!data?.next
  const hasPrevious = !!data?.previous

  const formatDate = (value: string) => {
    try {
      return new Date(value).toLocaleString('es-MX', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    } catch {
      return value
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Movimientos de inventario</h1>
        <Link
          to="/inventory"
          className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          ← Volver al inventario
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <select
          value={productFilter}
          onChange={(e) => { setProductFilter(e.target.value); setPage(1); }}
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
          value={branchFilter}
          onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Todas las sucursales</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Todos los tipos</option>
          {MOVEMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {MOVEMENT_TYPE_LABELS[t] ?? t}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500">Cargando movimientos…</div>
        ) : movements.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No hay movimientos.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Fecha
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Producto
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Sucursal
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Tipo
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                      Cantidad
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                      Antes
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                      Después
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Motivo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Usuario
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {movements.map((m) => (
                    <tr key={m.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {formatDate(m.created_at)}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {m.product_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {m.branch_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {MOVEMENT_TYPE_LABELS[m.movement_type] ?? m.movement_type}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-medium text-gray-900">
                        {m.quantity}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-500">
                        {m.quantity_before}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-500">
                        {m.quantity_after}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {m.reason || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                        {m.created_by_name ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(hasPrevious || hasNext) && (
              <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={!hasPrevious}
                  className="rounded border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  Anterior
                </button>
                <span className="text-sm text-gray-600">Página {page}</span>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!hasNext}
                  className="rounded border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
