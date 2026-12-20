import type { ReactNode } from 'react'
import { useKakaoLoader } from 'react-kakao-maps-sdk'
import { ErrorMessage, LoadingBlock } from '../../ui/QueryState'

type KakaoMapGateProps = {
  height: 'medium' | 'fill'
  children: ReactNode
}

/** 카카오맵 SDK를 불러온 뒤 children을 렌더링. 키 미설정·로드 실패를 화면에 안내 */
export function KakaoMapGate({ height, children }: KakaoMapGateProps) {
  const appkey: unknown = import.meta.env.VITE_KAKAO_MAP_JS_KEY
  if (typeof appkey !== 'string' || appkey === '') {
    return <ErrorMessage error={new Error('환경변수가 설정되지 않았습니다: VITE_KAKAO_MAP_JS_KEY')} />
  }
  return (
    <KakaoLoader appkey={appkey} height={height}>
      {children}
    </KakaoLoader>
  )
}

type KakaoLoaderProps = KakaoMapGateProps & {
  appkey: string
}

function KakaoLoader({ appkey, height, children }: KakaoLoaderProps) {
  // 여러 곳에서 호출해도 SDK는 한 번만 로드됨. libraries 옵션은 호출부마다 같아야 하므로 여기서만 지정
  const [loading, error] = useKakaoLoader({ appkey, libraries: ['services'] })

  if (error) {
    return (
      <ErrorMessage
        error={new Error('카카오맵을 불러오지 못했습니다. 카카오 개발자 콘솔의 [플랫폼 > Web]에 현재 도메인이 등록되어 있는지 확인하세요.')}
      />
    )
  }
  if (loading) return <LoadingBlock height={height} label="지도를 불러오는 중" />
  return children
}
