import { ApiClient } from '../../src/api-client';
import { expect, test } from '../../src/fixtures';

const internals = /stack trace|exception|\/var\/www|\.php(:| on line)|SQLSTATE/i;

test.describe('Servidor', () => {
  test('SEC25: exige HTTPS por pelo menos um ano e bloqueia adivinhação de tipo', async ({ visitor }) => {
    const headers = (await visitor.get('/web/index.php/auth/login')).headers();

    expect(Number(headers['strict-transport-security']?.match(/max-age=(\d+)/)?.[1])).toBeGreaterThanOrEqual(31_536_000);
    expect(headers['x-content-type-options']).toBe('nosniff');
  });

  test('SEC26: dados pessoais não ficam em cache compartilhado', async ({ enter, user, employee }) => {
    const request = await enter(user);
    for (const path of [`api/v2/pim/employees/${employee.empNumber}/personal-details`, 'dashboard/index']) {
      const response = await request.get(`/web/index.php/${path}`);
      expect(response.status()).toBe(200);
      expect(response.headers()['cache-control'], path).toMatch(/private|no-store/);
    }
  });

  test('SEC27: a API não libera leitura para outro site', async ({ enter, user }) => {
    const response = await (await enter(user)).get('/web/index.php/api/v2/pim/employees', {
      headers: { Origin: 'https://example.com' },
    });

    expect(response.headers()['access-control-allow-origin']).toBeUndefined();
  });

  test('SEC28: erros não revelam detalhes internos', async ({ enter, user, employee }) => {
    const request = await enter(user);
    const malformed = await request.put(`/web/index.php/api/v2/pim/employees/${employee.empNumber}/personal-details`, {
      headers: { 'content-type': 'application/json' },
      data: Buffer.from('{quebrado'),
    });
    const missing = await request.get('/web/index.php/nao/existe');

    expect([malformed.status(), missing.status()]).toEqual([422, 404]);
    expect(await malformed.text()).not.toMatch(internals);
    expect(await missing.text()).not.toMatch(internals);
  });

  test('SEC29: a API recusa sessão inventada', async ({ playwright, baseURL }) => {
    const request = await playwright.request.newContext({
      baseURL,
      storageState: { cookies: [], origins: [] },
      extraHTTPHeaders: { Cookie: 'orangehrm=sessaoinventada' },
    });

    expect((await new ApiClient(request).get('admin/users')).status()).toBe(401);
    await request.dispose();
  });
});
