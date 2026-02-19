import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Branch } from '../../types/branches'

const schema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  code: z.string().min(1, 'Código requerido'),
  email: z
    .string()
    .email('Correo inválido')
    .optional()
    .or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  address: z.string().min(1, 'Dirección requerida'),
  city: z.string().optional().or(z.literal('')),
  state: z.string().optional().or(z.literal('')),
  country: z.string().min(2, 'Código de país').max(2, 'Código de país'),
  is_main: z.boolean().optional(),
})

type FormData = z.infer<typeof schema>

interface BranchFormProps {
  mode: 'create' | 'edit'
  initialBranch?: Branch
  onSubmit: (data: FormData) => Promise<void> | void
  onCancel: () => void
  loading?: boolean
  errorMessage?: string
}

export function BranchForm({
  mode,
  initialBranch,
  onSubmit,
  onCancel,
  loading = false,
  errorMessage,
}: BranchFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialBranch?.name ?? '',
      code: initialBranch?.code ?? '',
      email: initialBranch?.email ?? '',
      phone: initialBranch?.phone ?? '',
      address: initialBranch?.address ?? '',
      city: initialBranch?.city ?? '',
      state: initialBranch?.state ?? '',
      country: initialBranch?.country ?? 'MX',
      is_main: initialBranch?.is_main ?? false,
    },
  })

  useEffect(() => {
    if (initialBranch) {
      reset({
        name: initialBranch.name,
        code: initialBranch.code,
        email: initialBranch.email ?? '',
        phone: initialBranch.phone ?? '',
        address: initialBranch.address,
        city: initialBranch.city ?? '',
        state: initialBranch.state ?? '',
        country: initialBranch.country ?? 'MX',
        is_main: initialBranch.is_main,
      })
    }
  }, [initialBranch, reset])

  const submit = async (data: FormData) => {
    await onSubmit({
      ...data,
      email: data.email || undefined,
      phone: data.phone || undefined,
      city: data.city || undefined,
      state: data.state || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      {errorMessage && (
        <div className="p-3 bg-red-50 text-red-700 rounded text-sm" role="alert">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('name')}
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Código</label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('code')}
          />
          {errors.code && <p className="mt-1 text-sm text-red-600">{errors.code.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Correo</label>
          <input
            type="email"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('email')}
          />
          {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
          <input
            type="tel"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('phone')}
          />
          {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
        <textarea
          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          rows={2}
          {...register('address')}
        />
        {errors.address && <p className="mt-1 text-sm text-red-600">{errors.address.message}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Ciudad</label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('city')}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('state')}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">País (ISO)</label>
          <input
            type="text"
            maxLength={2}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase"
            {...register('country')}
          />
          {errors.country && (
            <p className="mt-1 text-sm text-red-600">{errors.country.message}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          id="is_main"
          type="checkbox"
          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          {...register('is_main')}
        />
        <label htmlFor="is_main" className="text-sm text-gray-700">
          Marcar como sucursal principal
        </label>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <button
          type="button"
          className="px-4 py-2 border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50"
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Guardando...' : mode === 'create' ? 'Crear sucursal' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  )
}

