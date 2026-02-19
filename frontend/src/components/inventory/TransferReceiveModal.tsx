import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiPost, parseJson } from '../../lib/api/client'
import type { TransferDetail, TransferItem, TransferReceivePayload } from '../../types/inventory'

interface TransferReceiveModalProps {
  transfer: TransferDetail
  onClose: () => void
  onSuccess: () => void
}

export function TransferReceiveModal({
  transfer,
  onClose,
  onSuccess,
}: TransferReceiveModalProps) {
  const queryClient = useQueryClient()
  const [quantities, setQuantities] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    transfer.items.forEach((item) => {
      init[item.id] = item.quantity_requested
    })
    return init
  })
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: async (payload: TransferReceivePayload) => {
      const res = await apiPost(
        `/inventory/transfers/${transfer.id}/receive/`,
        payload
      )
      return parseJson<TransferDetail>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory', 'transfers'] })
      queryClient.invalidateQueries({ queryKey: ['inventory', 'transfers', transfer.id] })
      onSuccess()
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Error al completar recepción')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const items = transfer.items.map((item) => {
      const q = quantities[item.id] ?? item.quantity_requested
      const num = parseFloat(String(q))
      return {
        transfer_item_id: item.id,
        quantity_received: Number.isNaN(num) || num < 0 ? 0 : num,
      }
    })
    if (items.every((i) => i.quantity_received === 0)) {
      setError('Indica al menos una cantidad recibida mayor a 0.')
      return
    }
    mutation.mutate({ items, notes: notes.trim() || undefined })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" aria-hidden onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Completar recepción — {transfer.transfer_number}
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
        <form onSubmit={handleSubmit} className="max-h-[70vh] overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}
          <p className="text-sm text-gray-600">
            Indica la cantidad recibida por cada producto.
          </p>
          {transfer.items.map((item: TransferItem) => (
            <div key={item.id} className="flex items-center gap-4 rounded border border-gray-200 p-3">
              <div className="flex-1 min-w-0">
                <span className="font-medium text-gray-900">{item.product_name}</span>
                <span className="ml-1 text-sm text-gray-500">(pedido: {item.quantity_requested})</span>
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={quantities[item.id] ?? ''}
                onChange={(e) =>
                  setQuantities((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                placeholder="Recibido"
                className="w-24 rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          ))}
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
              {mutation.isPending ? 'Guardando…' : 'Completar recepción'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
