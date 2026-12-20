import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()

function read(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8')
}

/**
 * Boundary guard for the IT/OT hero universe: the hero must never pull
 * Three.js/R3F/drei or tsparticles into its chunk, the enhanced canvas must
 * only load dynamically after the eligibility gate, and the static fallback
 * must stay free of opaque black backgrounds.
 */
describe('hero universe architecture guard', () => {
  const heroFiles = [
    'src/features/portfolio/Hero.tsx',
    'src/features/portfolio/heroUniverseModel.ts',
    'src/features/portfolio/HeroUniverse.tsx',
    'src/features/portfolio/HeroUniverseCanvas.tsx',
    'src/context/translations/hero.ts',
  ]

  it('never imports Three.js, R3F, drei or tsparticles in the hero path', () => {
    const forbidden =
      /from\s+['"](?:three(?:\/[^'"]*)?|@react-three\/[^'"]*|@tsparticles\/[^'"]*|tsparticles(?:\/[^'"]*)?)['"]/
    for (const file of heroFiles) {
      expect(read(file), file).not.toMatch(forbidden)
    }
  })

  it('removes the retired ParticleCanvas/RadarSweep references from Hero', () => {
    const hero = read('src/features/portfolio/Hero.tsx')
    expect(hero).not.toMatch(/ParticleCanvas|RadarSweep|tsparticles|three/)
    expect(hero).not.toMatch(/from\s+['"]next\/dynamic['"]/)
  })

  it('loads the enhanced canvas only through a dynamic import after the gate', () => {
    const slot = read('src/features/portfolio/HeroUniverse.tsx')
    const valueImports = slot
      .split('\n')
      .filter((line) => !/^\s*import\s+type\b/.test(line))
      .join('\n')
    expect(valueImports).not.toMatch(
      /from\s+['"]\.\/HeroUniverseCanvas['"]/,
    )
    expect(slot).toMatch(/import\(\s*['"]\.\/HeroUniverseCanvas['"]\s*\)/)
    expect(slot).toMatch(/resolveUniverseMode\(readUniverseEnv\(\)\)/)
  })

  it('does not depend on tsparticles anywhere in package.json', () => {
    const pkg = JSON.parse(read('package.json')) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    const all = {
      ...(pkg.dependencies ?? {}),
      ...(pkg.devDependencies ?? {}),
    }
    expect(Object.keys(all).filter((name) => name.includes('tsparticles'))).toEqual([])
  })

  it('keeps the canvas/fallback free of opaque black backgrounds', () => {
    for (const file of [
      'src/features/portfolio/HeroUniverse.tsx',
      'src/features/portfolio/HeroUniverseCanvas.tsx',
    ]) {
      expect(read(file), file).not.toMatch(/#000(?:000)?\b/i)
    }
  })

  it('never overrides the responsive hero-content layout from globals.css', () => {
    const css = read('src/app/globals.css')
    expect(css).not.toMatch(/\.hero-content\s*\{[^}]*flex-direction/)
  })

  it('exports the bilingual protocol universe copy in both languages', () => {
    const translations = read('src/context/translations/hero.ts')
    const model = read('src/features/portfolio/heroUniverseModel.ts')
    const keys = new Set<string>([
      'hero.universe.legend.title',
      'hero.universe.zone.it',
      'hero.universe.zone.dmz',
      'hero.universe.zone.ot',
      'hero.universe.zone.count',
      'hero.universe.show_all',
      'hero.universe.note',
      'hero.universe.hint',
      'hero.universe.sr_description',
    ])
    for (const match of model.matchAll(/glossKey:\s*'([^']+)'/g)) keys.add(match[1])
    for (const match of model.matchAll(/labelKey:\s*'(hero\.universe\.category\.[^']+)'/g)) {
      keys.add(match[1])
    }

    expect(keys.size).toBeGreaterThanOrEqual(36 + 8)
    for (const key of keys) {
      const occurrences = translations.split(`'${key}'`).length - 1
      expect(occurrences, key).toBeGreaterThanOrEqual(2)
    }
  })
})
