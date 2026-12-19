import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <title>페이지를 찾을 수 없습니다 · 서울 실거래가</title>
      <p className="text-display font-extrabold">404</p>
      <h1 className="mt-4 text-xl font-bold">페이지를 찾을 수 없습니다</h1>
      <Link to="/" className="mt-8 inline-block bg-midnight px-6 py-4 text-button font-bold text-polar hover:bg-slate">
        전체 지역으로
      </Link>
    </div>
  )
}
