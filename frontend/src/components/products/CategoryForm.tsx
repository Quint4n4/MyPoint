import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { ProductCategory } from '../../types/products'

const schema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  parent: z.string().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  display_order: z.coerce.number().optional(),
  icon: z.string().optional().or(z.literal('')),
  color: z.string().optional().or(z.literal('')),
  image_url: z.string().url('URL inválida').optional().or(z.literal('')),
})

type FormData = z.infer<typeof schema>

export interface CategoryFormSubmit {
  name: string
  parent: string | null
  description?: string
  display_order?: number
  icon?: string
  color?: string
  image_url?: string
}

interface CategoryFormProps {
  mode: 'create' | 'edit'
  initialCategory?: ProductCategory
  parentOptions: { id: string; name: string }[]
  onSubmit: (data: CategoryFormSubmit) => Promise<void> | void
  onCancel: () => void
  loading?: boolean
  errorMessage?: string
}

export function CategoryForm({
  mode,
  initialCategory,
  parentOptions,
  onSubmit,
  onCancel,
  loading = false,
  errorMessage,
}: CategoryFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialCategory?.name ?? '',
      parent: initialCategory?.parent ?? '',
      description: initialCategory?.description ?? '',
      display_order: initialCategory?.display_order ?? 0,
      icon: initialCategory?.icon ?? '',
      color: initialCategory?.color ?? '',
      image_url: initialCategory?.image_url ?? '',
    },
  })

  useEffect(() => {
    if (initialCategory) {
      reset({
        name: initialCategory.name,
        parent: initialCategory.parent ?? '',
        description: initialCategory.description ?? '',
        display_order: initialCategory.display_order,
        icon: initialCategory.icon ?? '',
        color: initialCategory.color ?? '',
        image_url: initialCategory.image_url ?? '',
      })
    }
  }, [initialCategory, reset])

  const onFormSubmit = (data: FormData) => {
    return onSubmit({
      name: data.name,
      parent: data.parent && data.parent.trim() ? data.parent : null,
      description: data.description?.trim() || undefined,
      display_order: data.display_order,
      icon: data.icon?.trim() || undefined,
      color: data.color?.trim() || undefined,
      image_url: data.image_url?.trim() || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
      {errorMessage && (
        <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700">Nombre *</label>
        <input
          {...register('name')}
          className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
        {errors.name && (
          <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Categoría padre
        </label>
        <select
          {...register('parent')}
          className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">Sin padre (raíz)</option>
          {parentOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Descripción
        </label>
        <textarea
          {...register('description')}
          rows={2}
          className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Orden
          </label>
          <input
            type="number"
            {...register('display_order')}
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Color</label>
          <input
            {...register('color')}
            type="text"
            placeholder="#hex"
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Icono</label>
        <input
          {...register('icon')}
          placeholder="nombre-icono"
          className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">
          URL de imagen
        </label>
        <input
          {...register('image_url')}
          className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
        {errors.image_url && (
          <p className="mt-1 text-sm text-red-600">{errors.image_url.message}</p>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-2">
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
          {loading ? 'Guardando…' : mode === 'create' ? 'Crear' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}
