import { z } from 'zod'

const MOLIT_PAGE_SIZE = 1000
const MOLIT_MAX_PAGES = 20 // 구·월당 수천 건 수준이라 20페이지(2만 건)면 충분. 무한 루프 방지용
const MOLIT_TIMEOUT_MS = 15_000
const MOLIT_MAX_ATTEMPTS = 2
const MOLIT_RETRY_DELAY_MS = 1_000

/** 정규화된 실거래 1건 */
export type MolitTrade = {
  aptSeq: string
  aptName: string
  lawdCode: string
  umdName: string
  jibun: string | null
  roadAddress: string | null // "선릉로126길 22" 형태 (시·구 제외)
  buildYear: number | null
  dealDate: string // YYYY-MM-DD
  exclusiveArea: number // ㎡, 소수 2자리 (DB numeric(7,2)와 동일하게 반올림)
  floor: number
  dealAmount: number // 만원
  aptDong: string // 없으면 ''
  dealingType: string | null
  canceled: boolean
  canceledDate: string | null
  registeredDate: string | null
}

export type MolitFetchResult = {
  trades: MolitTrade[]
  totalCount: number
  invalidCount: number // 검증 실패로 제외된 건수
}

type MolitFetchOptions = {
  apiBase: string
  serviceKey: string
  lawdCode: string
  dealYearMonth: string // YYYYMM
}

export class MolitApiError extends Error {
  retryable: boolean

  constructor(message: string, retryable: boolean) {
    super(message)
    this.name = 'MolitApiError'
    this.retryable = retryable
  }
}

// ---------------------------------------------------------------
// 필드 스키마: 같은 필드가 숫자/문자열로 섞여 오고, 빈 값은 " "로 온다
// ---------------------------------------------------------------
const text = z.union([z.string(), z.number()]).transform((value) => String(value).trim())

const optionalText = text.optional().transform((value) => (value ? value : null))

const numeric = z.union([z.number(), z.string()]).transform((value, context) => {
  const raw = String(value).replaceAll(',', '').trim()
  const parsed = Number(raw)
  if (raw === '' || !Number.isFinite(parsed)) {
    context.addIssue({ code: 'custom', message: `숫자가 아님: "${value}"` })
    return z.NEVER
  }
  return parsed
})

const optionalNumeric = z
  .union([z.number(), z.string()])
  .optional()
  .transform((value) => {
    if (value === undefined) return null
    const raw = String(value).replaceAll(',', '').trim()
    const parsed = Number(raw)
    return raw === '' || !Number.isFinite(parsed) || parsed === 0 ? null : parsed
  })

/** "26.09.21"(YY.MM.DD) → "2026-09-21". 빈 값·형식 불일치는 null */
function parseShortDate(value: string | null): string | null {
  if (!value) return null
  const match = /^(\d{2})\.(\d{2})\.(\d{2})$/.exec(value)
  return match ? `20${match[1]}-${match[2]}-${match[3]}` : null
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0')
}

const molitItemSchema = z
  .object({
    aptSeq: text.pipe(z.string().min(1)),
    aptNm: text.pipe(z.string().min(1)),
    sggCd: text.pipe(z.string().length(5)),
    umdNm: text,
    jibun: optionalText,
    roadNm: optionalText,
    roadNmBonbun: optionalNumeric,
    roadNmBubun: optionalNumeric,
    buildYear: optionalNumeric,
    dealYear: numeric,
    dealMonth: numeric,
    dealDay: numeric,
    excluUseAr: numeric,
    floor: numeric,
    dealAmount: numeric,
    aptDong: optionalText,
    dealingGbn: optionalText,
    cdealType: optionalText,
    cdealDay: optionalText,
    rgstDate: optionalText,
  })
  .transform(
    (item): MolitTrade => ({
      aptSeq: item.aptSeq,
      aptName: item.aptNm,
      lawdCode: item.sggCd,
      umdName: item.umdNm,
      jibun: item.jibun,
      // 본번 "00022" → 22, 부번 0이면 생략: "선릉로126길 22" / "압구정로 113-2"
      roadAddress:
        item.roadNm && item.roadNmBonbun
          ? `${item.roadNm} ${item.roadNmBonbun}${item.roadNmBubun ? `-${item.roadNmBubun}` : ''}`
          : null,
      buildYear: item.buildYear,
      dealDate: `${item.dealYear}-${padTwo(item.dealMonth)}-${padTwo(item.dealDay)}`,
      exclusiveArea: Math.round(item.excluUseAr * 100) / 100,
      floor: item.floor,
      dealAmount: item.dealAmount,
      aptDong: item.aptDong ?? '',
      dealingType: item.dealingGbn,
      canceled: item.cdealType === 'O',
      canceledDate: parseShortDate(item.cdealDay),
      registeredDate: parseShortDate(item.rgstDate),
    }),
  )

