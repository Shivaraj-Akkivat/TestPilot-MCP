import { test, expect } from '@playwright/test';

test('login success', async ({ page }) => {
  // Navigate to login page
  await page.goto('http://localhost:3000/login');

  // Fill in credentials
  await page.fill('input[name="username"]', 'testuser');
  await page.fill('input[name="password"]', 'password123');

  // Click login button
  await page.click('button[type="submit"]');

  // Verify successful login
  await expect(page).toHaveURL('http://localhost:3000/dashboard');
  await expect(page.locator('text', 'Welcome, testuser')).toBeVisible();
});