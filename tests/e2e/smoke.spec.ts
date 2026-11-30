import { expect, test } from '@playwright/test'

test('opens on the sign-in screen, which fits the phone screen', async ({ page }) => {
  await page.goto('/')
  const signIn = page.getByRole('button', { name: 'Se connecter avec Google' })
  await expect(signIn).toBeVisible()
  const scrolls = await page.evaluate(
    () => document.documentElement.scrollHeight > document.documentElement.clientHeight,
  )
  expect(scrolls).toBe(false)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/login.png` })
})
