import '@fontsource-variable/archivo'
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ApiError } from './api/client'
import { ME_KEY } from './api/hooks'
import App from './App.tsx'
import './index.css'

const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (isUnauthorized(error)) queryClient.setQueryData(ME_KEY, null)
    },
  }),
  defaultOptions: {
    queries: {
      retry: (failures, error) => !isUnauthorized(error) && failures < 1,
      // Mantém os últimos dados na tela se a nova busca falhar.
      placeholderData: (previous: unknown) => previous,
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
