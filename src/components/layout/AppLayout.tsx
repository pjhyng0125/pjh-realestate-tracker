import { Suspense } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { LoadingBlock } from '../ui/QueryState'

const NAV_ITEMS = [
  { to: '/', label: '지역', end: true },
  { to: '/stats', label: '통계', end: false },
] as const

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-disabled bg-polar/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Link to="/" className="text-lg font-extrabold tracking-tight">
            서울 실거래가
          </Link>
          <nav aria-label="주요 메뉴" className="hidden gap-8 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive: active }) =>
                  `border-b-2 py-5 text-button font-semibold ${active ? 'border-midnight text-midnight' : 'border-transparent text-steel hover:text-midnight'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-32 md:px-8 md:pt-12 md:pb-16">
        <Suspense fallback={<LoadingBlock height="large" />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="bg-midnight-deep px-4 pt-8 pb-28 text-xs leading-relaxed text-outline md:px-8 md:pb-8">
        <div className="mx-auto max-w-6xl space-y-1">
          <p>국토교통부 아파트 매매 실거래가 공개 자료를 매일 수집해 제공합니다.</p>
          <p>실거래는 계약 후 30일 이내에 신고되므로 최근 거래는 반영이 늦을 수 있습니다. 참고용 정보입니다.</p>
        </div>
      </footer>

      {/* 모바일 하단 탭 */}
      <nav
        aria-label="주요 메뉴"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 border-t border-disabled bg-polar pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive: active }) =>
              `flex h-16 items-center justify-center text-button font-bold ${active ? 'text-midnight' : 'text-outline'}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <ScrollRestoration />
    </div>
  )
}
