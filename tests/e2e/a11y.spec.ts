import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('the track page has no serious or critical accessibility violations', async ({ page }) => {
  await page.goto('/code/number-guess')
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()

  const serious = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([])
})

test('the filter is keyboard operable and notes are never hidden', async ({ page }) => {
  // Wait for hydration before interacting. Verified empirically: a keypress
  // fired before Vue's listeners attach still flips the checkbox's native
  // `checked` DOM property (the browser's default, unprevented behaviour),
  // which makes `expect(checkbox).toBeChecked()` pass even though the
  // reactive `forcedOnly` state never changes and the listing never filters.
  // Without this wait, this test can pass for the wrong reason regardless of
  // whether the filter works at all.
  await page.goto('/code/number-guess', { waitUntil: 'networkidle' })

  const checkbox = page.getByRole('checkbox', { name: /show only forced lines/i })
  await checkbox.focus()
  await page.keyboard.press('Space')
  await expect(checkbox).toBeChecked()

  // Prove the filter actually engaged (not just that the checkbox looks
  // checked) via the panel's own aria-live status text.
  await expect(page.locator('[aria-live="polite"]')).toHaveText('Showing 14 forced lines only.')

  // Notes must be in the DOM and visible without hovering. Every per-line
  // note carries a "<class> line. " sr-only prefix (ListingLine.vue), so a
  // paragraph beginning "forced line." is unambiguously a per-line
  // annotation — unlike the panel's header paragraphs (axis / note /
  // verified-status) or its collapsed <details> sources list, none of which
  // carry that prefix — and confirms the note belongs to a line the filter
  // actually kept.
  const forcedNote = page.locator('section').first().locator('p').filter({ hasText: /^forced line\./ }).first()
  await expect(forcedNote).toBeVisible()
})

test('the root redirects to the track', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/code\/number-guess$/)
})
