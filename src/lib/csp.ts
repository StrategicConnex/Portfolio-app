/**
 * Content-Security-Policy helpers.
 *
 * `buildEnforcedCsp` is the single source of truth for the enforced policy
 * emitted by `next.config.ts`; `buildCspPolicy` is the typed seam used by the
 * nonce-based Report-Only flow in `src/proxy.ts`. Sharing the base directives
 * here keeps runtime and tests from drifting.
 */

/**
 * Enforced policy attached to every response by `next.config.ts`.
 * React dev diagnostics require `eval()`, so `unsafe-eval` is added only
 * when Next runs in development; production never includes it.
 */
export function buildEnforcedCsp(isDev: boolean): string {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []),
    'blob:',
    'https://*.vercel-scripts.com',
    'https://scaudit.vercel.app',
    'https://*.posthog.com',
  ].join(' ')

  return (
    [
      `default-src ${CSP_BASE_DIRECTIVES['default-src']}`,
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src ${CSP_BASE_DIRECTIVES['img-src']}`,
      `font-src ${CSP_BASE_DIRECTIVES['font-src']}`,
      `connect-src ${CSP_BASE_DIRECTIVES['connect-src']}`,
      `worker-src ${CSP_BASE_DIRECTIVES['worker-src']}`,
      `frame-ancestors ${CSP_BASE_DIRECTIVES['frame-ancestors']}`,
      `base-uri ${CSP_BASE_DIRECTIVES['base-uri']}`,
      `form-action ${CSP_BASE_DIRECTIVES['form-action']}`,
      'report-uri /api/csp-report',
    ].join('; ') + ';'
  )
}

export interface BuildCspPolicyOptions {
  /** Per-request nonce (base64). Required for the nonce flow. */
  nonce: string;
  /** `true` in development (keeps `unsafe-eval` for HMR). */
  isDev: boolean;
  /** When true, emit a Report-Only-friendly policy (no upgrade-insecure-requests). */
  reportOnly?: boolean;
}

/**
 * Directives shared by the enforced (next.config) and the nonce (proxy)
 * policies. Keep these in sync with `next.config.ts`.
 */
export const CSP_BASE_DIRECTIVES = {
  'default-src': "'self'",
  'img-src': "'self' data:",
  'font-src': "'self' data:",
  'connect-src':
    "'self' https://*.vercel-scripts.com https://vitals.vercel-insights.com https://*.posthog.com wss://*.posthog.com",
  'worker-src': "'self' blob:",
  'frame-ancestors': "'self'",
  'base-uri': "'self'",
  'form-action': "'self'",
} as const;

export function buildCspPolicy(options: BuildCspPolicyOptions): string {
  const { nonce, isDev, reportOnly = false } = options;
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    'https://*.vercel-scripts.com',
    'https://scaudit.vercel.app',
    'https://*.posthog.com',
    'blob:',
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(' ');
  // Keep `unsafe-inline` for styles in all environments: React renders many
  // inline `style="…"` attributes and strict style-src (nonce only) would
  // block them. The finding we close here is `unsafe-inline` in *script-src*,
  // not in styles.
  const styleSrc = "'self' 'unsafe-inline'";

  const parts: string[] = [
    `default-src ${CSP_BASE_DIRECTIVES['default-src']}`,
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    `img-src ${CSP_BASE_DIRECTIVES['img-src']}`,
    `font-src ${CSP_BASE_DIRECTIVES['font-src']}`,
    `connect-src ${CSP_BASE_DIRECTIVES['connect-src']}`,
    `worker-src ${CSP_BASE_DIRECTIVES['worker-src']}`,
    `frame-ancestors ${CSP_BASE_DIRECTIVES['frame-ancestors']}`,
    `base-uri ${CSP_BASE_DIRECTIVES['base-uri']}`,
    `form-action ${CSP_BASE_DIRECTIVES['form-action']}`,
    'report-uri /api/csp-report',
  ];
  if (!reportOnly) {
    parts.push('upgrade-insecure-requests');
  }
  return parts.join('; ') + ';';
}

export function generateNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString('base64');
}

/**
 * Truthy check for the feature flag. Accepts the common spellings so the
 * rollout can be toggled without renaming the variable.
 */
export function isCspNonceReportOnlyEnabled(): boolean {
  const v = (process.env.CSP_NONCE_REPORT_ONLY ||
    process.env.CSP_NONCE_ENABLED ||
    process.env.ENABLE_CSP_NONCE ||
    '').toLowerCase();
  return v === '1' || v === 'true' || v === 'yes' || v === 'on';
}
