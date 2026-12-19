# CLAUDE.md — pjh-realestate-tracker

서울 아파트 실거래가 조회·트래킹 모바일 웹앱. 모바일 우선, 반응형, PWA 지향.

> "실시간"이 아님에 유의: 실거래가는 계약 후 최대 30일 내 신고되므로 데이터에 지연이 있다. UI 문구에 "실시간" 표현 금지.

## Commands

```bash
npm run dev        # Vite 개발 서버 (프론트만)
vercel dev         # 프론트 + /api 함수 함께 실행 (Vercel CLI 필요)
npm run build      # tsc -b && vite build
npm run lint       # oxlint
```

## 기술 스택 (확정)

| 영역 | 선택 |
|------|------|
| Frontend | React 19, TypeScript, Vite, React Router v7 |
| 상태 | TanStack Query(서버), Zustand(전역 클라이언트), useState(로컬), URLSearchParams(URL) |
| 폼 | React Hook Form + Zod |
| 스타일 | Tailwind CSS v4 + CSS Variables 토큰 (`src/styles/tokens.css`). CSS Modules 사용 금지 |
| 애니메이션/차트 | Framer Motion, Recharts |
| 지도 | 카카오맵 (`react-kakao-maps-sdk`) |
| API | Vercel Functions (`/api`, Web 표준 `Request`/`Response` 핸들러) |
| DB | Supabase (Postgres) |
| 배포 | GitHub `main` → Vercel Production, PR → Preview |

## 아키텍처

```
[Vercel Cron 매일 03:00 KST = "0 18 * * *" UTC]
   → api/cron/collect.ts
       → 국토부 API (25개 구 × 최근 3개월, 신고 지연·해제 반영)
       → 신규 단지는 카카오 REST로 지오코딩
       → Supabase upsert (service_role 키, 서버 전용)

[클라이언트]
   → Supabase 읽기 전용 조회 (anon 키 + RLS select only)
   → 국토부 API 직접 호출 금지
```

### 국토부 API 메모

- Endpoint: `${MOLIT_API_BASE}/getRTMSDataSvcAptTradeDev` (개발계정. 운영계정 전환 시 경로 변경)
- 파라미터: `serviceKey`, `LAWD_CD`(구 코드 5자리), `DEAL_YMD`(YYYYMM), `pageNo`, `numOfRows`, `_type=json`
- 주의: 결과 1건이면 `items.item`이 배열이 아닌 객체 → 항상 배열로 정규화. 0건이면 `items`가 빈 문자열
- `dealAmount`는 `"378,000"` 형태의 만원 단위 문자열 → 숫자 변환
- `aptSeq`(예: `11680-4197`)가 단지 고유 ID
- `cdealType`이 `"O"`면 해제(취소)된 거래. 공백이면 정상
- 공식 거래 ID 없음 → (aptSeq, 계약일, 전용면적, 층, 금액, 동) 조합으로 유니크 키 구성
- 개발계정 일일 호출 한도 있음 (보통 10,000건)

### 호가

공식 API 없음. 네이버 부동산 검색 링크만 제공. **크롤링 금지.**

## 디렉토리 구조

```
api/                       # Vercel Functions (서버 전용, 시크릿 사용 가능)
  cron/collect.ts
  _lib/                    # 서버 공용 (molit 클라이언트, supabase admin 등)
src/
  components/{ui,layout,features}/
  hooks/
  lib/{api,utils}/
  stores/
  types/
  styles/tokens.css
  constants/
supabase/                  # schema.sql, seed
```

## 디자인 시스템

- 폰트: Pretendard (Kia Signature 사용 금지)
- 컬러: Midnight `#05141F` / Polar White `#FFFFFF` 대비, 포인트 레드 `#C5182C`는 강조에만 최소 사용
- 가격 변동: 상승 `#D32F2F`, 하락 `#1976D2`, 보합 `#697278`
- Radius: 카드·버튼 0px, 라벨 15px, 세그먼트 32px, 플로팅 50% (각진 모서리 vs 완전 원형 대비)
- Spacing 8px 기반 (4/8/16/24/32/48/64)
- 철학: Bold 타이포 + 넓은 여백, 불필요한 장식 제거
- 토큰은 `tokens.css`에 정의하고 Tailwind `@theme`으로 연결. `bg-[#xxx]` 같은 arbitrary value 지양
- 기아 로고/워드마크 사용 금지

## 개발 규칙

- 네이밍: `is*` prefix 금지(`valid`, `hasValue`, `canSubmit` 사용), 약어 금지(`button` O / `btn` X)
- 컴포넌트 PascalCase, 함수 camelCase, 상수 UPPER_SNAKE_CASE
- 파일: 컴포넌트 `PascalCase.tsx`, 유틸 `camelCase.ts`
- Props 타입은 `type XxxProps = {...}`로 별도 선언, `export function` 컴포넌트
- `any` 금지, 외부 응답은 Zod로 검증
- 프로덕션 코드에 `console.log` 금지
- 복잡한 로직은 주석으로 설명
- 에러 핸들링 꼼꼼히 (API 실패, 빈 결과, 키 미설정)

## 작업 방식

- 각 Phase 시작 시 todo 리스트 작성
- 코드 작성 전 설계 설명 후 진행
- 외부 패키지 추가 시 이유 설명
- 커밋은 작은 단위로, Conventional Commits (`feat:` `fix:` `refactor:` `style:` `docs:` `chore:`)
- PR 조건: TypeScript 에러 0, lint 통과, 빌드 성공

## 금지 사항

- 공공데이터 서비스키 등 시크릿 커밋 (`.env.local`만 사용, `.env.example`에 키 이름만)
- 네이버/직방 등 데이터 크롤링
- Kia Signature 폰트, 기아 로고/워드마크

## 로드맵

- **Phase 1 (MVP):** 실거래가 수집·조회, 단지 상세(가격 추이 차트), 지역/지하철역 검색, 카카오맵, 반응형 UI
- **Phase 2:** 즐겨찾기, 가격 알림(이메일), 단지 비교, 통계 대시보드
- **Phase 3:** Google OAuth, PWA, 다크 모드, 공유
