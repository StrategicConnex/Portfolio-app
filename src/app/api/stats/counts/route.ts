import { NextResponse } from 'next/server'
import { readCounts } from '@/features/stats/site-counters'

export const dynamic = 'force-dynamic'

export async function GET() {
  const counts = await readCounts()
  return NextResponse.json(counts, {
    headers: { 'Cache-Control': 'no-store' },
  })
}
