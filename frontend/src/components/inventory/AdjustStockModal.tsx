import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiPost, parseJson } from '../../lib/api/client'
import type { Inventory, AdjustmentPayload, AdjustmentReason } from '../../types/inventory'
import { ADJUSTMENT_REASONS } from '../../types/inventory'

interface AdjustStockModalProps {
  inventory: Inventory
  onClose: () => void
  onSuccess: () => void
}

const REASON_LABELS: Record<AdjustmentReason, string> = {
  recount: 'Conteo físico',
  damage: 'Daño',
  theft: 'Robo',
  correction: 'Corrección',
  other: 'Otro',
}

export function AdjustStockModal({
  inventory,
  onClose,
  onSuccess,
}: AdjustStockModalProps) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<'new_quantity' | 'difference'>('new_quantity')
  const [newQuantity, setNewQuantity] = useState('')
  const [difference, setDifference] = useState('')
  const [reason, setReason] = useState<AdjustmentReason>('correction')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: async (payload: AdjustmentPayload) => {
      const res = await apiPost(
        `/inventory/adjust/${inventory.id}/`,
        payload
      )
      return parseJson<Inventory>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['inventory', 'movements'] })
      onSuccess()
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Error al ajustar')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (mode === 'new_quantity') {
      const q = newQuantity.trim()
      if (q === '') {
        setError('Indica la nueva cantidad.')
        return
      }
      const n = parseFloat(q)
      if (Number.isNaN(n) || n < 0) {
        setError('Nueva cantidad inválida.')
        return
      }
      mutation.mutate({ new_quantity: n, reason, notes: notes.trim() || undefined })
    } else {
      const d = difference.trim()
      if (d === '') {
        setError('Indica la diferencia (positiva o negativa).')
        return
      }
      const n = parseFloat(d)
      if (Number.isNaN(n)) {
        setError('Diferencia inválida.')
        return
      }
      mutation.mutate({ difference: n, reason, notes: notes.trim() || undefined })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" aria-hidden onClick={onClose} />
      <div className="relative w-full max-w-md rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Ajustar stock — {inventory.product_name}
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
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}
          <p className="text-sm text-gray-600">
            Sucursal: {inventory.branch_name}. Cantidad actual: <strong>{inventory.quantity}</strong>
          </p>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="mode"
                checked={mode === 'new_quantity'}
                onChange={() => setMode('new_quantity')}
                className="text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm">Nueva cantidad</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="mode"
                checked={mode === 'difference'}
                onChange={() => setMode('difference')}
                className="text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm">Diferencia</span>
            </label>
          </div>
          {mode === 'new_quantity' && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Nueva cantidad</label>
              <input
                type="text"
                inputMode="decimal"
                value={newQuantity}
                onChange={(e) => setNewQuantity(e.target.value)}
                className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          )}
          {mode === 'difference' && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Diferencia (+ / -)</label>
              <input
                type="text"
                inputMode="decimal"
                value={difference}
                onChange={(e) => setDifference(e.target.value)}
                placeholder="Ej. 5 o -3"
                className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700">Motivo</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as AdjustmentReason)}
              className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              {ADJUSTMENT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {REASON_LABELS[r]}
                </option>
              ))}
            </select>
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
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'Guardando…' : 'Ajustar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
