import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

test.describe('Reembolso e ponto', () => {
  test.use({ storageState: async ({ member }, use) => use(member.session) });

  test('REE01: cria pedido, lança despesa e envia', async ({ page, key, member }) => {
    const screen = new BasePage(page);
    await screen.goto('claim/submitClaim');
    await screen.select('Event', 'Travel Allowance');
    await screen.select('Currency', 'Brazilian Real');
    await screen.field('Remarks').locator('textarea').fill(`QA${key}`);
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page).toHaveURL(/submitClaim\/id\/\d+/);

    await page.getByRole('button', { name: 'Add' }).first().click();
    await screen.select('Expense Type', 'Transport');
    await screen.fillDate('Date', '2026-12-01');
    await screen.input('Amount').fill('10.50');
    await screen.dialog.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Total Amount (Brazilian Real) : 10.50')).toBeVisible();

    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByRole('button', { name: 'Submit' })).toHaveCount(0);
    const id = page.url().split('/').pop();
    expect((await (await member.api.get(`claim/requests/${id}`)).json()).data.status).toBe('SUBMITTED');
  });

  test('REE02: a despesa exige tipo, data e valor', async ({ page, key, member }) => {
    const screen = new BasePage(page);
    await screen.goto(`claim/submitClaim/id/${await member.api.createClaim(key)}`);
    await page.getByRole('button', { name: 'Add' }).first().click();
    await screen.dialog.getByRole('button', { name: 'Save' }).click();

    for (const label of ['Expense Type', 'Date', 'Amount']) {
      await expect(screen.error(label), label).toHaveText('Required');
    }
  });

  test('PON01: registra entrada e saída', async ({ page }) => {
    const screen = new BasePage(page);
    await screen.goto('attendance/punchIn');
    await page.getByRole('button', { name: 'In', exact: true }).click();
    await expect(screen.toast).toContainText('Successfully Saved');
    await expect(page.getByRole('heading', { name: 'Punch Out' })).toBeVisible();

    await page.getByRole('button', { name: 'Out', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Punch In' })).toBeVisible();
  });
});
