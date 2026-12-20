-- =============================================================
-- pjh-realestate-tracker 스키마
-- Supabase SQL Editor에서 전체 실행. 재실행해도 안전하도록 IF NOT EXISTS / OR REPLACE 사용.
--
-- 쓰기: api/cron/collect.ts (service_role 키 → RLS 우회)
-- 읽기: 클라이언트 (anon 키 → 아래 select 정책만 허용)
-- =============================================================

-- -------------------------------------------------------------
-- updated_at 자동 갱신 트리거 함수
-- -------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -------------------------------------------------------------
-- complexes: 아파트 단지 (국토부 aptSeq 기준)
-- 좌표는 신규 단지 수집 시 카카오 REST 지오코딩으로 채움. 실패 시 null 유지 후 재시도.
-- -------------------------------------------------------------
create table if not exists public.complexes (
  apt_seq       text primary key,              -- 예: '11680-4197'
  name          text not null,                 -- aptNm
  lawd_cd       char(5) not null,              -- 구 코드 (sggCd)
  umd_name      text not null,                 -- 법정동명 (umdNm)
  jibun         text,
  road_name     text,                          -- 도로명 주소 (지오코딩 입력값)
  build_year    smallint,
  lat           double precision,
  lng           double precision,
  geocoded_at   timestamptz,                   -- 지오코딩 시도 시각 (성공/실패 무관, 재시도 판단용)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists complexes_lawd_cd_idx on public.complexes (lawd_cd);
-- 지도 영역(bbox) 조회용. 서울 단지 수천 건 규모라 PostGIS 없이 btree로 충분.
create index if not exists complexes_lat_lng_idx on public.complexes (lat, lng);
-- 단지명 부분 검색 (ilike '%...%')
create extension if not exists pg_trgm;
create index if not exists complexes_name_trgm_idx on public.complexes using gin (name gin_trgm_ops);

drop trigger if exists complexes_set_updated_at on public.complexes;
create trigger complexes_set_updated_at
  before update on public.complexes
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- trades: 매매 실거래
-- 공식 거래 ID가 없어 (단지, 계약일, 전용면적, 층, 금액, 동) 조합을 유니크 키로 사용.
-- 해제 거래도 같은 키로 다시 내려오므로 upsert 시 canceled 컬럼만 갱신된다.
-- apt_dong은 공백이 많아 null 대신 ''로 저장 (null은 unique 비교에서 서로 다른 값으로 취급되기 때문).
-- -------------------------------------------------------------
create table if not exists public.trades (
  id              bigint generated always as identity primary key,
  apt_seq         text not null references public.complexes (apt_seq) on delete cascade,
  deal_date       date not null,               -- dealYear + dealMonth + dealDay
  exclusive_area  numeric(7, 2) not null,      -- excluUseAr (㎡)
  floor           smallint not null,
  deal_amount     integer not null,            -- 만원 단위
  apt_dong        text not null default '',
  dealing_type    text,                        -- dealingGbn: '중개거래' | '직거래'
  canceled        boolean not null default false,  -- cdealType = 'O'
  canceled_date   date,                        -- cdealDay
  registered_date date,                        -- rgstDate (등기일자)
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint trades_natural_key unique (apt_seq, deal_date, exclusive_area, floor, deal_amount, apt_dong)
);

-- 단지 상세 가격 추이 차트: apt_seq로 필터 후 날짜 정렬
create index if not exists trades_apt_seq_deal_date_idx on public.trades (apt_seq, deal_date desc);
-- 최근 거래 목록
create index if not exists trades_deal_date_idx on public.trades (deal_date desc);

drop trigger if exists trades_set_updated_at on public.trades;
create trigger trades_set_updated_at
  before update on public.trades
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- collect_runs: 크론 수집 로그 (구 × 월 단위). 서버 전용, 클라이언트 노출 안 함.
-- -------------------------------------------------------------
create table if not exists public.collect_runs (
  id           bigint generated always as identity primary key,
  lawd_cd      char(5) not null,
  deal_ymd     char(6) not null,               -- YYYYMM
  status       text not null check (status in ('success', 'failed')),
  fetched      integer not null default 0,     -- API 응답 건수
  upserted     integer not null default 0,
  error        text,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);

create index if not exists collect_runs_started_at_idx on public.collect_runs (started_at desc);

-- -------------------------------------------------------------
-- complex_summaries: 지도 마커/목록용 단지별 최근 거래 요약 (해제 거래 제외)
-- previous_*: 최근 거래와 같은 면적(정수 ㎡)의 직전 거래 → 가격 변동 표시용
-- security_invoker = true → 조회자 권한으로 실행되어 원본 테이블 RLS가 그대로 적용됨.
-- create or replace view는 기존 컬럼 순서를 바꿀 수 없으므로 새 컬럼은 끝에 추가할 것.
-- -------------------------------------------------------------
create or replace view public.complex_summaries
with (security_invoker = true)
as
select
  c.apt_seq,
  c.name,
  c.lawd_cd,
  c.umd_name,
  c.build_year,
  c.lat,
  c.lng,
  latest.deal_date      as last_deal_date,
  latest.deal_amount    as last_deal_amount,
  latest.exclusive_area as last_exclusive_area,
  previous.deal_amount  as previous_deal_amount,
  previous.deal_date    as previous_deal_date
from public.complexes c
left join lateral (
  select t.id, t.deal_date, t.deal_amount, t.exclusive_area
  from public.trades t
  where t.apt_seq = c.apt_seq
    and not t.canceled
  order by t.deal_date desc, t.id desc
  limit 1
) latest on true
left join lateral (
  select t.deal_date, t.deal_amount
  from public.trades t
  where t.apt_seq = c.apt_seq
    and not t.canceled
    and round(t.exclusive_area) = round(latest.exclusive_area)
    and (t.deal_date, t.id) < (latest.deal_date, latest.id)
  order by t.deal_date desc, t.id desc
  limit 1
) previous on true;

-- -------------------------------------------------------------
-- RLS: 읽기 전용 공개
-- 쓰기 정책은 만들지 않음 → anon/authenticated는 insert/update/delete 불가.
-- service_role은 RLS를 우회하므로 크론에서만 쓰기 가능.
-- -------------------------------------------------------------
alter table public.complexes    enable row level security;
alter table public.trades       enable row level security;
alter table public.collect_runs enable row level security;  -- 정책 없음 = 클라이언트 접근 차단

drop policy if exists "complexes are readable by everyone" on public.complexes;
create policy "complexes are readable by everyone"
  on public.complexes for select
  to anon, authenticated
  using (true);

drop policy if exists "trades are readable by everyone" on public.trades;
create policy "trades are readable by everyone"
  on public.trades for select
  to anon, authenticated
  using (true);

-- -------------------------------------------------------------
-- GRANT: Data API(PostgREST) 접근 권한
-- 최근 Supabase 프로젝트는 새 테이블에 권한을 자동 부여하지 않으므로 명시적으로 지정.
-- 테이블 권한(GRANT)과 행 권한(RLS)이 둘 다 통과해야 조회 가능.
-- -------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select on public.complexes, public.trades, public.complex_summaries
  to anon, authenticated;

grant select, insert, update, delete
  on public.complexes, public.trades, public.collect_runs
  to service_role;
grant select on public.complex_summaries to service_role;
grant usage, select on all sequences in schema public to service_role;

-- -------------------------------------------------------------
-- district_monthly_stats: 구 × 계약월 통계 (통계 화면용)
-- 원본 거래를 클라이언트로 내려받지 않도록 DB에서 미리 집계. 가격 지표는 해제 거래 제외.
-- average_unit_price는 만원/㎡ (평당가는 클라이언트에서 × 3.3058)
-- -------------------------------------------------------------
create or replace view public.district_monthly_stats
with (security_invoker = true)
as
select
  c.lawd_cd,
  date_trunc('month', t.deal_date)::date as deal_month,
  (count(*) filter (where not t.canceled))::int as trade_count,
  (count(*) filter (where t.canceled))::int as canceled_count,
  round(avg(t.deal_amount) filter (where not t.canceled))::int as average_amount,
  round(percentile_cont(0.5) within group (order by t.deal_amount) filter (where not t.canceled))::int as median_amount,
  round(avg(t.deal_amount / t.exclusive_area) filter (where not t.canceled), 1) as average_unit_price
from public.trades t
join public.complexes c on c.apt_seq = t.apt_seq
group by c.lawd_cd, date_trunc('month', t.deal_date);

grant select on public.district_monthly_stats to anon, authenticated, service_role;
