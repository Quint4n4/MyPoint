import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  ProductDetail,
  ProductCreatePayload,
  ProductType,
  UnitOfMeasure,
} from '../../types/products'
import { PRODUCT_TYPES, UNIT_OF_MEASURE } from '../../types/products'

const schema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  sku: z.string().optional().or(z.literal('')),
  barcode: z.string().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  category: z.string().optional().or(z.literal('')),
  product_type: z.enum(PRODUCT_TYPES as unknown as [string, ...string[]]),
  base_price: z.string().min(1, 'Precio base requerido').refine((v) => !Number.isNaN(parseFloat(v)) && parseFloat(v) >= 0, 'Precio inválido'),
  cost_price: z.string().optional().or(z.literal('')),
  compare_at_price: z.string().optional().or(z.literal('')),
  tax_rate: z.string().optional().or(z.literal('')),
  tax_included: z.boolean().optional(),
  requires_inventory: z.boolean().optional(),
  unit_of_measure: z.enum(UNIT_OF_MEASURE as unknown as [string, ...string[]]),
  min_stock_level: z.coerce.number().min(0).optional(),
  max_stock_level: z.coerce.number().min(0).optional().nullable(),
  reorder_point: z.coerce.number().min(0).optional().nullable(),
  is_serialized: z.boolean().optional(),
  has_expiry_date: z.boolean().optional(),
  track_batches: z.boolean().optional(),
  primary_image_url: z.string().url().optional().or(z.literal('')),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
})

type FormData = z.infer<typeof schema>

interface ProductFormProps {
  mode: 'create' | 'edit'
  initialProduct?: ProductDetail
  categoryOptions: { id: string; name: string }[]
  onSubmit: (data: ProductCreatePayload) => Promise<void> | void
  onCancel: () => void
  loading?: boolean
  errorMessage?: string
}

function toPayload(data: FormData): ProductCreatePayload {
  return {
    name: data.name,
    sku: data.sku?.trim() || undefined,
    barcode: data.barcode?.trim() || undefined,
    description: data.description?.trim() || undefined,
    category: data.category?.trim() || null,
    product_type: data.product_type as ProductType,
    base_price: data.base_price,
    cost_price: data.cost_price ? parseFloat(data.cost_price) : null,
    compare_at_price: data.compare_at_price ? parseFloat(data.compare_at_price) : null,
    tax_rate: data.tax_rate ? parseFloat(data.tax_rate) : 0,
    tax_included: data.tax_included ?? true,
    requires_inventory: data.requires_inventory ?? true,
    unit_of_measure: data.unit_of_measure as UnitOfMeasure,
    min_stock_level: data.min_stock_level ?? 0,
    max_stock_level: data.max_stock_level ?? null,
    reorder_point: data.reorder_point ?? null,
    is_serialized: data.is_serialized ?? false,
    has_expiry_date: data.has_expiry_date ?? false,
    track_batches: data.track_batches ?? false,
    primary_image_url: data.primary_image_url?.trim() || undefined,
    is_active: data.is_active ?? true,
    is_featured: data.is_featured ?? false,
  }
}

