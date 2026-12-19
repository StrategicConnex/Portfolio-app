import { NextResponse, type NextRequest } from 'next/server'
import { checkRateLimit, getClientId } from '@/lib/rate-limit'
import { incrementCounter } from '@/features/stats/site-counters'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const clientId = getClientId(req)
  // One counted visit per client per minute at most.
  const limit = await checkRateLimit(`visit:${clientId}`, 1, 60_000)
  if (!limit.allowed) {
    return NextResponse.json({ ok: true, counted: false }, { status: 200 })
  }
  const visits = await incrementCounter('visits')
  return NextResponse.json({ ok: true, counted: true, visits })
}
