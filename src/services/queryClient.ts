import { QueryClient } from '@tanstack/react-query'

// One client for the app, in its own module so query options can read what another query already holds.
export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})
