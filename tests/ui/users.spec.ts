import { buildCredentials } from '../../src/data';
import { expect, signedOut, test } from '../../src/fixtures';
import { LoginPage } from '../../src/pages/login-page';

test.describe('Usuários do sistema', () => {
  test('ADM01: cadastra usuário comum', async ({ page, userPage, key, employee }) => {
    const credentials = buildCredentials(key);
    await userPage.openForm();
    await userPage.fill(employee.firstName, credentials);
    await userPage.save();
    await expect(userPage.toast).toContainText('Successfully Saved');
    await expect(page).toHaveURL(/viewSystemUsers/);

    await userPage.searchByUsername(credentials.username);
    await expect(userPage.rows).toHaveCount(1);
    await expect(userPage.rows).toContainText('ESS');
    await expect(userPage.rows).toContainText(employee.firstName);
  });

  test('ADM02: exige todos os campos', async ({ userPage }) => {
    await userPage.openForm();
    await userPage.save();

    for (const label of ['User Role', 'Employee Name', 'Status', 'Username', 'Password']) {
      await expect(userPage.error(label), label).toHaveText('Required');
    }
  });

  test('ADM03: recusa nome de usuário repetido', async ({ userPage, user }) => {
    await userPage.openForm();
    await userPage.input('Username').fill(user.username);

    await expect(userPage.error('Username')).toHaveText('Already exists');
  });

  for (const { password, message } of [
    { password: 'Qa!1', message: 'Should have at least 7 characters' },
    { password: 'abcdefgh', message: 'Your password must contain minimum 1 number' },
    { password: '12345678', message: 'Your password must contain minimum 1 lower-case letter' },
  ]) {
    test(`ADM04: recusa a senha fraca "${password}"`, async ({ userPage }) => {
      await userPage.openForm();
      await userPage.input('Password').fill(password);

      await expect(userPage.error('Password')).toHaveText(message);
    });
  }

  test('ADM05: recusa confirmação diferente da senha', async ({ userPage }) => {
    await userPage.openForm();
    await userPage.input('Password').fill('Qa!teste1');
    await userPage.input('Confirm Password').fill('Qa!teste2');

    await expect(userPage.error('Confirm Password')).toHaveText('Passwords do not match');
  });

  test('ADM06: usuário excluído não entra mais', async ({ browser, baseURL, userPage, user }) => {
    await userPage.searchByUsername(user.username);
    await userPage.askToDelete(user.username);
    await userPage.confirmDelete();
    await expect(userPage.toast).toContainText('Successfully Deleted');

    const visitor = new LoginPage(await browser.newPage({ baseURL, storageState: signedOut }));
    await visitor.open();
    await visitor.signIn(user);
    await expect(visitor.alert).toHaveText('Invalid credentials');
    await visitor.page.close();
  });
});
