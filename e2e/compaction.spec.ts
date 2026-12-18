import { test, expect } from '@playwright/test'

/**
 * History compaction is a client→server payload contract: the panel keeps the
 * whole conversation on screen, but once 15 unfolded messages accumulate it
 * uploads `messages.slice(coveredCount)` plus the folded summary. This spec
 * seeds a compacted conversation in localStorage and asserts what the browser
 * actually sends.
 */
function message(index: number) {
  return {
    id: `m-${index}`,
    role: index % 2 === 0 ? 'user' : 'assistant',
    parts: [{ type: 'text', text: `mensaje-${index}` }],
    metadata: { modelId: 'test-model:free' },
  }
}

test('uploads only the unfolded tail plus the folded summary', async ({ page }) => {
  const history = Array.from({ length: 15 }, (_, index) => message(index))

  await page.addInitScript((messages) => {
    localStorage.setItem('ask-ai-messages', JSON.stringify(messages))
    localStorage.setItem(
      'ask-ai-compaction',
      JSON.stringify({
        summary: 'El usuario preguntó por IEC 62443 y se citó IEC 62443-4-2.',
        sources: [{ title: 'IEC 62443-4-2' }, { title: 'CISA KEV' }],
        coveredCount: 9,
        updatedAt: '2026-10-25T10:00:00.000Z',
      }),
    )
  }, history)

  let sentBody: { messages?: unknown[]; historySummary?: string; historySources?: unknown[] } | null =
    null

  await page.route('**/api/ask-ai?*', async (route) => {
    sentBody = route.request().postDataJSON()
    await route.fulfill({
      status: 200,
      headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' },
      body:
        'data: {"type":"start"}\n\n' +
        'data: {"type":"text-start","id":"t1"}\n\n' +
        'data: {"type":"text-delta","id":"t1","delta":"ok"}\n\n' +
        'data: {"type":"text-end","id":"t1"}\n\n' +
        'data: {"type":"finish"}\n\n' +
        'data: [DONE]\n\n',
    })
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Tanos AI' }).click()
  const prompt = page.getByRole('textbox').first()
  await prompt.fill('¿y el feed del SIEM?')
  await prompt.press('Enter')

  await expect.poll(() => sentBody, { timeout: 15000 }).not.toBeNull()

  // 15 restored + the new user message = 16 visible; coveredCount 9 → 7 sent.
  expect(sentBody!.messages).toHaveLength(7)
  expect(sentBody!.historySummary).toContain('IEC 62443-4-2')
  expect(sentBody!.historySources).toEqual([
    { title: 'IEC 62443-4-2' },
    { title: 'CISA KEV' },
  ])
  const first = sentBody!.messages![0] as { parts: Array<{ text?: string }> }
  expect(first.parts[0].text).toBe('mensaje-9')
})
