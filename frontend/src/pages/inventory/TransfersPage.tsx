import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiGet, parseJson } from '../../lib/api/client'
import type { TransferList } from '../../types/inventory'
import type { Branch } from '../../types/branches'
import { TRANSFER_STATUSES } from '../../types/inventory'

function normalizeTransfers(
  json: TransferList[] | { results: TransferList[] }
): TransferList[] {
  return Array.isArray(json) ? json : json.results ?? []
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  approved: 'Aprobada',
  in_transit: 'En tránsito',
  completed: 'Completada',
  cancelled: 'Cancelada',
}

export function TransfersPage() {
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [branchFilter, setBranchFilter] = useState<string>('')

  const queryParams = useMemo(() => {
    const p = new URLSearchParams()
    if (statusFilter) p.set('status', statusFilter)
    if (branchFilter) p.set('branch', branchFilter)
    return p.toString()
  }, [statusFilter, branchFilter])

  const { data: transfersRaw, isLoading } = useQuery({
    queryKey: ['inventory', 'transfers', queryParams],
    queryFn: async () => {
      const url = queryParams ? `/inventory/transfers/?${queryParams}` : '/inventory/transfers/'
      const res = await apiGet(url)
      const json = await parseJson<TransferList[] | { results: TransferList[] }>(res)
      return normalizeTransfers(json)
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

  const transfers = transfersRaw ?? []

  const formatDate = (value: string) => {
    try {
      return new Date(value).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
    } catch {
      return value
    }
  }

  const formatCost = (value: string) => {
    const n = parseFloat(value)
    if (Number.isNaN(n)) return value
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Transferencias</h1>
        <div className="flex items-center gap-2">
          <Link
            to="/inventory"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            ← Inventario
          </Link>
          <Link
            to="/inventory/transfers/new"
            className="rounded border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            Nueva transferencia
          </Link>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Todos los estados</option>
          {TRANSFER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s] ?? s}
            </option>
          ))}
        </select>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Cualquier sucursal</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500">Cargando transferencias…</div>
        ) : transfers.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No hay transferencias.</div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Número
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Origen → Destino
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Estado
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Items
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Costo
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Solicitado por
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                  Fecha
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {transfers.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                    {t.transfer_number}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {t.from_branch_name} → {t.to_branch_name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        t.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : t.status === 'cancelled'
                            ? 'bg-gray-200 text-gray-700'
                            : t.status === 'in_transit'
                              ? 'bg-blue-100 text-blue-800'
                              : t.status === 'approved'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {STATUS_LABELS[t.status] ?? t.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-600">
                    {t.total_items}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-900">
                    {formatCost(t.total_cost)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                    {t.requested_by_name ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                    {formatDate(t.created_at)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      to={`/inventory/transfers/${t.id}`}
                      className="text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
