import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3001';
const TENANT_SLUG = process.env.E2E_TENANT_SLUG ?? 'demo-company';
const CUSTOMER_EMAIL = process.env.E2E_CUSTOMER_EMAIL ?? 'customer@demo.com';
const CUSTOMER_PASSWORD = process.env.E2E_CUSTOMER_PASSWORD ?? 'password123';

async function login(page: Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.getByLabel('Company Slug').fill(TENANT_SLUG);
  await page.getByLabel('Email').fill(CUSTOMER_EMAIL);
  await page.getByLabel('Password').fill(CUSTOMER_PASSWORD);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|tickets)/, { timeout: 10_000 });
}

test.describe('Ticket Creation Journey', () => {
  test('customer can log in and create a ticket', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await expect(page.getByText('Welcome back')).toBeVisible();

    await login(page);

    if (!page.url().includes('/tickets')) {
      await page.goto(`${BASE_URL}/tickets`);
    }
    await expect(page.getByRole('heading', { name: /tickets/i }).first()).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: /new ticket/i }).click();

    await page.getByLabel('Title').fill('E2E Test Ticket');
    await page.getByLabel('Description').fill('This ticket was created by the Playwright E2E test suite to verify ticket creation flow.');
    await page.getByLabel('Priority').selectOption('high');

    await page.getByRole('button', { name: /create ticket/i }).click();

    await expect(page.getByText(/ticket created successfully/i)).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('E2E Test Ticket')).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('Admin-only page protection', () => {
  test('customer cannot access admin users page', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/admin/users`);
    await expect(page).toHaveURL(/\/403/, { timeout: 5000 });
    await expect(page.getByText('403')).toBeVisible();
  });
});
