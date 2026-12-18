import { NextResponse } from 'next/server'
import { checkRateLimit, getClientId } from '@/lib/rate-limit'

// CSP violation reporting endpoint (report-uri / report-to).
// Logs violations to the host log pipeline via console.warn.

const MAX_BODY_CHARS = 8192
const MAX_FIELD_CHARS = 500
const RATE_LIMIT_PER_MIN = 60

const FIELD_MAP = [
  ['document-uri', 'documentUri'],
  ['referrer', 'referrer'],
  ['blocked-uri', 'blockedUri'],
  ['violated-directive', 'violatedDirective'],
  ['effective-directive', 'effectiveDirective'],
  ['original-policy', 'originalPolicy'],
  ['disposition', 'disposition'],
  ['status-code', 'statusCode'],
  ['script-sample', 'scriptSample'],
] as const

function truncate(value: unknown): string | number | undefined {
  if (typeof value === 'string') return value.slice(0, MAX_FIELD_CHARS)
  if (typeof value === 'number' && Number.isFinite(value)) return value
  return undefined
}

const noContent = () => new NextResponse(null, { status: 204 })

export async function POST(request: Request) {
  try {
    const limit = await checkRateLimit(`csp-report:${getClientId(request)}`, RATE_LIMIT_PER_MIN)
    if (!limit.allowed) return noContent()

    const contentType = (request.headers.get('content-type') ?? '').toLowerCase()
    if (
      !contentType.includes('application/json') &&
      !contentType.includes('application/csp-report')
    ) {
      return noContent()
    }

    const declaredLength = request.headers.get('content-length')
    if (declaredLength !== null) {
      const length = Number(declaredLength)
      if (!Number.isFinite(length) || length > MAX_BODY_CHARS) return noContent()
    }

    const raw = await request.text()
    if (raw.length > MAX_BODY_CHARS) return noContent()

    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return noContent()
    const violation = (parsed as Record<string, unknown>)['csp-report']
    if (typeof violation !== 'object' || violation === null || Array.isArray(violation)) {
      return noContent()
    }

    const record = violation as Record<string, unknown>
    const logged: Record<string, string | number> = {}
    for (const [source, target] of FIELD_MAP) {
      const value = truncate(record[source])
      if (value !== undefined) logged[target] = value
    }

    console.warn('[CSP Violation]', {
      ...logged,
      timestamp: new Date().toISOString(),
    })

    // 204 must never carry a body: `NextResponse.json(..., { status: 204 })`
    // throws inside the Response constructor (→ 500), so return a null body.
    return noContent()
  } catch (error) {
    // Don't let CSP reporting errors break the app
    console.error('[CSP Report Error]', error)
    return noContent()
  }
}

// Also handle GET requests gracefully (some browsers send GET for reporting)
export async function GET() {
  return noContent()
}
