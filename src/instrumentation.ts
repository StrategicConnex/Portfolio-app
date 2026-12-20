import { reportRouteError } from '@/lib/observability/route-errors'

export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
  context: {
    routerKind: string
    routePath: string
    routeType: string
    renderSource?: string
  },
): Promise<void> {
  const digest =
    typeof error === 'object' && error !== null && 'digest' in error
      ? String((error as { digest?: unknown }).digest)
      : undefined

  reportRouteError(context.routePath || request.path, error, {
    evt: 'uncaught_render_error',
    method: request.method,
    path: request.path,
    routerKind: context.routerKind,
    routeType: context.routeType,
    renderSource: context.renderSource,
    digest,
  })
}
