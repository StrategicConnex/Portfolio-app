import { test, expect } from '@playwright/test';

test.describe('/reclutador print layout', () => {
  test('hides global chrome and keeps the resume content when printing', async ({ page }) => {
    await page.goto('/reclutador');
    await page.emulateMedia({ media: 'print' });

    const hidden = page.locator('[data-print-hide]');
    const count = await hidden.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      await expect(hidden.nth(i)).toBeHidden();
    }

    await expect(page.locator('footer')).toBeHidden();
    await expect(page.locator('.reclutador-page h1')).toBeVisible();
    for (const id of ['reclutador-exp', 'reclutador-certs', 'reclutador-stack', 'reclutador-actions']) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
  });
});
