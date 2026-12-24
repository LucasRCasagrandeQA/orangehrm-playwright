import type { Page } from '@playwright/test';
import type { Credentials } from '../data';
import { BasePage } from './base-page';

export class LoginPage extends BasePage {
  readonly username;
  readonly password;
  readonly alert;
  readonly submit;

  constructor(page: Page) {
    super(page);
    this.username = page.getByPlaceholder('Username');
    this.password = page.getByPlaceholder('Password');
    this.alert = page.getByRole('alert');
    this.submit = page.getByRole('button', { name: 'Login' });
  }

  async open() {
    await this.goto('auth/login');
  }

  async signIn({ username, password }: Credentials) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }

  async signOut() {
    await this.page.locator('.oxd-userdropdown-tab').click();
    await this.page.getByRole('menuitem', { name: 'Logout' }).click();
  }
}
