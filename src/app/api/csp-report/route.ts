import { NextResponse } from 'next/server'

// CSP violation reporting endpoint (report-uri / report-to).
// Logs violations to the host log pipeline via console.warn.

interface CSPReport {
  'csp-report': {
    'document-uri': string
    'referrer': string
    'blocked-uri': string
    'violated-directive': string
    'effective-directive': string
    'original-policy': string
    'disposition': string
    'status-code': number
    'script-sample': string
  }
}

export async function POST(request: Request) {
  try {
    const report: CSPReport = await request.json()
    const violation = report['csp-report']

    // Log CSP violation for debugging/monitoring
    console.warn('[CSP Violation]', {
      documentUri: violation['document-uri'],
      blockedUri: violation['blocked-uri'],
      violatedDirective: violation['violated-directive'],
      effectiveDirective: violation['effective-directive'],
      statusCode: violation['status-code'],
      timestamp: new Date().toISOString(),
    })

    // 204 must never carry a body: `NextResponse.json(..., { status: 204 })`
    // throws inside the Response constructor (→ 500), so return a null body.
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    // Don't let CSP reporting errors break the app
    console.error('[CSP Report Error]', error)
    return new NextResponse(null, { status: 204 })
  }
}

// Also handle GET requests gracefully (some browsers send GET for reporting)
export async function GET() {
  return new NextResponse(null, { status: 204 })
}
