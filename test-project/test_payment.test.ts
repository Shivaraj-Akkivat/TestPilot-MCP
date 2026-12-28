import { test, expect } from '@playwright/test';

test('payment success', async ({ page }) => {
  await page.goto('http://localhost:3000/payment');

  await page.fill('input[name="amount"]', '100');
  await page.click('button[type="submit"]');

  await expect(page.locator('text', 'Payment successful')).toBeVisible();
});