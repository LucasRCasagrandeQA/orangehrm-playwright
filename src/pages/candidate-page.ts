import type { Page } from '@playwright/test';
import type { buildCandidate } from '../data';
import { BasePage } from './base-page';

export class CandidatePage extends BasePage {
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
    await this.goto('recruitment/addCandidate');
  }

  async fill({ firstName, lastName, email }: ReturnType<typeof buildCandidate>) {
    await this.firstName.fill(firstName);
    await this.lastName.fill(lastName);
    await this.input('Email').fill(email);
  }

  async searchByName(name: string) {
    await this.openList('recruitment/viewCandidates', 'recruitment/candidates');
    await this.pick('Candidate Name', name);
    await this.search('recruitment/candidates');
  }
}
