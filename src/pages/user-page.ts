import type { Credentials } from '../data';
import { BasePage } from './base-page';

export class UserPage extends BasePage {
  async openForm() {
    await this.goto('admin/saveSystemUser');
  }

  async fill(employeeName: string, { username, password }: Credentials) {
    await this.select('User Role', 'ESS');
    await this.select('Status', 'Enabled');
    await this.pick('Employee Name', employeeName);
    await this.input('Username').fill(username);
    await this.input('Password').fill(password);
    await this.input('Confirm Password').fill(password);
  }

  async searchByUsername(username: string) {
    await this.openList('admin/viewSystemUsers', 'admin/users');
    await this.input('Username').fill(username);
    await this.search('admin/users');
  }
}
