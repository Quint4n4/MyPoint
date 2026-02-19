import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiPost } from '../lib/api/client'
import { useAuthStore } from '../stores/authStore'

const IDLE_MINUTES = 30
const WARNING_MINUTES = 2
const IDLE_MS = IDLE_MINUTES * 60 * 1000
const WARNING_MS = WARNING_MINUTES * 60 * 1000

export function useInactivityLogout() {
  const navigate = useNavigate()
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const accessToken = useAuthStore((s) => s.accessToken)
  const [showWarning, setShowWarning] = useState(false)
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastActivityRef = useRef(Date.now())

  const resetIdleTimer = useCallback(() => {
    if (!accessToken) return

    lastActivityRef.current = Date.now()
    setShowWarning(false)

    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current)
      warningTimerRef.current = null
    }

    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current)
    }

    idleTimerRef.current = setTimeout(() => {
      setShowWarning(true)
      warningTimerRef.current = setTimeout(async () => {
        try {
          await apiPost('/auth/logout/', undefined)
        } finally {
          clearAuth()
          navigate('/login', { replace: true, state: { message: 'Sesión cerrada por inactividad' } })
        }
      }, WARNING_MS)
    }, IDLE_MS)
  }, [clearAuth, navigate, accessToken])

  const handleExtend = useCallback(() => {
    resetIdleTimer()
  }, [resetIdleTimer])

  const handleLogout = useCallback(async () => {
    try {
      await apiPost('/auth/logout/', undefined)
    } finally {
      clearAuth()
      navigate('/login', { replace: true })
    }
  }, [clearAuth, navigate])

  useEffect(() => {
    if (!accessToken) return

    const events = ['mousemove', 'keydown', 'click', 'scroll']
    const onActivity = () => resetIdleTimer()

    events.forEach((ev) => window.addEventListener(ev, onActivity))
    resetIdleTimer()

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onActivity))
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
    }
  }, [accessToken, resetIdleTimer])

  return { showWarning, handleExtend, handleLogout }
}
