import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { setAuthCallbacks } from './lib/api/client'
import { useAuthStore } from './stores/authStore'
import App from './App'
import './index.css'

setAuthCallbacks(
  () => useAuthStore.getState().accessToken,
  (access) => useAuthStore.getState().updateAccessToken(access),
  () => {
    useAuthStore.getState().clearAuth()
    window.location.href = '/login'
  }
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
