import { NextResponse, type NextRequest } from 'next/server'
import { recordPageView } from '@/features/stats/page-view-stats'
import { incrementCounter } from '@/features/stats/site-counters'
import { checkRateLimit, getClientId } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const VIEWS_PER_MIN = 60

export async function POST(req: NextRequest) {
  const clientId = getClientId(req)
  const limit = await checkRateLimit(`track-pageview:${clientId}`, VIEWS_PER_MIN)
  if (!limit.allowed) {
    return new NextResponse(null, {
      status: 429,
      headers: { 'Retry-After': String(Math.ceil(limit.resetIn / 1000)) },
    })
  }

  let body: { path?: unknown; ref?: unknown } = {}
  try {
    body = await req.json()
  } catch {
    body = {}
  }

  const path = typeof body.path === 'string' ? body.path : '/'
  // Validación mínima: debe ser una ruta interna saneable.
  if (!path.startsWith('/') || path.includes('..') || path.includes('\0') || path.length > 200) {
    return new NextResponse(null, { status: 400 })
  }

  const ev = {
    path,
    ts: new Date().toISOString(),
    ip: clientId,
    country:
      req.headers.get('x-vercel-ip-country') ||
      req.headers.get('cf-ipcountry') ||
      undefined,
    ua: req.headers.get('user-agent')?.slice(0, 200) || undefined,
    ref: (typeof body.ref === 'string' ? body.ref : req.headers.get('referer'))?.slice(0, 500) || undefined,
  }
  await recordPageView(ev)

  // Consolidated visit counter: at most one counted visit per client per minute.
  const visitLimit = await checkRateLimit(`visit:${clientId}`, 1, 60_000)
  if (visitLimit.allowed) {
    await incrementCounter('visits')
  }

  return new NextResponse(null, { status: 204 })
}