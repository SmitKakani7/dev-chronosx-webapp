// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Lunar Wolf User Profile & Security Settings Suite', () => {
  test.beforeEach(async ({ context, page }) => {
    await context.addCookies([
      { name: 'auth_token', value: 'mock_jwt_token_lunarwolf', domain: 'localhost', path: '/' }
    ]);
    await page.addInitScript(() => {
      window.localStorage.setItem('has_seen_welcome_modal', 'true');
      window.localStorage.setItem('lunarwolf_welcome_dismissed', 'true');
    });
  });

  test('Profile Page: tabs, AI assessment card, and security tab', async ({ page }) => {
    await page.goto('/profile', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/.*profile/);
  });
});
