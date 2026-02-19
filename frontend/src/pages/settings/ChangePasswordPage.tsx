import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { apiPut, parseJson } from '../../lib/api/client'

const schema = z
  .object({
    old_password: z.string().min(1, 'Ingresa tu contraseña actual'),
    new_password: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .regex(/[A-Z]/, 'Al menos una mayúscula')
      .regex(/[a-z]/, 'Al menos una minúscula')
      .regex(/\d/, 'Al menos un número'),
    new_password_confirm: z.string(),
  })
  .refine((data) => data.new_password === data.new_password_confirm, {
    message: 'Las contraseñas no coinciden',
    path: ['new_password_confirm'],
  })

type FormData = z.infer<typeof schema>

function passwordStrength(pwd: string): 'weak' | 'medium' | 'strong' {
  if (!pwd.length) return 'weak'
  let score = 0
  if (pwd.length >= 8) score++
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++
  if (/\d/.test(pwd)) score++
  if (/[^A-Za-z0-9]/.test(pwd)) score++
  if (pwd.length >= 12) score++
  if (score <= 2) return 'weak'
  if (score <= 4) return 'medium'
  return 'strong'
}

export function ChangePasswordPage() {
  const [showOld, setShowOld] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [success, setSuccess] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { old_password: '', new_password: '', new_password_confirm: '' },
  })

  const newPassword = watch('new_password')
  const strength = passwordStrength(newPassword ?? '')

  const onSubmit = async (data: FormData) => {
    setSubmitError('')
    try {
      const res = await apiPut('/auth/change-password/', {
        old_password: data.old_password,
        new_password: data.new_password,
      })
      await parseJson<{ message: string }>(res)
      setSuccess(true)
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Error al cambiar la contraseña')
    }
  }

  if (success) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-800 font-medium">Contraseña actualizada correctamente.</p>
          <p className="text-green-700 text-sm mt-1">
            Tus otras sesiones se cerrarán; solo esta permanecerá activa.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Cambiar contraseña</h1>

      {submitError && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded text-sm" role="alert">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña actual</label>
          <div className="relative">
            <input
              type={showOld ? 'text' : 'password'}
              autoComplete="current-password"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10"
              {...register('old_password')}
            />
            <button
              type="button"
              onClick={() => setShowOld((s) => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 text-sm"
            >
              {showOld ? 'Ocultar' : 'Ver'}
            </button>
          </div>
          {errors.old_password && (
            <p className="mt-1 text-sm text-red-600">{errors.old_password.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nueva contraseña</label>
          <div className="relative">
            <input
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10"
              {...register('new_password')}
            />
            <button
              type="button"
              onClick={() => setShowNew((s) => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 text-sm"
            >
              {showNew ? 'Ocultar' : 'Ver'}
            </button>
          </div>
          {newPassword && (
            <p className="mt-1 text-sm">
              Fortaleza:{' '}
              <span
                className={
                  strength === 'weak'
                    ? 'text-red-600'
                    : strength === 'medium'
                      ? 'text-amber-600'
                      : 'text-green-600'
                }
              >
                {strength === 'weak' ? 'Débil' : strength === 'medium' ? 'Media' : 'Fuerte'}
              </span>
            </p>
          )}
          {errors.new_password && (
            <p className="mt-1 text-sm text-red-600">{errors.new_password.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Confirmar nueva contraseña
          </label>
          <input
            type="password"
            autoComplete="new-password"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            {...register('new_password_confirm')}
          />
          {errors.new_password_confirm && (
            <p className="mt-1 text-sm text-red-600">{errors.new_password_confirm.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="py-2 px-4 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Guardando...' : 'Cambiar contraseña'}
        </button>
      </form>
    </div>
  )
}
