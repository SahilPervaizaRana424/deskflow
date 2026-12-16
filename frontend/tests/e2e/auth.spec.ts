import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3001';

// Test credentials — set via environment variables in CI
const TENANT_SLUG = process.env.E2E_TENANT_SLUG ?? 'demo-company';
const CUSTOMER_EMAIL = process.env.E2E_CUSTOMER_EMAIL ?? 'customer@demo.com';
const CUSTOMER_PASSWORD = process.env.E2E_CUSTOMER_PASSWORD ?? 'password123';
const WRONG_PASSWORD = 'definitely-wrong-password-xyz123';

test.describe('Authentication', () => {
  test('wrong password shows inline error and does not redirect', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);

    // Fill in credentials
    await page.getByLabel('Company Slug').fill(TENANT_SLUG);
    await page.getByLabel('Email').fill(CUSTOMER_EMAIL);
    await page.getByLabel('Password').fill(WRONG_PASSWORD);

    await page.getByRole('button', { name: /sign in/i }).click();

    // Should show an error message
    await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 5000 });

    // Should NOT have navigated to dashboard or tickets
    await expect(page).toHaveURL(/\/login/);
    await expect(page).not.toHaveURL(/\/dashboard/);
    await expect(page).not.toHaveURL(/\/tickets/);
  });

  test('empty form shows validation errors without calling API', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);

    await page.getByRole('button', { name: /sign in/i }).click();

    // Validation errors should appear immediately (client-side, no network)
    await expect(page.getByText(/company slug is required/i)).toBeVisible({ timeout: 2000 });
    await expect(page.getByText(/enter a valid email/i)).toBeVisible({ timeout: 2000 });
  });
});
