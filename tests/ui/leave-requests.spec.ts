import { futureDates } from '../../src/data';
import { expect, test } from '../../src/fixtures';

const { tuesday } = futureDates();

test.describe('Pedido de licença', () => {
  test.describe('funcionário', () => {
    test.use({ storageState: async ({ member }, use) => use(member.session) });

    test('PED01: pede licença e o pedido fica pendente', async ({ page, api, leavePage, member }) => {
      const type = await api.grantLeave(member.employee.empNumber, tuesday, 2);
      await leavePage.goto('leave/applyLeave');
      await leavePage.select('Leave Type', type.name);
      await leavePage.fillDate('From Date', tuesday);
      await leavePage.fillDate('To Date', tuesday);
      await page.getByRole('button', { name: 'Apply' }).click();

      await expect(leavePage.toast).toContainText('Successfully Saved');
      const { data } = await (await member.api.get('leave/leave-requests', { fromDate: tuesday, toDate: tuesday })).json();
      expect(data).toHaveLength(1);
      expect(data[0].leaveBreakdown[0].name).toBe('Pending Approval');
    });

    test('PED02: exige tipo e datas', async ({ page, api, leavePage, member }) => {
      await api.grantLeave(member.employee.empNumber, tuesday, 2);
      await leavePage.goto('leave/applyLeave');
      await page.getByRole('button', { name: 'Apply' }).click();

      for (const label of ['Leave Type', 'From Date', 'To Date']) {
        await expect(leavePage.error(label), label).toHaveText('Required');
      }
    });

    test('PED03: sem saldo, avisa que não há licença disponível', async ({ page, leavePage }) => {
      await leavePage.goto('leave/applyLeave');

      await expect(page.getByText('No Leave Types with Leave Balance')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Apply' })).toHaveCount(0);
    });
  });

  test('PED04: administrador aprova e o funcionário vê a licença agendada', async ({ api, leavePage, member }) => {
    const type = await api.grantLeave(member.employee.empNumber, tuesday, 2);
    expect((await member.api.requestLeave(type.id, tuesday)).status()).toBe(200);
    await leavePage.open();
    await leavePage.fillDate('From Date', tuesday);
    await leavePage.fillDate('To Date', tuesday);
    await leavePage.pick('Employee Name', member.employee.firstName);
    await leavePage.search('leave/employees/leave-requests');
    const row = leavePage.rows.filter({ hasText: member.employee.firstName });
    await expect(row).toHaveCount(1);
    await row.getByRole('button', { name: 'Approve' }).click();

    await expect(leavePage.toast.filter({ hasText: 'Successfully Updated' })).toBeVisible();
    const { data } = await (await member.api.get('leave/leave-requests', { fromDate: tuesday, toDate: tuesday })).json();
    expect(data[0].leaveBreakdown[0].name).toBe('Scheduled');
  });
});
