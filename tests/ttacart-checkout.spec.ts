import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import {
  CartPage,
  CheckoutInformationPage,
  InventoryPage,
  LoginPage,
  OrderConfirmationPage,
  OrderOverviewPage,
  type CheckoutDetails
} from './pages/ttacart.pages';

const envFilePath = resolve(process.cwd(), '.env');
const envFile = existsSync(envFilePath) ? readFileSync(envFilePath, 'utf8') : '';
function getEnvValue(name: string): string {
  const environmentValue = process.env[name];
  if (environmentValue) return environmentValue;

  const line = envFile.split(/\r?\n/).find((entry) => entry.trim().startsWith(`${name}=`));
  if (!line) throw new Error(`Missing ${name}; set it in the environment or workspace .env file`);
  return line.trim().slice(name.length + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
}

const validUsername = getEnvValue('USERNAME');
const validPassword = getEnvValue('PASSWORD');
const validDetails: CheckoutDetails = {
  firstName: 'Alex',
  lastName: 'Tester',
  postalCode: '12345'
};

async function startCheckout(page: import('@playwright/test').Page): Promise<string> {
  await new LoginPage(page).login(validUsername, validPassword);
  const productName = await new InventoryPage(page).addFirstProduct();
  await new CartPage(page).checkoutWithProduct(productName);
  return productName;
}

test.describe('TTACart checkout', () => {
  test.describe.configure({ mode: 'parallel' });

  test('shows the login page title', async ({ page }) => {
    await new LoginPage(page).open();
  });

  test('completes checkout for the first product', async ({ page }) => {
    const productName = await startCheckout(page);
    const information = new CheckoutInformationPage(page);
    await information.fill(validDetails);
    await information.continue();

    const overview = new OrderOverviewPage(page);
    await overview.expectProduct(productName);
    await overview.finish();
    await new OrderConfirmationPage(page).expectOrderComplete();
  });

  test('rejects blank login credentials', async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.submit('', '');

    await expect(page.locator('[data-test="username"]')).toBeFocused();
    await expect(page).toHaveURL(/(?:\/|index(?:\.html)?)$/);
  });

  const invalidLogins = [
    {
      name: 'an unknown username',
      username: 'unknown_user',
      password: validPassword,
      message: 'Epic sadface: Username and password do not match any user in this service'
    },
    {
      name: 'an incorrect password',
      username: validUsername,
      password: 'wrong_password',
      message: 'Epic sadface: Username and password do not match any user in this service'
    },
    {
      name: 'a locked account',
      username: 'locked_out_user',
      password: validPassword,
      message: 'Epic sadface: Sorry, this user has been locked out.'
    }
  ];

  for (const invalidLogin of invalidLogins) {
    test(`rejects login with ${invalidLogin.name}`, async ({ page }) => {
      const login = new LoginPage(page);
      await login.open();
      await login.submit(invalidLogin.username, invalidLogin.password);
      await login.expectError(invalidLogin.message);
    });
  }

  const missingCheckoutFields: Array<{
    name: string;
    omitted: keyof CheckoutDetails;
    error: string;
  }> = [
    { name: 'First Name', omitted: 'firstName', error: 'Error: First Name is required' },
    { name: 'Last Name', omitted: 'lastName', error: 'Error: Last Name is required' },
    { name: 'Postal Code', omitted: 'postalCode', error: 'Error: Postal Code is required' }
  ];

  for (const missingField of missingCheckoutFields) {
    test(`requires ${missingField.name} before continuing`, async ({ page }) => {
      await startCheckout(page);
      const details = { ...validDetails };
      delete details[missingField.omitted];

      const information = new CheckoutInformationPage(page);
      await information.fill(details);
      await information.continue();
      await information.expectValidationError(missingField.error);
    });
  }
});
