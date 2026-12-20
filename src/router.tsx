import { createBrowserRouter } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { RouteError } from './components/layout/RouteError'
import type { RouteHandle } from './components/layout/routeHandle'
import { ComplexPage, HomePage, MapPage, NotFoundPage, RegionPage, StatsPage } from './pages/lazyPages'

const FULL_BLEED: RouteHandle = { fullBleed: true }

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'regions/:lawdCode', element: <RegionPage /> },
      { path: 'complexes/:aptSeq', element: <ComplexPage /> },
      { path: 'map', element: <MapPage />, handle: FULL_BLEED },
      { path: 'stats', element: <StatsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
