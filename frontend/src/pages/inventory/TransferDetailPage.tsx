import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, parseJson } from '../../lib/api/client'
import type { TransferDetail } from '../../types/inventory'
import { TransferReceiveModal } from '../../components/inventory/TransferReceiveModal'

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  approved: 'Aprobada',
  in_transit: 'En tránsito',
  completed: 'Completada',
  cancelled: 'Cancelada',
}

export function TransferDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [showReceiveModal, setShowReceiveModal] = useState(false)
  const [actionError, setActionError] = useState('')

  const { data: transfer, isLoading, error } = useQuery({
    queryKey: ['inventory', 'transfers', id],
    queryFn: async () => {
      const res = await apiGet(`/inventory/transfers/${id}/`)
      return parseJson<TransferDetail>(res)
    },
    enabled: !!id,
  })

  const actionMutation = useMutation({
    mutationFn: async (action: 'approve' | 'ship' | 'cancel') => {
      const res = await apiPost(`/inventory/transfers/${id}/${action}/`, undefined)
      return parseJson<TransferDetail>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory', 'transfers'] })
      queryClient.invalidateQueries({ queryKey: ['inventory', 'transfers', id] })
      setActionError('')
    },
    onError: (err: unknown) => {
      setActionError(err instanceof Error ? err.message : 'Error en la acción')
    },
  })

  const formatDate = (value: string | null) => {
    if (!value) return '—'
    try {
      return new Date(value).toLocaleString('es-MX', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    } catch {
      return value
    }
  }

  const formatCost = (value: string) => {
    const n = parseFloat(value)
    if (Number.isNaN(n)) return value
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)
  }

  if (!id) {
    navigate('/inventory/transfers', { replace: true })
    return null
  }

  if (isLoading || error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        {isLoading && <p className="text-gray-500">Cargando transferencia…</p>}
        {error && (
          <p className="text-red-600">
            {error instanceof Error ? error.message : 'Error al cargar'}
          </p>
        )}
      </div>
    )
  }

  if (!transfer) return null

  const canApprove = transfer.status === 'pending'
  const canShip = transfer.status === 'approved'
  const canReceive = transfer.status === 'in_transit'
  const canCancel =
    transfer.status === 'pending' ||
    transfer.status === 'approved' ||
    transfer.status === 'in_transit'
  const isFinal = transfer.status === 'completed' || transfer.status === 'cancelled'

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <a
            href="/inventory/transfers"
            onClick={(e) => {
              e.preventDefault()
              navigate('/inventory/transfers')
            }}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            ← Transferencias
          </a>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            {transfer.transfer_number}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {transfer.from_branch_name} → {transfer.to_branch_name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded px-3 py-1 text-sm font-medium ${
              transfer.status === 'completed'
                ? 'bg-green-100 text-green-800'
                : transfer.status === 'cancelled'
                  ? 'bg-gray-200 text-gray-700'
                  : transfer.status === 'in_transit'
                    ? 'bg-blue-100 text-blue-800'
                    : transfer.status === 'approved'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-gray-100 text-gray-800'
            }`}
          >
            {STATUS_LABELS[transfer.status] ?? transfer.status}
          </span>
          {!isFinal && (
            <>
              {canApprove && (
                <button
                  type="button"
                  onClick={() => actionMutation.mutate('approve')}
                  disabled={actionMutation.isPending}
                  className="rounded border border-green-600 bg-white px-3 py-2 text-sm font-medium text-green-700 shadow-sm hover:bg-green-50 disabled:opacity-50"
                >
                  Aprobar
                </button>
              )}
              {canShip && (
                <button
                  type="button"
                  onClick={() => actionMutation.mutate('ship')}
                  disabled={actionMutation.isPending}
                  className="rounded border border-blue-600 bg-white px-3 py-2 text-sm font-medium text-blue-700 shadow-sm hover:bg-blue-50 disabled:opacity-50"
                >
                  Enviar (en tránsito)
                </button>
              )}
              {canReceive && (
                <button
                  type="button"
                  onClick={() => setShowReceiveModal(true)}
                  className="rounded border border-transparent bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
                >
                  Completar recepción
                </button>
              )}
              {canCancel && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('¿Cancelar esta transferencia?')) {
                      actionMutation.mutate('cancel')
                    }
                  }}
                  disabled={actionMutation.isPending}
                  className="rounded border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-700 shadow-sm hover:bg-red-50 disabled:opacity-50"
                >
                  Cancelar
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {actionError && (
        <div className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </div>
      )}

      <div className="space-y-6">
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Resumen</h2>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-gray-500">Aprobada</dt>
              <dd className="text-gray-900">{formatDate(transfer.approved_date)}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Enviada</dt>
              <dd className="text-gray-900">{formatDate(transfer.shipped_date)}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Recibida</dt>
              <dd className="text-gray-900">{formatDate(transfer.received_date)}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Total items</dt>
              <dd className="text-gray-900">{transfer.total_items}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Costo total</dt>
              <dd className="text-gray-900">{formatCost(transfer.total_cost)}</dd>
            </div>
          </dl>
          {transfer.reason && (
            <p className="mt-3 text-sm text-gray-600">
              <span className="font-medium">Motivo:</span> {transfer.reason}
            </p>
          )}
          {transfer.notes && (
            <p className="mt-1 text-sm text-gray-600">
              <span className="font-medium">Notas:</span> {transfer.notes}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
          <h2 className="px-4 py-3 text-lg font-semibold text-gray-900 border-b border-gray-200">
            Productos
          </h2>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Producto
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Pedido
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Enviado
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Recibido
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Costo
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {transfer.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900">{item.product_name}</span>
                    <span className="ml-1 text-sm text-gray-500">{item.product_sku}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-900">
                    {item.quantity_requested}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-600">
                    {item.quantity_shipped ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-600">
                    {item.quantity_received ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-900">
                    {item.total_cost ? formatCost(item.total_cost) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showReceiveModal && transfer && (
        <TransferReceiveModal
          transfer={transfer}
          onClose={() => setShowReceiveModal(false)}
          onSuccess={() => setShowReceiveModal(false)}
        />
      )}
    </div>
  )
}
