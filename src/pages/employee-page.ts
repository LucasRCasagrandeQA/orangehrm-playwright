import { expect, type Page } from '@playwright/test';
import type { buildEmployee } from '../data';
import { BasePage } from './base-page';

export class EmployeePage extends BasePage {
  readonly firstName;
  readonly lastName;
  readonly nameErrors;

  constructor(page: Page) {
    super(page);
    this.firstName = page.getByPlaceholder('First Name');
    this.lastName = page.getByPlaceholder('Last Name');
    this.nameErrors = page.locator('.--name-grouped-field .oxd-input-field-error-message');
  }

  async openForm() {
    await this.goto('pim/addEmployee');
    // O site sugere um número depois de abrir a tela. Digitar antes disso perde o valor.
    await expect(this.input('Employee Id')).not.toHaveValue('');
  }

  async openDetails(empNumber: number) {
    await this.goto(`pim/viewPersonalDetails/empNumber/${empNumber}`);
    // Os dados chegam depois da tela, pela API.
    await expect(this.firstName).not.toHaveValue('');
  }

  async fill({ firstName, lastName, employeeId }: ReturnType<typeof buildEmployee>) {
    await this.firstName.fill(firstName);
    await this.lastName.fill(lastName);
    await this.input('Employee Id').fill(employeeId);
  }

  async searchById(employeeId: string) {
    await this.openList('pim/viewEmployeeList', 'pim/employees');
    await this.input('Employee Id').fill(employeeId);
    await this.search('pim/employees');
  }

  async searchByName(name: string) {
    await this.openList('pim/viewEmployeeList', 'pim/employees');
    await this.pick('Employee Name', name);
    await this.search('pim/employees');
  }
}
