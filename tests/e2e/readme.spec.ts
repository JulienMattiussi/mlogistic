import { expect, test } from '@playwright/test'
import { openSignedIn } from './support/fakeGoogle'

/**
 * The README's screenshots, from the fake Google data (`make screenshots`).
 * Skipped otherwise: they check nothing the other tests do not.
 */
const dir = process.env.README_SHOTS
test.skip(!dir, 'only for `make screenshots`')

const shoot = async (page: import('@playwright/test').Page, name: string) => {
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${dir}/${name}.png` })
}

test('readme screenshots', async ({ page }) => {
  await openSignedIn(page)
  await expect(page.getByRole('region', { name: 'Vélo' })).toBeVisible()
  await shoot(page, 'home')

  await openSignedIn(page, '/presence')
  await expect(page.getByRole('button', { name: /lundi 2 : Présentiel/ })).toBeVisible()
  await shoot(page, 'presence')

  await openSignedIn(page, '/velo')
  await expect(page.getByText('Novembre 2026', { exact: true })).toBeVisible()
  await shoot(page, 'bike')

  await openSignedIn(page, '/settings')
  await page.getByRole('region', { name: 'Notifications' }).scrollIntoViewIfNeeded()
  await shoot(page, 'settings')
})
