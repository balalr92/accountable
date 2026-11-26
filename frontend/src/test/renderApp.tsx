import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { NewDealProvider } from '../features/deals/NewDealContext'
import { AppRoutes } from '../routes'

/** The whole app at `route`, talking to whatever mockApi has stubbed. */
export function renderApp(route: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <NewDealProvider>
          <AppRoutes />
        </NewDealProvider>
      </MemoryRouter>
      <Toaster />
    </QueryClientProvider>,
  )
}
