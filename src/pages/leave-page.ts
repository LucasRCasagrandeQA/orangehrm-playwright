import { expect } from '@playwright/test';
import { BasePage } from './base-page';

export class LeavePage extends BasePage {
  async open() {
    await this.openList('leave/viewLeaveList', 'leave/employees/leave-requests');
    // O período padrão chega depois da tela, pela API.
    await expect(this.input('To Date')).not.toHaveValue('');
  }

  async clearStatuses() {
    const chips = this.field('Show Leave with Status').locator('.oxd-chip');
    await chips.locator('i').click();
    await expect(chips).toHaveCount(0);
  }
}
