import { expect, test } from '../../src/fixtures';

test.describe('Licenças', () => {
  test('LEA01: recusa data final anterior à inicial', async ({ leavePage }) => {
    await leavePage.open();
    await leavePage.fillDate('From Date', '2026-12-15');
    await leavePage.fillDate('To Date', '2026-01-15');

    await expect(leavePage.error('To Date')).toHaveText('To date should be after from date');
  });

  test('LEA02: recusa data em formato inválido', async ({ leavePage }) => {
    await leavePage.open();
    await leavePage.input('From Date').fill('ontem');
    await leavePage.input('From Date').blur();

    await expect(leavePage.error('From Date')).toContainText('Should be a valid date in');
  });

  test('LEA03: exige ao menos um status', async ({ leavePage, page }) => {
    await leavePage.open();
    await leavePage.clearStatuses();
    await page.getByRole('button', { name: 'Search' }).click();

    await expect(leavePage.error('Show Leave with Status')).toHaveText('Required');
  });

  test('LEA04: funcionário novo não tem licenças', async ({ leavePage, employee }) => {
    await leavePage.open();
    await leavePage.pick('Employee Name', employee.firstName);
    await leavePage.search('leave/employees/leave-requests');

    await expect(leavePage.noRecords).toBeVisible();
    await expect(leavePage.rows).toHaveCount(0);
  });
});
