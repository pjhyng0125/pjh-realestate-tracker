import { CustomOverlayMap, Map } from 'react-kakao-maps-sdk'
import { Link } from 'react-router'
import { KakaoMapGate } from './KakaoMapGate'

type ComplexLocationMapProps = {
  aptSeq: string
  name: string
  lat: number
  lng: number
}

const LOCATION_LEVEL = 4

/** 단지 상세의 위치 미리보기. 조작은 막고, 큰 지도로 가는 링크를 둔다 */
export function ComplexLocationMap({ aptSeq, name, lat, lng }: ComplexLocationMapProps) {
  return (
    <div className="relative h-56 border border-disabled md:h-72">
      <KakaoMapGate height="fill">
        <Map center={{ lat, lng }} level={LOCATION_LEVEL} draggable={false} zoomable={false} disableDoubleClick className="h-full w-full">
          <CustomOverlayMap position={{ lat, lng }} yAnchor={1.2}>
            <span className="block bg-midnight px-3 py-2 text-xs leading-none font-bold whitespace-nowrap text-polar shadow-md">{name}</span>
          </CustomOverlayMap>
        </Map>
      </KakaoMapGate>
      <Link
        to={`/map?apt=${encodeURIComponent(aptSeq)}`}
        className="absolute right-2 bottom-2 z-10 bg-polar px-4 py-2 text-button font-bold shadow-md hover:bg-surface"
      >
        주변 시세 지도로 보기 →
      </Link>
    </div>
  )
}
