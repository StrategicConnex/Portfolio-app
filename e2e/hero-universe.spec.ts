import { test, expect } from '@playwright/test'

const UNIVERSE = '[data-hero-universe]'
const CANVAS = '[data-hero-universe-canvas]'
const LEGEND = '[data-hero-universe-legend]'

test.describe('Hero IT/OT universe', () => {
  test('loads the enhanced canvas only on an eligible desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    await expect(page.locator(LEGEND)).toBeVisible()
    await expect(
      page.locator(`${LEGEND} [data-hero-universe-key-chips] [data-hero-universe-chip]`),
    ).toHaveCount(6)
    await expect(page.locator('[data-hero-universe-chip]')).toHaveCount(36)
    await expect(page.locator(`${LEGEND} [data-protocol="https"]`)).toBeVisible()

    await expect(page.locator(UNIVERSE)).toHaveAttribute('data-hero-universe', 'live', {
      timeout: 15_000,
    })
    await expect(page.locator(UNIVERSE)).toHaveAttribute(
      'data-hero-universe-reason',
      'eligible',
    )
    await expect(page.locator(CANVAS)).toBeVisible()
    await expect(page.locator(CANVAS)).toHaveCount(1)

    // The copy and CTAs stay on top and interactive.
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('a[href="#experiencia"]').first()).toBeVisible()

    // Keyboard focus reaches the legend chip that highlights the protocol.
    const chip = page.locator('[data-hero-universe-chip][data-protocol="https"]')
    await chip.focus()
    await expect(chip).toBeFocused()
  })

  test('keeps the static fallback on a mobile viewport and never mounts a canvas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    await expect(page.locator(UNIVERSE)).toHaveAttribute('data-hero-universe', 'static')
    await expect(page.locator(UNIVERSE)).toHaveAttribute(
      'data-hero-universe-reason',
      'viewport',
    )
    await expect(page.locator(`${UNIVERSE} svg`)).toHaveCount(1)
    await expect(page.locator(LEGEND)).toContainText('HTTPS/TLS')

    await page.waitForTimeout(1700)
    await expect(page.locator(CANVAS)).toHaveCount(0)
  })

  test('keeps the static fallback when the user prefers reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    await expect(page.locator(UNIVERSE)).toHaveAttribute('data-hero-universe', 'static')
    await expect(page.locator(UNIVERSE)).toHaveAttribute(
      'data-hero-universe-reason',
      'reduced-motion',
    )
    await expect(page.locator(LEGEND)).toBeVisible()

    await page.waitForTimeout(1700)
    await expect(page.locator(CANVAS)).toHaveCount(0)
  })
})
