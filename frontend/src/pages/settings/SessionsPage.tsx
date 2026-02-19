import { useEffect, useState } from 'react'
import { apiDelete, apiGet, parseJson } from '../../lib/api/client'
import type { UserSession } from '../../types/auth'

interface SessionsResponse {
  results?: UserSession[]
}

export function SessionsPage() {
  const [sessions, setSessions] = useState<UserSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null)

  const loadSessions = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet('/auth/sessions/')
      const data = await parseJson<UserSession[] | SessionsResponse>(res)
      const list = Array.isArray(data) ? data : (data as SessionsResponse).results ?? []
      setSessions(list)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar sesiones')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSessions()
  }, [])

  const handleRevoke = async (sessionId: string) => {
    setConfirmRevoke(null)
    setRevokingId(sessionId)
    setError('')
    try {
      const res = await apiDelete(`/auth/sessions/${sessionId}/`)
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      } else {
        const err = await res.json().catch(() => ({}))
        setError((err as { error?: string }).error ?? 'Error al cerrar sesión')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cerrar sesión')
    } finally {
      setRevokingId(null)
    }
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('es-MX')
    } catch {
      return dateStr
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Sesiones activas</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded text-sm" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-600">Cargando sesiones...</p>
      ) : (
        <ul className="space-y-4">
          {sessions.length === 0 ? (
            <li className="text-gray-600">No hay otras sesiones activas.</li>
          ) : (
            sessions.map((session) => (
              <li
                key={session.id}
                className="bg-white border border-gray-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="text-sm">
                  <p className="font-medium text-gray-800">
                    {session.ip_address ?? 'IP desconocida'} · {formatDate(session.created_at)}
                  </p>
                  <p className="text-gray-600 truncate max-w-md">{session.user_agent}</p>
                </div>
                {confirmRevoke === session.id ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">¿Cerrar esta sesión?</span>
                    <button
                      type="button"
                      onClick={() => handleRevoke(session.id)}
                      disabled={revokingId !== null}
                      className="py-1 px-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 disabled:opacity-50"
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRevoke(null)}
                      className="py-1 px-2 border border-gray-300 text-sm rounded hover:bg-gray-50"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRevoke(session.id)}
                    disabled={revokingId !== null}
                    className="py-1 px-3 text-sm text-red-600 border border-red-300 rounded hover:bg-red-50 disabled:opacity-50"
                  >
                    Cerrar sesión
                  </button>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
