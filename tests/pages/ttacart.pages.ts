import { expect, type Locator, type Page } from '@playwright/test';

const BASE_URL = 'https://app.thetestingacademy.com/playwright/ttacart/';
const byTest = (root: Page | Locator, name: string) => root.locator(`[data-test="${name}"]`);

export class LoginPage {
  constructor(private readonly page: Page) {}

  async open() {
    await this.page.goto(BASE_URL);
    await expect(this.page).toHaveTitle('TTACart - Login');
  }

  async submit(username: string, password: string) {
    await byTest(this.page, 'username').fill(username);
    await byTest(this.page, 'password').fill(password);
    await byTest(this.page, 'login-button').click();
  }

  async login(username: string, password: string) {
    await this.open();
    await this.submit(username, password);
    await expect(this.page).toHaveURL(/inventory/);
  }

  async expectError(message: string) {
    await expect(this.page.getByRole('alert')).toHaveText(message);
    await expect(this.page).toHaveURL(/(?:\/|index(?:\.html)?)$/);
  }
}

export class InventoryPage {
  constructor(private readonly page: Page) {}

  async addFirstProduct(): Promise<string> {
    const firstProduct = this.page.locator('[data-test="inventory-item"]').first();
    const productName = await byTest(firstProduct, 'inventory-item-name').innerText();
    await firstProduct.getByRole('button', { name: 'Add to cart' }).click();
    await byTest(this.page, 'shopping-cart-link').click();
    return productName;
  }
}

export class CartPage {
  constructor(private readonly page: Page) {}

  async checkoutWithProduct(productName: string) {
    await expect(byTest(this.page, 'inventory-item-name')).toHaveText(productName);
    await byTest(this.page, 'checkout').click();
  }
}

export type CheckoutDetails = {
  firstName?: string;
  lastName?: string;
  postalCode?: string;
};

export class CheckoutInformationPage {
  constructor(private readonly page: Page) {}

  async fill(details: CheckoutDetails) {
    if (details.firstName !== undefined) await byTest(this.page, 'firstName').fill(details.firstName);
    if (details.lastName !== undefined) await byTest(this.page, 'lastName').fill(details.lastName);
    if (details.postalCode !== undefined) await byTest(this.page, 'postalCode').fill(details.postalCode);
  }

  async continue() {
    await byTest(this.page, 'continue').click();
  }

  async expectValidationError(message: string) {
    await expect(this.page.getByRole('alert')).toHaveText(message);
    await expect(this.page).toHaveURL(/checkout-step-one/);
  }
}

export class OrderOverviewPage {
  constructor(private readonly page: Page) {}

  async expectProduct(productName: string) {
    await expect(byTest(this.page, 'inventory-item-name')).toHaveText(productName);
  }

  async finish() {
    await byTest(this.page, 'finish').click();
  }
}

export class OrderConfirmationPage {
  constructor(private readonly page: Page) {}

  async expectOrderComplete() {
    await expect(this.page).toHaveURL(/checkout-complete/);
    await expect(byTest(this.page, 'complete-header')).toHaveText('Thank you for your order!');
    await expect(byTest(this.page, 'complete-text')).toContainText('Your order has been dispatched');
  }
}
