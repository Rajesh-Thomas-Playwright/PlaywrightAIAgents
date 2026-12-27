import { test, expect, type Page } from '@playwright/test';

const BASE_URL = 'https://app.thetestingacademy.com/playwright/ttacart/';
const VALID_USERNAME = 'standard_user';
const VALID_PASSWORD = 'tta_secret';

async function login(page: Page, username: string, password: string) {
  await page.goto(BASE_URL);
  await page.locator('[data-test="username"]').fill(username);
  await page.locator('[data-test="password"]').fill(password);
  await page.locator('[data-test="login-button"]').click();
}

async function openCheckoutWithFirstItem(page: Page) {
  await login(page, VALID_USERNAME, VALID_PASSWORD);
  const firstItem = page.locator('[data-test="inventory-item"]').first();
  const itemName = await firstItem.locator('[data-test="inventory-item-name"]').innerText();
  await firstItem.getByRole('button', { name: 'Add to cart' }).click();
  await page.locator('[data-test="shopping-cart-link"]').click();
  await expect(page.locator('[data-test="inventory-item-name"]')).toHaveText(itemName);
  await page.locator('[data-test="checkout"]').click();
  return itemName;
}

test.describe('TTACart checkout', () => {
  test('shows the login page title', async ({ page }) => {
    await page.goto(BASE_URL);
    await expect(page).toHaveTitle('TTACart - Login');
  });

  test('completes checkout for the first product', async ({ page }) => {
    const itemName = await openCheckoutWithFirstItem(page);
    await page.locator('[data-test="firstName"]').fill('Alex');
    await page.locator('[data-test="lastName"]').fill('Tester');
    await page.locator('[data-test="postalCode"]').fill('12345');
    await page.locator('[data-test="continue"]').click();

    await expect(page).toHaveURL(/checkout-step-two/);
    await expect(page.locator('[data-test="inventory-item-name"]')).toHaveText(itemName);
    await page.locator('[data-test="finish"]').click();

    await expect(page).toHaveURL(/checkout-complete/);
    await expect(page.locator('[data-test="complete-header"]')).toHaveText('Thank you for your order!');
    await expect(page.locator('[data-test="complete-text"]')).toContainText('Your order has been dispatched');
  });

  test('does not submit blank login credentials', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.locator('[data-test="login-button"]').click();

    await expect(page).toHaveURL(BASE_URL);
    await expect(page.locator('[data-test="username"]')).toBeFocused();
  });

  const invalidLogins = [
    {
      label: 'an unknown username',
      username: 'unknown_user',
      password: VALID_PASSWORD,
      message: 'Epic sadface: Username and password do not match any user in this service'
    },
    {
      label: 'an incorrect password',
      username: VALID_USERNAME,
      password: 'wrong_password',
      message: 'Epic sadface: Username and password do not match any user in this service'
    },
    {
      label: 'a locked-out account',
      username: 'locked_out_user',
      password: VALID_PASSWORD,
      message: 'Epic sadface: Sorry, this user has been locked out.'
    }
  ];

  for (const invalidLogin of invalidLogins) {
    test(`rejects login with ${invalidLogin.label}`, async ({ page }) => {
      await login(page, invalidLogin.username, invalidLogin.password);

      await expect(page.getByRole('alert')).toHaveText(invalidLogin.message);
      await expect(page).toHaveURL(BASE_URL);
    });
  }

  const checkoutFields = [
    { name: 'First Name', selector: '[data-test="firstName"]', error: 'Error: First Name is required' },
    { name: 'Last Name', selector: '[data-test="lastName"]', error: 'Error: Last Name is required' },
    { name: 'Postal Code', selector: '[data-test="postalCode"]', error: 'Error: Postal Code is required' }
  ];

  for (const missingField of checkoutFields) {
    test(`requires ${missingField.name} before continuing`, async ({ page }) => {
      await openCheckoutWithFirstItem(page);
      const values = [
        { selector: '[data-test="firstName"]', value: 'Alex', name: 'First Name' },
        { selector: '[data-test="lastName"]', value: 'Tester', name: 'Last Name' },
        { selector: '[data-test="postalCode"]', value: '12345', name: 'Postal Code' }
      ];

      for (const field of values) {
        if (field.name !== missingField.name) {
          await page.locator(field.selector).fill(field.value);
        }
      }
      await page.locator('[data-test="continue"]').click();

      await expect(page.getByRole('alert')).toHaveText(missingField.error);
      await expect(page).toHaveURL(/checkout-step-one/);
    });
  }
});