// ---------------------------------------------------------------
// 응답 봉투 스키마
// 0건이면 items가 "", 1건이면 items.item이 배열이 아닌 객체
// ---------------------------------------------------------------
const molitResponseSchema = z.object({
  response: z.object({
    header: z.object({ resultCode: z.string(), resultMsg: z.string() }),
    body: z
      .object({
        items: z.union([z.literal(''), z.object({ item: z.unknown() })]),
        totalCount: numeric,
      })
      .optional(),
  }),
})

// 서비스키 오류 등 게이트웨이 단 에러 응답
const molitGatewayErrorSchema = z.object({
  OpenAPI_ServiceResponse: z.object({
    cmmMsgHeader: z.object({
      errMsg: z.string().optional(),
      returnAuthMsg: z.string().optional(),
      returnReasonCode: z.string().optional(),
    }),
  }),
})

type MolitPage = { items: unknown[]; totalCount: number }

async function fetchMolitPage(options: MolitFetchOptions, pageNo: number): Promise<MolitPage> {
  const url = new URL(`${options.apiBase}/getRTMSDataSvcAptTradeDev`)
  url.search = new URLSearchParams({
    serviceKey: options.serviceKey,
    LAWD_CD: options.lawdCode,
    DEAL_YMD: options.dealYearMonth,
    pageNo: String(pageNo),
    numOfRows: String(MOLIT_PAGE_SIZE),
    _type: 'json',
  }).toString()

  let response: Response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(MOLIT_TIMEOUT_MS) })
  } catch (error) {
    // 네트워크 오류·타임아웃은 재시도 대상
    throw new MolitApiError(`요청 실패: ${error instanceof Error ? error.message : String(error)}`, true)
  }

  const body = await response.text()
  let json: unknown
  try {
    json = JSON.parse(body)
  } catch {
    // 장애 시 XML/HTML이 오는 경우가 있음
    throw new MolitApiError(`JSON 아님 (HTTP ${response.status}): ${body.slice(0, 200)}`, response.status >= 500)
  }

  const gatewayError = molitGatewayErrorSchema.safeParse(json)
  if (gatewayError.success) {
    const header = gatewayError.data.OpenAPI_ServiceResponse.cmmMsgHeader
    // 서비스키 미등록·한도 초과 등은 재시도해도 동일
    throw new MolitApiError(
      `게이트웨이 오류 ${header.returnReasonCode ?? ''}: ${header.errMsg ?? ''} ${header.returnAuthMsg ?? ''}`.trim(),
      false,
    )
  }

  const parsed = molitResponseSchema.safeParse(json)
  if (!parsed.success) {
    throw new MolitApiError(`응답 형식 불일치 (HTTP ${response.status}): ${parsed.error.message}`, false)
  }

  const { header, body: responseBody } = parsed.data.response
  if (header.resultCode !== '000') {
    throw new MolitApiError(`결과 코드 ${header.resultCode}: ${header.resultMsg}`, false)
  }
  if (!responseBody || responseBody.items === '') {
    return { items: [], totalCount: responseBody?.totalCount ?? 0 }
  }

  const { item } = responseBody.items
  return { items: Array.isArray(item) ? item : [item], totalCount: responseBody.totalCount }
}

async function fetchMolitPageWithRetry(options: MolitFetchOptions, pageNo: number): Promise<MolitPage> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchMolitPage(options, pageNo)
    } catch (error) {
      const retryable = error instanceof MolitApiError && error.retryable
      if (!retryable || attempt >= MOLIT_MAX_ATTEMPTS) throw error
      await new Promise((resolve) => setTimeout(resolve, MOLIT_RETRY_DELAY_MS))
    }
  }
}

/** 구·계약월 단위로 전 페이지를 조회해 정규화된 거래 목록을 반환 */
export async function fetchMolitTrades(options: MolitFetchOptions): Promise<MolitFetchResult> {
  const trades: MolitTrade[] = []
  let totalCount = 0
  let invalidCount = 0

  for (let pageNo = 1; pageNo <= MOLIT_MAX_PAGES; pageNo++) {
    const page = await fetchMolitPageWithRetry(options, pageNo)
    totalCount = page.totalCount

    for (const raw of page.items) {
      const result = molitItemSchema.safeParse(raw)
      if (result.success) trades.push(result.data)
      else invalidCount++
    }

    if (page.items.length === 0 || pageNo * MOLIT_PAGE_SIZE >= totalCount) break
  }

  return { trades, totalCount, invalidCount }
}
