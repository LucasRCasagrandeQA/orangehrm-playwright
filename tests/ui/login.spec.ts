import { ApiClient } from '../../src/api-client';
import { admin } from '../../src/data';
import { expect, signedOut, test } from '../../src/fixtures';

test.describe('Login', () => {
  test.use({ storageState: signedOut });

  test('LOG01: entra com usuário e senha corretos', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.signIn(admin);

    await expect(page).toHaveURL(/dashboard\/index/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  test('LOG02: recusa senha incorreta', async ({ page, loginPage, user }) => {
    await loginPage.open();
    await loginPage.signIn({ ...user, password: 'SenhaErrada1!' });

    await expect(loginPage.alert).toHaveText('Invalid credentials');
    await expect(page).toHaveURL(/auth\/login/);
  });

  test('LOG03: usuário inexistente recebe a mesma mensagem da senha incorreta', async ({ loginPage, key }) => {
    await loginPage.open();
    await loginPage.signIn({ username: `naoexiste${key}`, password: 'SenhaErrada1!' });

    await expect(loginPage.alert).toHaveText('Invalid credentials');
  });

  test('LOG04: exige usuário e senha', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.submit.click();

    await expect(loginPage.error('Username')).toHaveText('Required');
    await expect(loginPage.error('Password')).toHaveText('Required');
  });

  test('LOG05: recusa usuário desativado', async ({ api, loginPage, key, employee }) => {
    const disabled = await api.createUser(key, employee.empNumber, false);
    await loginPage.open();
    await loginPage.signIn(disabled);

    await expect(loginPage.alert).toHaveText('Account disabled');
  });

  test('LOG06: sair encerra a sessão também no servidor', async ({ page, loginPage, user, employee, playwright, baseURL }) => {
    await loginPage.open();
    await loginPage.signIn(user);
    await expect(page).toHaveURL(/dashboard\/index/);
    const oldSession = await playwright.request.newContext({ baseURL, storageState: await page.context().storageState() });
    const path = `pim/employees/${employee.empNumber}/personal-details`;
    expect((await new ApiClient(oldSession).get(path)).status()).toBe(200);

    await loginPage.signOut();

    await expect(page).toHaveURL(/auth\/login/);
    expect((await new ApiClient(oldSession).get(path)).status()).toBe(401);
    await oldSession.dispose();
  });

  for (const path of ['pim/viewEmployeeList', 'admin/viewSystemUsers']) {
    test(`LOG07: visitante que abre ${path} volta para o login`, async ({ page, loginPage }) => {
      await loginPage.goto(path);

      await expect(page).toHaveURL(/auth\/login/);
      await expect(loginPage.submit).toBeVisible();
    });
  }
});
