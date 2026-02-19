import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { RoleListItem } from '../../types/roles'
import type { Branch } from '../../types/branches'

const schema = z.object({
  first_name: z.string().min(1, 'Nombre requerido'),
  last_name: z.string().min(1, 'Apellido requerido'),
  email: z.string().email('Correo inválido'),
  phone: z.string().optional().or(z.literal('')),
  role_id: z.string().uuid('Rol inválido').optional().or(z.literal('')),
  all_branches: z.boolean().optional(),
  branch_ids: z.array(z.string().uuid()).optional(),
})

export type UserFormData = z.infer<typeof schema>

interface UserFormProps {
  roles: RoleListItem[]
  branches: Branch[]
  onSubmit: (data: UserFormData) => Promise<void> | void
  onCancel: () => void
  loading?: boolean
  errorMessage?: string
}

export function UserForm({
  roles,
  branches,
  onSubmit,
  onCancel,
  loading = false,
  errorMessage,
}: UserFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UserFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      role_id: '',
      all_branches: true,
      branch_ids: [],
    },
  })

  const allBranches = watch('all_branches')

  useEffect(() => {
    if (allBranches) {
      setValue('branch_ids', [])
    }
  }, [allBranches, setValue])

  const submit = async (data: UserFormData) => {
    const normalized: UserFormData = {
      ...data,
      phone: data.phone || undefined,
      role_id: data.role_id || undefined,
      branch_ids: data.all_branches ? [] : data.branch_ids ?? [],
    }
    await onSubmit(normalized)
    reset()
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
            autoComplete="given-name"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('first_name')}
          />
          {errors.first_name && (
            <p className="mt-1 text-sm text-red-600">{errors.first_name.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Apellido</label>
          <input
            type="text"
            autoComplete="family-name"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('last_name')}
          />
          {errors.last_name && (
            <p className="mt-1 text-sm text-red-600">{errors.last_name.message}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Correo</label>
        <input
          type="email"
          autoComplete="email"
          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          {...register('email')}
        />
        {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
        <input
          type="tel"
          autoComplete="tel"
          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          {...register('phone')}
        />
        {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Rol inicial</label>
          <select
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            {...register('role_id')}
          >
            <option value="">Sin rol inicial</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.display_name}
              </option>
            ))}
          </select>
          {errors.role_id && <p className="mt-1 text-sm text-red-600">{errors.role_id.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Alcance de sucursales
          </label>
          <div className="flex items-center gap-2 mb-1">
            <input
              id="all_branches"
              type="checkbox"
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              {...register('all_branches')}
            />
            <label htmlFor="all_branches" className="text-sm text-gray-700">
              Todas las sucursales
            </label>
          </div>
          {!allBranches && (
            <select
              multiple
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white h-24"
              {...register('branch_ids')}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name} ({branch.code})
                </option>
              ))}
            </select>
          )}
        </div>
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
          {loading ? 'Guardando...' : 'Crear usuario'}
        </button>
      </div>
    </form>
  )
}

