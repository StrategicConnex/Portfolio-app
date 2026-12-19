import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { buildEnforcedCsp } from './csp'

/**
 * Guard of the Content-Security-Policy.
 *
 * The policy is built by `buildEnforcedCsp` and emitted from `next.config.ts`,
 * so it is easy to loosen by accident while adding a feature. ADR-001 removed
 * `unpkg.com` from it on purpose: the internal RUM plan forbids any runtime
 * CDN, because a CDN is a third-party dependency the page cannot control and
 * that sees every visitor's IP.
 *
 * This test pins the directives that were closed on purpose, so reopening
 * one has to be an explicit, reviewed change:
 *
 *  - `img-src 'self' data:` - the globe textures are served by the app
 *    (`public/textures/`), so no remote image host is needed.
 *  - `script-src` keeps `blob:` - troika (the 3D text of @react-three/drei)
 *    generates the font SDF in a module worker built with
 *    `new Worker(URL.createObjectURL(blob))`. Without that directive the
 *    worker is created but its imported module is blocked, the worker never
 *    initializes, and the exception takes down the whole `<Canvas>`.
 *  - `unsafe-eval` is development-only (React dev diagnostics) and must never
 *    leak into the production policy.
 */

const configSource = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8')

function cspValue(): string {
  return buildEnforcedCsp(false)
}

function directive(policy: string, name: string): string {
  const part = policy.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `))
  expect(part, `la CSP no declara «${name}»`).toBeDefined()
  return part!
}

describe('Content-Security-Policy', () => {
  it('adds unsafe-eval only in development for React diagnostics', () => {
    const prodScriptSrc = directive(buildEnforcedCsp(false), 'script-src')
    const devScriptSrc = directive(buildEnforcedCsp(true), 'script-src')

    expect(prodScriptSrc).not.toContain("'unsafe-eval'")
    expect(devScriptSrc).toContain("'unsafe-eval'")
    expect(devScriptSrc).toContain("'self'")
    expect(devScriptSrc).toContain('blob:')
    expect(directive(buildEnforcedCsp(false), 'worker-src')).not.toContain(
      "'unsafe-eval'",
    )
    expect(configSource).toMatch(/buildEnforcedCsp\(\s*isDev\s*\)/)
    expect(configSource).toMatch(/NODE_ENV\s*===\s*'development'/)
  })

  it('does not allow any remote image host', () => {
    const imgSrc = directive(cspValue(), 'img-src')

    expect(imgSrc).toContain("'self'")
    expect(imgSrc).toContain('data:')
    expect(imgSrc, 'img-src no debe abrirse a cualquier host remoto').not.toContain('https:')
    expect(imgSrc).not.toContain('http:')
  })

  it('does not allow any runtime CDN', () => {
    const policy = cspValue()

    expect(policy).not.toContain('unpkg.com')
    expect(policy).not.toContain('cdn.jsdelivr.net')
    expect(policy).not.toContain('fonts.gstatic.com')
    expect(policy).not.toContain('fonts.googleapis.com')
  })

  it('keeps the blob: worker source that the 3D text needs', () => {
    const scriptSrc = directive(cspValue(), 'script-src')

    expect(scriptSrc).toContain('blob:')
    expect(directive(cspValue(), 'worker-src')).toContain('blob:')
  })

  it('keeps the fonts local', () => {
    const fontSrc = directive(cspValue(), 'font-src')

    expect(fontSrc).toContain("'self'")
    expect(fontSrc).not.toContain('https:')
  })

  it('routes SCAudit telemetry through the same-origin proxy', () => {
    const policy = cspValue()

    // El script se sigue sirviendo desde SCAudit…
    expect(directive(policy, 'script-src')).toContain('https://scaudit.vercel.app')
    // …pero el navegador ya no lo llama para enviar métricas: `/api/rum` es 'self'.
    expect(directive(policy, 'connect-src')).not.toContain('scaudit.vercel.app')
  })

  it('does not open connect-src to the model provider (server-side only)', () => {
    const connectSrc = directive(cspValue(), 'connect-src')

    expect(connectSrc).not.toContain('openrouter.ai')
  })

  it('pins base-uri and form-action to self', () => {
    // base-uri evita <base href> malicioso; form-action limita a dónde pueden
    // posteear los formularios de la página (mitiga robo de datos a un host
    // del atacante vía form hijacking).
    expect(directive(cspValue(), 'base-uri')).toBe("base-uri 'self'")
    expect(directive(cspValue(), 'form-action')).toBe("form-action 'self'")
  })
})

describe('security response headers', () => {
  it('sets Cross-Origin-Opener-Policy to same-origin', () => {
    expect(configSource).toMatch(/key:\s*'Cross-Origin-Opener-Policy'[\s\S]*?value:\s*'same-origin'/)
  })

  it('disables DNS prefetching', () => {
    expect(configSource).toMatch(/key:\s*'X-DNS-Prefetch-Control'[\s\S]*?value:\s*'off'/)
  })

  it('does NOT add Cross-Origin-Embedder-Policy: require-corp (would break PostHog/RUM)', () => {
    // COEP require-corp exigiría CORP/COOP en las respuestas cross-origin de
    // PostHog y del RUM de SCAudit, que no lo envían: la página quedaría
    // sin analytics ni telemetría. Cualquier reintroducción debe ser una
    // decisión revisada (ver el spike de CSP-nonce). Se comprueba la
    // DEFINICIÓN del header (no una mención en un comentario).
    expect(configSource).not.toMatch(/key:\s*'Cross-Origin-Embedder-Policy'/)
  })
})

describe('recursos estáticos del mapa', () => {
  const texturesDir = join(process.cwd(), 'public/textures')

  it('ships the globe textures inside the app', () => {
    expect(existsSync(texturesDir)).toBe(true)

    const files = readdirSync(texturesDir).filter((f) => /\.(jpe?g|png|webp)$/.test(f))
    expect(files.length).toBeGreaterThanOrEqual(3)
  })

  it('documents where the textures come from and how they can be used', () => {
    expect(existsSync(join(texturesDir, 'NOTICE.md'))).toBe(true)
  })

  it('does not ship the original oversized textures', () => {
    // Los originales de three-globe pesan 1,46 MB + 369 KB + 420 KB. Las
    // versiones servidas se recodifican (2048×1024 / escala de grises /
    // 1024×512): el total baja de 2,2 MB a ~360 KB sin mover la geografía.
    for (const file of readdirSync(texturesDir)) {
      if (!/\.(jpe?g|png|webp)$/.test(file)) continue
      const sizeKb = statSync(join(texturesDir, file)).size / 1024
      expect(sizeKb, `${file} pesa ${Math.round(sizeKb)} KB`).toBeLessThan(400)
    }
  })
})
