import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPut, parseJson } from '../../lib/api/client'
import type { TenantConfiguration } from '../../types/tenantConfig'

export function TenantGeneralSettingsPage() {
  const queryClient = useQueryClient()

  const configQuery = useQuery({
    queryKey: ['tenant-config'],
    queryFn: async () => {
      const res = await apiGet('/branches/config/')
      return parseJson<TenantConfiguration>(res)
    },
  })

  const mutation = useMutation({
    mutationFn: async (payload: Partial<TenantConfiguration>) => {
      const res = await apiPut('/branches/config/', payload)
      return parseJson<TenantConfiguration>(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-config'] })
    },
  })

  const config = configQuery.data

  const handleChange =
    (field: keyof TenantConfiguration) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      if (!config) return
      const value =
        e.target.type === 'checkbox'
          ? (e.target as HTMLInputElement).checked
          : e.target.value
      mutation.mutate({ [field]: value } as Partial<TenantConfiguration>)
    }

  if (configQuery.isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <p className="text-gray-600">Cargando configuración del negocio...</p>
      </div>
    )
  }

  if (configQuery.error || !config) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <p className="text-red-600 text-sm">
          Error al cargar la configuración. Verifica tus permisos o inténtalo de nuevo.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-1">Configuración general</h1>
        <p className="text-gray-600 text-sm">
          Personaliza las opciones generales de tu negocio. Los cambios se guardan al instante.
        </p>
      </div>

      <section className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-800">Negocio</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Tipo de negocio
            </label>
            <select
              value={config.business_type}
              onChange={handleChange('business_type')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="retail">Retail</option>
              <option value="service">Servicios</option>
              <option value="food">Alimentos</option>
              <option value="mixed">Mixto</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Industria (opcional)
            </label>
            <input
              type="text"
              value={config.business_industry}
              onChange={handleChange('business_industry')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-800">Módulos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          {[
            ['enable_inventory', 'Inventario'],
            ['enable_customers', 'Clientes'],
            ['enable_appointments', 'Citas'],
            ['enable_recipes', 'Recetas'],
            ['enable_serial_numbers', 'Números de serie'],
            ['enable_expiry_dates', 'Fechas de caducidad'],
            ['enable_batch_tracking', 'Lotes'],
            ['enable_multi_currency', 'Multi-moneda'],
          ].map(([field, label]) => (
            <label key={field} className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={config[field as keyof TenantConfiguration] as boolean}
                onChange={handleChange(field as keyof TenantConfiguration)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-800">Impuestos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Tasa de impuesto por defecto (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={99.99}
              value={config.default_tax_rate}
              onChange={handleChange('default_tax_rate')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex items-center gap-2 mt-5 sm:mt-0">
            <input
              id="tax_included"
              type="checkbox"
              checked={config.tax_included_in_price}
              onChange={handleChange('tax_included_in_price')}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="tax_included" className="text-sm text-gray-700">
              Los precios incluyen impuestos
            </label>
          </div>
        </div>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-800">Moneda y formato</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Moneda (ISO)</label>
            <input
              type="text"
              maxLength={3}
              value={config.currency}
              onChange={handleChange('currency')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Formato de fecha
            </label>
            <select
              value={config.date_format}
              onChange={handleChange('date_format')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Formato de hora
            </label>
            <select
              value={config.time_format}
              onChange={handleChange('time_format')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="HH:mm">24 horas (HH:mm)</option>
              <option value="hh:mm A">12 horas (hh:mm AM/PM)</option>
            </select>
          </div>
        </div>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-800">Tickets</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Encabezado del ticket
            </label>
            <textarea
              rows={3}
              value={config.ticket_header}
              onChange={handleChange('ticket_header')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Pie de página del ticket
            </label>
            <textarea
              rows={3}
              value={config.ticket_footer}
              onChange={handleChange('ticket_footer')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={config.print_ticket_automatically}
            onChange={handleChange('print_ticket_automatically')}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Imprimir ticket automáticamente después de cada venta</span>
        </label>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-800">Inventario</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Umbral de stock bajo
            </label>
            <input
              type="number"
              min={0}
              value={config.low_stock_threshold}
              onChange={handleChange('low_stock_threshold')}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex items-center gap-2 mt-5 sm:mt-0">
            <input
              id="negative_inventory"
              type="checkbox"
              checked={config.enable_negative_inventory}
              onChange={handleChange('enable_negative_inventory')}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="negative_inventory" className="text-sm text-gray-700">
              Permitir inventario negativo
            </label>
          </div>
        </div>
      </section>
    </div>
  )
}

