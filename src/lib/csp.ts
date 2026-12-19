/**
 * Content-Security-Policy helpers.
 *
 * The enforced policy still lives in `next.config.ts` (single string, pinned
 * by `src/lib/csp.test.ts`). This module is the typed seam used by the
 * nonce-based Report-Only flow in `src/proxy.ts`: it builds the policy string
 * from a per-request nonce and the environment, so the same directives cannot
 * drift between runtime and tests.
 */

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
  const styleSrc = isDev
    ? "'self' 'unsafe-inline'"
    : `'self' 'nonce-${nonce}'`;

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
    'report-to csp-endpoint',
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