export function ProductForm({
  mode,
  initialProduct,
  categoryOptions,
  onSubmit,
  onCancel,
  loading = false,
  errorMessage,
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialProduct?.name ?? '',
      sku: initialProduct?.sku ?? '',
      barcode: initialProduct?.barcode ?? '',
      description: initialProduct?.description ?? '',
      category: initialProduct?.category ?? '',
      product_type: initialProduct?.product_type ?? 'physical',
      base_price: initialProduct?.base_price ?? '',
      cost_price: initialProduct?.cost_price ?? '',
      compare_at_price: initialProduct?.compare_at_price ?? '',
      tax_rate: initialProduct?.tax_rate ?? '0',
      tax_included: initialProduct?.tax_included ?? true,
      requires_inventory: initialProduct?.requires_inventory ?? true,
      unit_of_measure: initialProduct?.unit_of_measure ?? 'unit',
      min_stock_level: initialProduct?.min_stock_level ?? 0,
      max_stock_level: initialProduct?.max_stock_level ?? null,
      reorder_point: initialProduct?.reorder_point ?? null,
      is_serialized: initialProduct?.is_serialized ?? false,
      has_expiry_date: initialProduct?.has_expiry_date ?? false,
      track_batches: initialProduct?.track_batches ?? false,
      primary_image_url: initialProduct?.primary_image_url ?? '',
      is_active: initialProduct?.is_active ?? true,
      is_featured: initialProduct?.is_featured ?? false,
    },
  })

  useEffect(() => {
    if (initialProduct) {
      reset({
        name: initialProduct.name,
        sku: initialProduct.sku,
        barcode: initialProduct.barcode ?? '',
        description: initialProduct.description ?? '',
        category: initialProduct.category ?? '',
        product_type: initialProduct.product_type,
        base_price: initialProduct.base_price,
        cost_price: initialProduct.cost_price ?? '',
        compare_at_price: initialProduct.compare_at_price ?? '',
        tax_rate: initialProduct.tax_rate ?? '0',
        tax_included: initialProduct.tax_included ?? true,
        requires_inventory: initialProduct.requires_inventory ?? true,
        unit_of_measure: initialProduct.unit_of_measure,
        min_stock_level: initialProduct.min_stock_level ?? 0,
        max_stock_level: initialProduct.max_stock_level ?? null,
        reorder_point: initialProduct.reorder_point ?? null,
        is_serialized: initialProduct.is_serialized ?? false,
        has_expiry_date: initialProduct.has_expiry_date ?? false,
        track_batches: initialProduct.track_batches ?? false,
        primary_image_url: initialProduct.primary_image_url ?? '',
        is_active: initialProduct.is_active ?? true,
        is_featured: initialProduct.is_featured ?? false,
      })
    }
  }, [initialProduct, reset])

  return (
    <form onSubmit={handleSubmit((data) => onSubmit(toPayload(data)))} className="space-y-6">
      {errorMessage && (
        <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage}</div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700">Nombre *</label>
          <input
            {...register('name')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">SKU</label>
          <input
            {...register('sku')}
            placeholder="Opcional, se genera automático"
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          {mode === 'create' && (
            <p className="mt-1 text-xs text-gray-500">Dejar vacío para generar automáticamente</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Código de barras</label>
          <input
            {...register('barcode')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700">Descripción</label>
          <textarea
            {...register('description')}
            rows={3}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Categoría</label>
          <select
            {...register('category')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Sin categoría</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Tipo</label>
          <select
            {...register('product_type')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          >
            {PRODUCT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'physical' ? 'Físico' : t === 'service' ? 'Servicio' : 'Digital'}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Precio base *</label>
          <input
            {...register('base_price')}
            type="text"
            inputMode="decimal"
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          {errors.base_price && (
            <p className="mt-1 text-sm text-red-600">{errors.base_price.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Costo</label>
          <input
            {...register('cost_price')}
            type="text"
            inputMode="decimal"
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Precio comparación</label>
          <input
            {...register('compare_at_price')}
            type="text"
            inputMode="decimal"
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">% Impuesto</label>
          <input
            {...register('tax_rate')}
            type="text"
            inputMode="decimal"
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2 pt-8">
          <input
            type="checkbox"
            {...register('tax_included')}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label className="text-sm text-gray-700">Impuesto incluido en precio</label>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Unidad de medida</label>
          <select
            {...register('unit_of_measure')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          >
            {UNIT_OF_MEASURE.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2 pt-8">
          <input
            type="checkbox"
            {...register('requires_inventory')}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label className="text-sm text-gray-700">Requiere inventario</label>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Stock mínimo</label>
          <input
            type="number"
            min={0}
            {...register('min_stock_level')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Stock máximo</label>
          <input
            type="number"
            min={0}
            {...register('max_stock_level')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Punto de reorden</label>
          <input
            type="number"
            min={0}
            {...register('reorder_point')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2 pt-8">
          <input
            type="checkbox"
            {...register('is_serialized')}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label className="text-sm text-gray-700">Es serializado</label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            {...register('has_expiry_date')}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label className="text-sm text-gray-700">Tiene fecha de vencimiento</label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            {...register('track_batches')}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label className="text-sm text-gray-700">Rastrear lotes</label>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700">URL imagen principal</label>
          <input
            {...register('primary_image_url')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          {errors.primary_image_url && (
            <p className="mt-1 text-sm text-red-600">{errors.primary_image_url.message}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            {...register('is_active')}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label className="text-sm text-gray-700">Activo</label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            {...register('is_featured')}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label className="text-sm text-gray-700">Destacado</label>
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-gray-200 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="rounded border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? 'Guardando…' : mode === 'create' ? 'Crear producto' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}
