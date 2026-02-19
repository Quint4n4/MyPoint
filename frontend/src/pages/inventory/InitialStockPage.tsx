import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, parseJson } from '../../lib/api/client'
import type { Branch } from '../../types/branches'
import type { ProductList } from '../../types/products'
import type { InitialStockPayload } from '../../types/inventory'

export function InitialStockPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [productId, setProductId] = useState('')
  const [branchId, setBranchId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [batchNumber, setBatchNumber] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [error, setError] = useState('')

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

  const mutation = useMutation({
    mutationFn: async (payload: InitialStockPayload) => {
      const res = await apiPost('/inventory/initial-stock/', payload)
      return parseJson<{ id: string }>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      navigate('/inventory', { replace: true })
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Error al cargar inventario inicial')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const q = quantity.trim()
    if (!productId || !branchId || !q) {
      setError('Producto, sucursal y cantidad son requeridos.')
      return
    }
    const numQ = parseFloat(q)
    if (Number.isNaN(numQ) || numQ < 0) {
      setError('Cantidad inválida.')
      return
    }
    const payload: InitialStockPayload = {
      product_id: productId,
      branch_id: branchId,
      quantity: numQ,
    }
    if (unitCost.trim()) {
      const cost = parseFloat(unitCost)
      if (!Number.isNaN(cost) && cost >= 0) payload.unit_cost = cost
    }
    if (batchNumber.trim()) payload.batch_number = batchNumber.trim()
    if (expiryDate.trim()) payload.expiry_date = expiryDate.trim()
    mutation.mutate(payload)
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <div className="mb-6">
        <a
          href="/inventory"
          onClick={(e) => {
            e.preventDefault()
            navigate('/inventory')
          }}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          ← Volver al inventario
        </a>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Carga inicial de inventario</h1>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700">Producto *</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Seleccionar producto</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Sucursal *</label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Seleccionar sucursal</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Cantidad *</label>
            <input
              type="text"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Costo unitario</label>
            <input
              type="text"
              inputMode="decimal"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Número de lote</label>
            <input
              type="text"
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Fecha de vencimiento</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate('/inventory')}
              className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'Guardando…' : 'Cargar inventario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
