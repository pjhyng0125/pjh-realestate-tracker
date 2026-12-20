# pjh-realestate-tracker

서울 아파트 매매 실거래가를 조회하고 단지별 가격 흐름을 추적하는 모바일 우선 웹앱입니다.

**배포:** https://pjh-realestate-tracker.vercel.app

> 실거래가는 계약 후 30일 이내에 신고되므로 최근 거래일수록 데이터가 늦게 반영됩니다. 매일 한 번 최근 3개월치를 다시 수집해 늦은 신고와 해제(취소) 거래를 반영합니다.

## 진행 상황

| 단계 | 내용 | 상태 |
|---|---|---|
| Phase 1 | 실거래가 수집 파이프라인 (국토부 → Supabase, 매일 자동) | ✅ 완료 |
| | 지역별 실거래가·통계 화면, 단지 상세 | ✅ 완료 |
| | 카카오맵(단지별 최근 거래가·직전 대비 변동), 지하철역·지역·단지 검색 | ✅ 완료 |
| Phase 2 | 즐겨찾기, 가격 변동 알림(알림톡·이메일), 단지 비교 | ⏳ |
| Phase 3 | Google 로그인, PWA, 다크 모드, 공유 | ⏳ |

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router v7 |
| 상태 관리 | TanStack Query, Zustand |
| 스타일 | Tailwind CSS v4 + CSS Variables 디자인 토큰 |
| 차트·지도 | Recharts, 카카오맵 (`react-kakao-maps-sdk`) |
| API | Vercel Functions (Web 표준 `Request`/`Response`), Vercel Cron |
| DB | Supabase (Postgres, RLS) |
| 검증 | Zod |
| 배포 | GitHub `main` → Vercel Production, PR → Preview |

## 구조

```
[Vercel Cron · 매일 03시대 KST]
   └─ api/cron/collect.ts
        ├─ 국토부 실거래가 API   서울 25개 구 × 최근 3개월
        ├─ 카카오 로컬 API      신규 단지 주소 → 좌표
        └─ Supabase upsert     service_role 키 (서버 전용)

[브라우저]
   └─ Supabase 읽기 전용 조회   publishable 키 + RLS (select만 허용)
```

- 클라이언트는 국토부 API를 직접 호출하지 않습니다. 서비스키는 서버에만 있습니다.
- 쓰기는 크론만 할 수 있습니다. 공개 키로는 DB에 쓸 수 없도록 RLS와 GRANT로 막았습니다.

### 데이터 수집 방식

- **중복 없는 반복 수집**: 국토부 데이터에는 거래 고유 ID가 없습니다. 그래서 `(단지, 계약일, 전용면적, 층, 금액, 동)` 조합을 유니크 키로 삼아 upsert합니다. 같은 기간을 매일 다시 수집해도 행이 늘지 않습니다.
- **해제 거래 반영**: 해제된 거래는 같은 키로 다시 들어오므로 `canceled` 값만 갱신됩니다. 해제 후 같은 조건으로 재신고된 경우에는 정상 거래를 남깁니다.
- **부분 실패 허용**: 구·월 단위로 따로 처리합니다. 한 구가 실패해도 나머지는 계속 진행하고, 결과는 `collect_runs` 테이블에 기록합니다.
- **지오코딩**: 도로명 주소로 먼저 찾고, 없으면 지번 주소로 찾습니다. 찾지 못한 단지는 7일 뒤 다시 시도합니다. 함수 실행 한도(300초) 안에 끝나도록 마감 시각을 두고, 남은 단지는 다음 실행에서 이어서 처리합니다.
- **응답 정규화**: 국토부 응답의 형식 차이(1건일 때 객체, 0건일 때 빈 문자열, 숫자·문자열 혼재)를 Zod 스키마에서 처리합니다.

### DB 스키마

| 테이블/뷰 | 내용 |
|---|---|
| `complexes` | 단지 (국토부 `aptSeq` 기준, 좌표 포함) |
| `trades` | 매매 거래 (금액은 만원 단위, 해제 여부) |
| `collect_runs` | 수집 로그 (클라이언트 비공개) |
| `complex_summaries` | 단지별 최근 거래와 같은 면적 직전 거래 (지도 가격 변동 표시, 해제 거래 제외) |
| `district_monthly_stats` | 구 × 계약월 거래량·평균가·중위가·㎡당 가격 (통계 화면) |

전체 정의는 [`supabase/schema.sql`](supabase/schema.sql)에 있습니다.

## 로컬 실행

### 준비물

- Node.js 24 이상
- API 키
  - [공공데이터포털](https://www.data.go.kr) "국토교통부 아파트 매매 실거래가 상세 자료" 활용 신청
  - [Kakao Developers](https://developers.kakao.com) JavaScript 키(지도), REST API 키(지오코딩)
  - [Supabase](https://supabase.com) 프로젝트

### 설치

```bash
npm install
cp .env.example .env.local   # 값 채우기
```

| 변수 | 용도 | 노출 범위 |
|---|---|---|
| `MOLIT_API_KEY`, `MOLIT_API_BASE` | 국토부 API | 서버 |
| `KAKAO_REST_KEY` | 카카오 지오코딩 | 서버 |
| `VITE_KAKAO_MAP_JS_KEY` | 카카오맵 | 공개 |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Supabase 읽기 (publishable 키) | 공개 |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 쓰기 (secret 키) | 서버 |
| `CRON_SECRET` | 크론 엔드포인트 인증 | 서버 |

서버 전용 키에는 `VITE_` 접두사를 붙이지 마세요. 붙이면 브라우저 번들에 포함됩니다.

### DB 초기화

Supabase SQL Editor에서 [`supabase/schema.sql`](supabase/schema.sql)을 실행합니다. 다시 실행해도 안전합니다.

### 명령어

```bash
npm run dev            # 개발 서버 (프론트)
vercel dev             # 프론트 + /api 함수 (Vercel CLI 필요)
npm run collect:local  # 수집 크론을 로컬에서 1회 실행
npm run build          # 타입 체크 + 빌드
npm run lint           # oxlint
```

## 디렉토리

```
api/
  cron/collect.ts      # 수집 크론 엔드포인트
  _lib/                # 국토부·카카오 클라이언트, Supabase admin, 수집 로직
scripts/               # 로컬 실행 스크립트
src/
  constants/           # 서울 구 코드 등
  components/          # ui / layout / features (프론트 작업 시 추가)
  hooks/ lib/ stores/ types/ styles/
supabase/schema.sql
vercel.json            # 크론 일정, 함수 설정
```

## 데이터 출처

- 실거래가: [국토교통부 실거래가 공개시스템](https://rt.molit.go.kr) (공공데이터포털 Open API)
- 지도·좌표: 카카오맵, 카카오 로컬 API

호가 정보는 공식 API가 없어 제공하지 않습니다. 네이버 부동산 검색 링크만 연결할 예정이며, 다른 서비스의 데이터를 크롤링하지 않습니다.

이 서비스의 정보는 참고용입니다. 실제 거래 전에는 국토교통부 실거래가 공개시스템에서 원본을 확인하세요.
