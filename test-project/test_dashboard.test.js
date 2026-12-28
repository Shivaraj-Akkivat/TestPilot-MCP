const { test } = require('@playwright/test');

test('dashboard loads', async ({ page }) => {
  await page.goto('http://localhost:3000/dashboard');
  await expect(page.locator('h1')).toHaveText('Welcome to Dashboard');
});