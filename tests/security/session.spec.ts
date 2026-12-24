import { ApiClient } from '../../src/api-client';
import { expect, signedOut, test } from '../../src/fixtures';

const loginPath = '/web/index.php/auth/login';
const validatePath = '/web/index.php/auth/validate';
const readToken = (html: string) => html.match(/:token="&quot;(.+?)&quot;"/)![1];

test.describe('Sessão e login', () => {
  test('SEC01: o cookie de sessão é HttpOnly, Secure e SameSite', async ({ visitor }) => {
    await visitor.get(loginPath);
    const { cookies } = await visitor.storageState();

    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });
  });

  test('SEC02: o identificador da sessão muda no login e o antigo não vale', async ({ playwright, baseURL, visitor, user, employee }) => {
    const token = readToken(await (await visitor.get(loginPath)).text());
    const before = await visitor.storageState();
    const response = await visitor.post(validatePath, { form: { _token: token, ...user } });
    expect(response.url()).toContain('/dashboard/index');

    expect((await visitor.storageState()).cookies[0].value).not.toBe(before.cookies[0].value);
    const path = `pim/employees/${employee.empNumber}/personal-details`;
    expect((await new ApiClient(visitor).get(path)).status(), 'sessão nova').toBe(200);
    const old = await playwright.request.newContext({ baseURL, storageState: before });
    expect((await new ApiClient(old).get(path)).status(), 'sessão antiga').toBe(401);
    await old.dispose();
  });

  for (const { title, extra } of [
    { title: 'sem token', extra: {} },
    { title: 'com token inválido', extra: { _token: 'invalido' } },
  ]) {
    test(`SEC03: recusa login ${title} contra CSRF, mesmo com a senha certa`, async ({ visitor, user }) => {
      await visitor.get(loginPath);
      const response = await visitor.post(validatePath, { form: { ...extra, ...user } });

      expect(response.url()).toContain('/auth/login');
      expect((await new ApiClient(visitor).get('pim/employees')).status()).toBe(401);
    });
  }

  test('SEC04: não aceita login por GET, que deixaria a senha no endereço', async ({ visitor }) => {
    expect((await visitor.get(validatePath)).status()).toBe(405);
  });

  test('SEC05: trocar a senha encerra as outras sessões do usuário', async ({ enter, user, employee }) => {
    const path = `pim/employees/${employee.empNumber}/personal-details`;
    const [first, second] = [new ApiClient(await enter(user)), new ApiClient(await enter(user))];
    expect((await second.get(path)).status(), 'antes').toBe(200);

    expect((await first.changePassword(user.password, `${user.password}Nova2`)).status()).toBe(200);
    expect((await second.get(path)).status(), 'depois').toBe(401);
  });

  for (const action of ['desativar', 'excluir']) {
    test(`SEC06: ${action} o usuário encerra a sessão aberta`, async ({ api, member, user }) => {
      const path = `pim/employees/${member.employee.empNumber}/personal-details`;
      expect((await member.api.get(path)).status(), 'antes').toBe(200);
      const { id } = (await (await api.get('admin/users', { username: user.username })).json()).data[0];
      const response =
        action === 'excluir'
          ? await api.delete('admin/users', [id])
          : await api.put(`admin/users/${id}`, {
              username: user.username,
              password: '',
              changePassword: false,
              status: false,
              userRoleId: 2,
              empNumber: member.employee.empNumber,
            });
      expect(response.status()).toBe(200);

      expect((await member.api.get(path)).status(), 'depois').toBe(401);
    });
  }

  test('SEC07: a API só troca a senha com a atual correta e uma nova forte', async ({ enter, user }) => {
    const api = new ApiClient(await enter(user));
    const strong = `${user.password}Nova2`;

    for (const { current, next, field } of [
      { current: 'SenhaErrada1!', next: strong, field: 'currentPassword' },
      { current: '', next: strong, field: 'currentPassword' },
      { current: user.password, next: '123', field: 'newPassword' },
    ]) {
      const response = await api.changePassword(current, next);
      expect(response.status()).toBe(422);
      expect((await response.json()).error.data.invalidParamKeys).toEqual([field]);
    }
    await enter(user);
  });

  test('SEC08: a recuperação de senha não revela se o usuário existe', async ({ playwright, baseURL, user, key }) => {
    const ask = async (username: string) => {
      const request = await playwright.request.newContext({ baseURL, storageState: signedOut });
      const form = await (await request.get('/web/index.php/auth/requestPasswordResetCode')).text();
      const response = await request.post('/web/index.php/auth/requestResetPassword', {
        form: { _token: readToken(form), username },
      });
      const answer = { status: response.status(), url: response.url(), body: await response.text() };
      await request.dispose();
      expect(answer.body).not.toContain(username);
      return answer;
    };

    expect(await ask(user.username)).toEqual(await ask(`naoexiste${key}`));
  });

  test.describe('na tela', () => {
    test.use({ storageState: signedOut });

    test('SEC09: a senha fica oculta e não aparece no endereço', async ({ page, loginPage, user }) => {
      const urls: string[] = [];
      page.on('request', (request) => urls.push(request.url()));
      await loginPage.open();
      await expect(loginPage.password).toHaveAttribute('type', 'password');
      await loginPage.signIn(user);
      await expect(page).toHaveURL(/dashboard\/index/);

      expect(urls.filter((url) => decodeURIComponent(url).includes(user.password))).toEqual([]);
    });

    test('SEC10: voltar no navegador depois de sair não mostra dados', async ({ page, loginPage, user, employee }) => {
      await loginPage.open();
      await loginPage.signIn(user);
      await expect(page).toHaveURL(/dashboard\/index/);
      await loginPage.goto(`pim/viewPersonalDetails/empNumber/${employee.empNumber}`);
      await expect(page.getByPlaceholder('First Name')).toHaveValue(employee.firstName);
      await loginPage.signOut();
      await expect(page).toHaveURL(/auth\/login/);

      await page.goBack();
      await expect(loginPage.submit).toBeVisible();
      await expect(page.getByPlaceholder('First Name')).toHaveCount(0);
    });

    test('SEC11: HTML digitado no usuário não vira elemento na tela de login', async ({ page, loginPage, key }) => {
      await loginPage.open();
      await loginPage.signIn({ username: `<b>${key}</b>`, password: 'SenhaErrada1!' });
      await expect(loginPage.alert).toHaveText('Invalid credentials');

      await expect(page.locator('b').filter({ hasText: key })).toHaveCount(0);
    });
  });
});
