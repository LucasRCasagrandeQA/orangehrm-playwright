import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

/**
 * Cada teste descreve o comportamento correto e hoje falha por um defeito do site.
 * `test.fail()` vem só antes da verificação final: erro no preparo continua aparecendo.
 */
test.describe('Defeitos conhecidos', () => {
  test('D01: deveria recusar data de nascimento no futuro', async ({ api, employeePage, employee }) => {
    await employeePage.openDetails(employee.empNumber);
    await employeePage.fillDate('Date of Birth', '2090-01-15');
    await employeePage.save();
    await expect(employeePage.toast.or(employeePage.error('Date of Birth'))).toBeVisible();
    const { data } = await (await api.get(`pim/employees/${employee.empNumber}/personal-details`)).json();

    test.fail();
    expect(data.birthday).not.toBe('2090-01-15');
  });

  test('D03: os botões de editar e excluir deveriam ter nome acessível', async ({ employeePage, employee }) => {
    await employeePage.searchById(employee.employeeId);
    const buttons = employeePage.rows.getByRole('button');
    await expect(buttons).toHaveCount(2);

    test.fail();
    await expect(buttons.first()).toHaveAccessibleName(/[a-z]/i, { timeout: 2_000 });
  });

  test('D04: o rótulo deveria estar ligado ao campo', async ({ page, userPage }) => {
    await userPage.openForm();
    await expect(userPage.input('Username')).toBeVisible();

    test.fail();
    await expect(page.getByLabel('Username')).toBeVisible({ timeout: 2_000 });
  });

  test.describe('funcionário', () => {
    test.use({ storageState: async ({ member }, use) => use(member.session) });

    test('D08: deveria recusar registro de ponto no futuro', async ({ page }) => {
      const screen = new BasePage(page);
      await screen.goto('attendance/punchIn');
      await expect(screen.input('Date')).not.toHaveValue('');
      await screen.fillDate('Date', '2090-01-15');
      await page.getByRole('button', { name: 'In', exact: true }).click();
      await expect(screen.toast.or(screen.error('Date'))).toBeVisible();

      test.fail();
      await expect(screen.error('Date')).toBeVisible({ timeout: 2_000 });
    });

    test('D09: deveria recusar despesa com data no futuro', async ({ page, key, member }) => {
      const screen = new BasePage(page);
      await screen.goto(`claim/submitClaim/id/${await member.api.createClaim(key)}`);
      await page.getByRole('button', { name: 'Add' }).first().click();
      await screen.select('Expense Type', 'Transport');
      await screen.input('Amount').fill('1');
      await screen.fillDate('Date', '2090-01-15');
      await screen.dialog.getByRole('button', { name: 'Save' }).click();
      await expect(screen.toast.or(screen.error('Date'))).toBeVisible();

      test.fail();
      await expect(screen.error('Date')).toBeVisible({ timeout: 2_000 });
    });
  });
});
