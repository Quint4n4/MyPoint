import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, parseJson } from '../../lib/api/client'
import type { Branch } from '../../types/branches'
import type { BranchProductPrice, BranchPriceSetPayload } from '../../types/products'

interface BranchPricesModalProps {
  productId: string
  productName: string
  onClose: () => void
}

export function BranchPricesModal({ productId, productName, onClose }: BranchPricesModalProps) {
  const queryClient = useQueryClient()
  const [branchId, setBranchId] = useState('')
  const [price, setPrice] = useState('')
  const [costPrice, setCostPrice] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [error, setError] = useState('')

  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const res = await apiGet('/branches/')
      const json = await parseJson<Branch[] | { results?: Branch[] }>(res)
      return Array.isArray(json) ? json : json.results ?? []
    },
  })

  const { data: prices = [], isLoading } = useQuery({
    queryKey: ['products', 'detail', productId, 'prices'],
    queryFn: async () => {
      const res = await apiGet(`/products/${productId}/prices/`)
      return parseJson<BranchProductPrice[]>(res)
    },
  })

  const setPriceMutation = useMutation({
    mutationFn: async (payload: BranchPriceSetPayload) => {
      const res = await apiPost(`/products/${productId}/prices/set/`, payload)
      return parseJson<BranchProductPrice>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products', 'detail', productId] })
      queryClient.invalidateQueries({ queryKey: ['products', 'detail', productId, 'prices'] })
      setBranchId('')
      setPrice('')
      setCostPrice('')
      setValidUntil('')
      setError('')
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Error al asignar precio')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const branch = branchId.trim()
    const p = price.trim()
    if (!branch || !p) {
      setError('Selecciona sucursal e ingresa precio.')
      return
    }
    const num = parseFloat(p)
    if (Number.isNaN(num) || num < 0) {
      setError('Precio inválido.')
      return
    }
    setError('')
    setPriceMutation.mutate({
      branch,
      price: num,
      cost_price: costPrice.trim() ? parseFloat(costPrice) : undefined,
      valid_until: validUntil.trim() || undefined,
    })
  }

  const formatPrice = (value: string) => {
    const n = parseFloat(value)
    if (Number.isNaN(n)) return value
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" aria-hidden onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Precios por sucursal — {productName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Cerrar"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3 rounded border border-gray-200 bg-gray-50 p-3">
            {error && (
              <div className="rounded bg-red-50 px-2 py-1.5 text-sm text-red-700">{error}</div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700">Sucursal</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                required
              >
                <option value="">Seleccionar…</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Precio</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Costo</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Válido hasta (opcional)</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={setPriceMutation.isPending}
              className="w-full rounded border border-transparent bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {setPriceMutation.isPending ? 'Guardando…' : 'Asignar precio'}
            </button>
          </form>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Precios actuales</h3>
            {isLoading ? (
              <p className="text-sm text-gray-500">Cargando…</p>
            ) : prices.length === 0 ? (
              <p className="text-sm text-gray-500">Sin precios por sucursal.</p>
            ) : (
              <ul className="divide-y divide-gray-200 rounded border border-gray-200">
                {prices.map((pr) => (
                  <li key={pr.id} className="flex items-center justify-between px-3 py-2">
                    <span className="font-medium text-gray-900">{pr.branch_name}</span>
                    <span className="text-gray-700">{formatPrice(pr.price)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
