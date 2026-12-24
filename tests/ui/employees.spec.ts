import { buildEmployee } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('Funcionários', () => {
  test('PIM01: cadastra funcionário', async ({ page, api, employeePage, key }) => {
    const data = buildEmployee(key);
    await employeePage.openForm();
    await employeePage.fill(data);
    await employeePage.save();

    await expect(employeePage.toast).toContainText('Successfully Saved');
    await expect(page).toHaveURL(/viewPersonalDetails\/empNumber\/\d+/);
    await expect(page.getByRole('heading', { name: `${data.firstName} ${data.lastName}` })).toBeVisible();
    const saved = await (await api.get('pim/employees', { nameOrId: key })).json();
    expect(saved.data).toEqual([expect.objectContaining(data)]);
  });

  test('PIM02: exige nome e sobrenome', async ({ page, employeePage }) => {
    await employeePage.openForm();
    await employeePage.save();

    await expect(employeePage.nameErrors).toHaveText(['Required', 'Required']);
    await expect(page).toHaveURL(/addEmployee/);
  });

  test('PIM03: aceita nome com 30 caracteres e recusa com 31', async ({ employeePage }) => {
    await employeePage.openForm();
    await employeePage.firstName.fill('a'.repeat(31));
    await expect(employeePage.nameErrors).toHaveText('Should not exceed 30 characters');

    await employeePage.firstName.fill('a'.repeat(30));
    await expect(employeePage.nameErrors).toHaveCount(0);
  });

  test('PIM04: recusa número de funcionário repetido', async ({ employeePage, employee }) => {
    await employeePage.openForm();
    await employeePage.fill(employee);

    await expect(employeePage.error('Employee Id')).toHaveText('Employee Id already exists');
  });

  test('PIM05: busca por número', async ({ employeePage, employee }) => {
    await employeePage.searchById(employee.employeeId);

    await expect(employeePage.rows).toHaveCount(1);
    await expect(employeePage.rows).toContainText(employee.firstName);
  });

  test('PIM06: busca por nome', async ({ employeePage, employee }) => {
    await employeePage.searchByName(employee.firstName);

    await expect(employeePage.rows).toHaveCount(1);
    await expect(employeePage.rows).toContainText(employee.employeeId);
  });

  test('PIM07: busca sem resultado mostra aviso', async ({ employeePage, key }) => {
    await employeePage.searchById(key);

    await expect(employeePage.noRecords).toBeVisible();
    await expect(employeePage.rows).toHaveCount(0);
  });

  test('PIM08: edita o sobrenome e mantém após recarregar', async ({ page, employeePage, employee }) => {
    await employeePage.openDetails(employee.empNumber);
    await employeePage.lastName.fill('Alterado');
    await employeePage.save();
    await expect(employeePage.toast).toContainText('Successfully Updated');

    await page.reload();
    await expect(employeePage.lastName).toHaveValue('Alterado');
  });

  test('PIM09: exclui após confirmar', async ({ api, employeePage, employee }) => {
    await employeePage.searchById(employee.employeeId);
    await employeePage.askToDelete(employee.employeeId);
    await employeePage.confirmDelete();

    await expect(employeePage.toast).toContainText('Successfully Deleted');
    await expect(employeePage.noRecords).toBeVisible();
    const found = await (await api.get('pim/employees', { nameOrId: employee.employeeId })).json();
    expect(found.meta.total).toBe(0);
  });

  test('PIM10: cancelar a exclusão mantém o funcionário', async ({ api, employeePage, employee }) => {
    await employeePage.searchById(employee.employeeId);
    await employeePage.askToDelete(employee.employeeId);
    await employeePage.cancelDelete();

    await expect(employeePage.dialog).toBeHidden();
    await expect(employeePage.rows).toHaveCount(1);
    const found = await (await api.get('pim/employees', { nameOrId: employee.employeeId })).json();
    expect(found.meta.total).toBe(1);
  });

  test('PIM11: HTML digitado no nome aparece como texto', async ({ api, employeePage, key }) => {
    const firstName = `<b>${key}</b>`;
    const created = await api.post('pim/employees', { ...buildEmployee(key), firstName, middleName: '', empPicture: null });
    expect(created.status()).toBe(200);
    await employeePage.searchById(key);

    await expect(employeePage.rows).toContainText(firstName);
    await expect(employeePage.rows.locator('b')).toHaveCount(0);
  });
});
