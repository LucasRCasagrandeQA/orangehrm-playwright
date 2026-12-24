import { expect, test } from '../../src/fixtures';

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
});
