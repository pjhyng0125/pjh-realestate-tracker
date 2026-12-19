import { createBrowserRouter } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { RouteError } from './components/layout/RouteError'
import { ComplexPage, HomePage, NotFoundPage, RegionPage, StatsPage } from './pages/lazyPages'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'regions/:lawdCode', element: <RegionPage /> },
      { path: 'complexes/:aptSeq', element: <ComplexPage /> },
      { path: 'stats', element: <StatsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
