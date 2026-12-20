/**
 * Reports an unexpected route-handler failure as a single structured JSON
 * line on stderr (drains into the Vercel log pipeline, zero dependencies).
 *
 * Contract:
 * - **Server-only** and fire-and-forget: reporting must never delay, alter or
 *   crash the response that is already being built.
 * - Accepts `unknown` so both `Error` and thrown values (strings, framework
 *   errors) are logged with the same shape.
 */
export function reportRouteError(
  route: string,
  error: unknown,
  context: Record<string, unknown> = {},
): void {
  const normalized = error instanceof Error ? error : new Error(String(error))
  try {
    console.error(
      JSON.stringify({
        evt: 'route_error',
        route,
        message: normalized.message,
        stack: normalized.stack,
        ...context,
      }),
    )
  } catch {
    // Logging must never throw.
  }
}
