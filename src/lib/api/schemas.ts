import { z } from 'zod'

// Supabase(PostgREST) 응답 검증. numeric 컬럼은 숫자로 오지만 방어적으로 coerce한다.
const numeric = z.coerce.number()
const nullableNumeric = z.union([z.null(), z.coerce.number()])

export const districtMonthlyStatSchema = z
  .object({
    lawd_cd: z.string(),
    deal_month: z.string(), // YYYY-MM-01
    trade_count: numeric,
    canceled_count: numeric,
    average_amount: nullableNumeric,
    median_amount: nullableNumeric,
    average_unit_price: nullableNumeric, // 만원/㎡
  })
  .transform((row) => ({
    lawdCode: row.lawd_cd,
    dealMonth: row.deal_month,
    tradeCount: row.trade_count,
    canceledCount: row.canceled_count,
    averageAmount: row.average_amount,
    medianAmount: row.median_amount,
    averageUnitPrice: row.average_unit_price,
  }))

export const districtTradeSchema = z
  .object({
    id: numeric,
    apt_seq: z.string(),
    deal_date: z.string(),
    exclusive_area: numeric,
    floor: numeric,
    deal_amount: numeric,
    apt_dong: z.string(),
    canceled: z.boolean(),
    complexes: z.object({ name: z.string(), umd_name: z.string() }),
  })
  .transform((row) => ({
    id: row.id,
    aptSeq: row.apt_seq,
    dealDate: row.deal_date,
    exclusiveArea: row.exclusive_area,
    floor: row.floor,
    dealAmount: row.deal_amount,
    aptDong: row.apt_dong,
    canceled: row.canceled,
    complexName: row.complexes.name,
    umdName: row.complexes.umd_name,
  }))

export const complexSchema = z
  .object({
    apt_seq: z.string(),
    name: z.string(),
    lawd_cd: z.string(),
    umd_name: z.string(),
    jibun: z.string().nullable(),
    road_name: z.string().nullable(),
    build_year: nullableNumeric,
    lat: nullableNumeric,
    lng: nullableNumeric,
  })
  .transform((row) => ({
    aptSeq: row.apt_seq,
    name: row.name,
    lawdCode: row.lawd_cd,
    umdName: row.umd_name,
    jibun: row.jibun,
    roadName: row.road_name,
    buildYear: row.build_year,
    lat: row.lat,
    lng: row.lng,
  }))

export const complexSummarySchema = z
  .object({
    apt_seq: z.string(),
    name: z.string(),
    lawd_cd: z.string(),
    umd_name: z.string(),
    build_year: nullableNumeric,
    lat: numeric,
    lng: numeric,
    last_deal_date: z.string().nullable(),
    last_deal_amount: nullableNumeric,
    last_exclusive_area: nullableNumeric,
    previous_deal_amount: nullableNumeric,
    previous_deal_date: z.string().nullable(),
  })
  .transform((row) => ({
    aptSeq: row.apt_seq,
    name: row.name,
    lawdCode: row.lawd_cd,
    umdName: row.umd_name,
    buildYear: row.build_year,
    lat: row.lat,
    lng: row.lng,
    lastDealDate: row.last_deal_date,
    lastDealAmount: row.last_deal_amount,
    lastExclusiveArea: row.last_exclusive_area,
    previousDealAmount: row.previous_deal_amount,
    previousDealDate: row.previous_deal_date,
  }))

export const complexTradeSchema = z
  .object({
    id: numeric,
    deal_date: z.string(),
    exclusive_area: numeric,
    floor: numeric,
    deal_amount: numeric,
    apt_dong: z.string(),
    dealing_type: z.string().nullable(),
    canceled: z.boolean(),
    canceled_date: z.string().nullable(),
  })
  .transform((row) => ({
    id: row.id,
    dealDate: row.deal_date,
    exclusiveArea: row.exclusive_area,
    floor: row.floor,
    dealAmount: row.deal_amount,
    aptDong: row.apt_dong,
    dealingType: row.dealing_type,
    canceled: row.canceled,
    canceledDate: row.canceled_date,
  }))
