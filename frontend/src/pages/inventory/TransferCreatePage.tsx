import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, parseJson } from '../../lib/api/client'
import type { Branch } from '../../types/branches'
import type { ProductList } from '../../types/products'
import type { TransferCreatePayload, TransferCreateItem } from '../../types/inventory'

export function TransferCreatePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [fromBranchId, setFromBranchId] = useState('')
  const [toBranchId, setToBranchId] = useState('')
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<TransferCreateItem[]>([
    { product_id: '', quantity: '', unit_cost: undefined },
  ])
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
    mutationFn: async (payload: TransferCreatePayload) => {
      const res = await apiPost('/inventory/transfers/', payload)
      return parseJson<{ id: string }>(res)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['inventory', 'transfers'] })
      navigate(`/inventory/transfers/${data.id}`, { replace: true })
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Error al crear transferencia')
    },
  })

  const addItem = () => {
    setItems((prev) => [...prev, { product_id: '', quantity: '', unit_cost: undefined }])
  }

  const removeItem = (index: number) => {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof TransferCreateItem, value: string | number | undefined) => {
    setItems((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (fromBranchId === toBranchId) {
      setError('Origen y destino deben ser distintas sucursales.')
      return
    }
    const validItems = items.filter((i) => i.product_id && i.quantity !== '' && Number(parseFloat(String(i.quantity))) > 0)
    if (validItems.length === 0) {
      setError('Agrega al menos un producto con cantidad mayor a 0.')
      return
    }
    const payload: TransferCreatePayload = {
      from_branch_id: fromBranchId,
      to_branch_id: toBranchId,
      reason: reason.trim() || undefined,
      notes: notes.trim() || undefined,
      items: validItems.map((i) => {
        const q = parseFloat(String(i.quantity))
        const item: TransferCreateItem = {
          product_id: i.product_id,
          quantity: Number.isNaN(q) ? 0 : q,
        }
        if (i.unit_cost !== undefined && i.unit_cost !== '' && !Number.isNaN(parseFloat(String(i.unit_cost)))) {
          item.unit_cost = parseFloat(String(i.unit_cost))
        }
        return item
      }),
    }
    mutation.mutate(payload)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <a
          href="/inventory/transfers"
          onClick={(e) => {
            e.preventDefault()
            navigate('/inventory/transfers')
          }}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          ← Volver a transferencias
        </a>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Nueva transferencia</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        {error && (
          <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Sucursal origen *</label>
            <select
              value={fromBranchId}
              onChange={(e) => setFromBranchId(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Seleccionar</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Sucursal destino *</label>
            <select
              value={toBranchId}
              onChange={(e) => setToBranchId(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Seleccionar</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Motivo</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Notas</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">Productos *</label>
            <button
              type="button"
              onClick={addItem}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              + Agregar línea
            </button>
          </div>
          <div className="space-y-2">
            {items.map((item, index) => (
              <div key={index} className="flex flex-wrap items-center gap-2 rounded border border-gray-200 p-2">
                <select
                  value={item.product_id}
                  onChange={(e) => updateItem(index, 'product_id', e.target.value)}
                  required
                  className="flex-1 min-w-[180px] rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Producto</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Cantidad"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  className="w-24 rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Costo unit."
                  value={item.unit_cost ?? ''}
                  onChange={(e) =>
                    updateItem(
                      index,
                      'unit_cost',
                      e.target.value === '' ? undefined : e.target.value
                    )
                  }
                  className="w-24 rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  disabled={items.length <= 1}
                  className="rounded p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Quitar línea"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-200 pt-4">
          <button
            type="button"
            onClick={() => navigate('/inventory/transfers')}
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {mutation.isPending ? 'Creando…' : 'Crear transferencia'}
          </button>
        </div>
      </form>
    </div>
  )
}
