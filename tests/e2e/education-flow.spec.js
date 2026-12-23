// @ts-check
const { test, expect } = require('@playwright/test');

// Guest flow through the education section: overview → catalogue → course → states for guests.
// Catalogue pages load their data in the browser, so wait until cards, an empty state or an error appear.
const SETTLED = 'article h3 a, :text("No courses yet"), :text("No courses match"), :text("Subject not found"), :text("This could not be loaded")';

// In dev the data is fetched twice, so the loading state can briefly return: wait for the network to go quiet too.
async function waitForCatalogue(page) {
  await page.waitForLoadState('networkidle');
  await page.locator(SETTLED).first().waitFor({ timeout: 30000 });
}

test.describe('Education flow (guest)', () => {
  test('overview page renders the hero', async ({ page }) => {
    await page.goto('/education');
    await expect(page).toHaveURL(/\/education$/);
    await expect(page.locator('#edu-hero')).toBeVisible();
  });

  test('catalogue loads courses or an empty state, never an error', async ({ page }) => {
    await page.goto('/education/courses');
    await expect(page.getByLabel('Search courses')).toBeVisible();
    await waitForCatalogue(page);
    // One-shot count: a retrying assertion could pass during a brief reload.
    expect(await page.getByText('This could not be loaded').count()).toBe(0);
  });

  test('search filter is written to the URL', async ({ page }) => {
    await page.goto('/education/courses');
    await page.getByLabel('Search courses').fill('zzz-no-match-xyz');
    await expect(page).toHaveURL(/search=zzz-no-match-xyz/, { timeout: 10000 });
  });

  test('course card opens the course detail page', async ({ page }) => {
    await page.goto('/education/courses');
    await waitForCatalogue(page);
    const titleLink = page.locator('article h3 a').first();
    test.skip((await titleLink.count()) === 0, 'No published courses returned by the API');

    const title = (await titleLink.innerText()).trim();
    await titleLink.click();
    await expect(page).toHaveURL(/\/education\/courses\/[^/]+$/);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible({ timeout: 20000 });
  });

  test('unknown course shows "Course not found"', async ({ page }) => {
    await page.goto('/education/courses/does-not-exist-e2e');
    await expect(page.getByRole('heading', { name: 'Course not found' })).toBeVisible({ timeout: 20000 });
  });

  test('unknown category shows a not-found empty state', async ({ page }) => {
    await page.goto('/education/categories/not-a-real-subject-e2e');
    await waitForCatalogue(page);
    await expect(page.getByRole('heading', { name: 'Subject not found' })).toBeVisible();
  });

  test('my learning asks guests to log in', async ({ page }) => {
    await page.goto('/education/my-learning');
    await expect(page.getByRole('heading', { name: 'Log in to see your courses' })).toBeVisible({ timeout: 20000 });
  });

  test('recorded classes catalog is public', async ({ page }) => {
    const response = await page.goto('/recorded-classes');
    expect(response?.status()).toBeLessThan(400);
    await expect(page).toHaveURL(/\/recorded-classes/);
  });

  for (const path of ['/my-recorded-classes', '/admin/recorded-classes']) {
    test(`protected route redirects guests to login: ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?redirect=/);
    });
  }
});
