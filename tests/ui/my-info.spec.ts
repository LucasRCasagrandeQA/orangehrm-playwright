import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

test.describe('Minhas informações e senha', () => {
  test.use({ storageState: async ({ member }, use) => use(member.session) });

  test('INF01: funcionário cadastra contato de emergência', async ({ page, member }) => {
    const screen = new BasePage(page);
    await screen.goto(`pim/viewEmergencyContacts/empNumber/${member.employee.empNumber}`);
    await page.getByRole('button', { name: 'Add' }).first().click();
    await screen.input('Name').fill('Contato Fictício');
    await screen.input('Relationship').fill('Irmã');
    await screen.input('Mobile').fill('11 5555-0100');
    await screen.save();

    await expect(screen.toast).toContainText('Successfully Saved');
    await expect(screen.rows).toHaveCount(1);
    await expect(screen.rows).toContainText('11 5555-0100');
  });

  test('INF02: contato de emergência exige nome, parentesco e um telefone válido', async ({ page, member }) => {
    const screen = new BasePage(page);
    await screen.goto(`pim/viewEmergencyContacts/empNumber/${member.employee.empNumber}`);
    await page.getByRole('button', { name: 'Add' }).first().click();
    await screen.save();

    await expect(screen.error('Name')).toHaveText('Required');
    await expect(screen.error('Relationship')).toHaveText('Required');
    await expect(screen.error('Home Telephone')).toHaveText('At least one phone number is required');
    await screen.input('Home Telephone').fill('abc');
    await expect(screen.error('Home Telephone')).toHaveText('Allows numbers and only + - / ( )');
  });

  test('INF03: a tela bloqueia o número e o nascimento para o funcionário', async ({ employeePage, member }) => {
    await employeePage.openDetails(member.employee.empNumber);

    await expect(employeePage.input('Employee Id')).toBeDisabled();
    await expect(employeePage.input('Date of Birth')).toBeDisabled();
    await expect(employeePage.lastName).toBeEnabled();
  });

  test('INF04: troca a senha, encerra a sessão e entra com a nova', async ({ page, loginPage, user, member: _ }) => {
    const password = `${user.password}Nova2`;
    await loginPage.goto('pim/updatePassword');
    await loginPage.input('Current Password').fill(user.password);
    await loginPage.input('Password').fill(password);
    await loginPage.input('Confirm Password').fill(password);
    await loginPage.save();
    await expect(page).toHaveURL(/auth\/login/);

    await loginPage.signIn(user);
    await expect(loginPage.alert).toHaveText('Invalid credentials');
    await loginPage.signIn({ ...user, password });
    await expect(page).toHaveURL(/dashboard\/index/);
  });

  test('INF05: recusa a troca com senha atual incorreta', async ({ loginPage, user }) => {
    await loginPage.goto('pim/updatePassword');
    await loginPage.input('Current Password').fill('SenhaErrada1!');
    await loginPage.input('Password').fill(`${user.password}Nova2`);
    await loginPage.input('Confirm Password').fill(`${user.password}Nova2`);
    await loginPage.save();

    await expect(loginPage.toast).toContainText('Current Password is Incorrect');
  });
});
