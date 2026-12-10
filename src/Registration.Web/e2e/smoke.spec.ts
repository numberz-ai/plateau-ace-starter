import { test, expect } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  await request.post('http://localhost:5080/api/admin/reset');
});

async function signIn(page: import('@playwright/test').Page, userId: string) {
  await page.goto('/signin');
  await page.getByTestId('user-select').selectOption(userId);
  await page.getByTestId('signin').click();
}

test('a student can sign in and see the sections', async ({ page }) => {
  await signIn(page, 'S1001');
  await expect(page.getByTestId('who')).toContainText('S1001');
  await expect(page.getByTestId('row-CS101-01')).toBeVisible();
});

test('a student can enroll in an open section', async ({ page }) => {
  await signIn(page, 'S1001');
  await page.getByTestId('enroll-CS101-01').click();
  await expect(page.getByTestId('message')).toContainText('Enrolled in CS101-01');
  await expect(page.getByTestId('row-CS101-01').getByTestId('seats')).toHaveText('34 / 35');
});

test('a student sees their schedule', async ({ page }) => {
  await signIn(page, 'S1001');
  await page.getByRole('link', { name: 'My schedule' }).click();
  await expect(page.getByTestId('total-credits')).toHaveText('7');
  await expect(page.getByTestId('item-ENG101-01')).toBeVisible();
});
