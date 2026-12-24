import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

test.describe('Arquivos e conteúdo', () => {
  test('SEC20: só o dono baixa o anexo', async ({ enter, user, visitor, member, playwright, baseURL, ess }) => {
    const { empNumber } = member.employee;
    const { id } = (await (await member.api.attach(empNumber, 'qa.txt', 'text/plain', 'conteudo privado')).json()).data;
    const path = `/web/index.php/pim/viewAttachment/empNumber/${empNumber}/attachId/${id}`;
    const own = await (await enter(user)).get(path);
    expect(own.status()).toBe(200);
    expect(await own.text()).toBe('conteudo privado');

    const colleague = await playwright.request.newContext({ baseURL, storageState: ess.session });
    const denied = await colleague.get(path);
    expect(denied.status()).toBeGreaterThanOrEqual(400);
    expect(await denied.text()).not.toContain('conteudo privado');
    await colleague.dispose();

    const anonymous = await visitor.get(path);
    expect(anonymous.url()).toContain('/auth/login');
    expect(await anonymous.text()).not.toContain('conteudo privado');
  });

  test('SEC21: o anexo é baixado, nunca aberto como página', async ({ enter, user, member }) => {
    const { empNumber } = member.employee;
    const { id } = (await (await member.api.attach(empNumber, 'qa.txt', 'text/plain')).json()).data;
    const response = await (await enter(user)).get(`/web/index.php/pim/viewAttachment/empNumber/${empNumber}/attachId/${id}`);

    expect(response.headers()['content-disposition']).toMatch(/^attachment;/);
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
  });

  for (const { name, type } of [
    { name: 'qa.html', type: 'text/html' },
    { name: 'qa.svg', type: 'image/svg+xml' },
    { name: 'qa.php', type: 'text/plain' },
    { name: 'qa.exe', type: 'text/plain' },
  ]) {
    test(`SEC22: recusa anexo ${name} enviado como ${type}`, async ({ member }) => {
      const response = await member.api.attach(member.employee.empNumber, name, type);

      expect(response.status()).toBe(422);
      expect((await response.json()).error.data.invalidParamKeys).toEqual(['attachment']);
    });
  }

  test('SEC23: a foto do funcionário exige sessão', async ({ visitor, employee }) => {
    const response = await visitor.get(`/web/index.php/pim/viewPhoto/empNumber/${employee.empNumber}`);

    expect(response.url()).toContain('/auth/login');
    expect(response.headers()['content-type']).not.toContain('image');
  });

  test('SEC24: HTML gravado em contato e em cargo aparece como texto', async ({ page, api, employee, jobKey }) => {
    const html = `<b>${jobKey}</b>`;
    const contact = await api.post(`pim/employees/${employee.empNumber}/emergency-contacts`, {
      name: html,
      relationship: 'Irmã',
      homePhone: '11 5555-0100',
      mobilePhone: '',
      officePhone: '',
    });
    const job = await api.post('admin/job-titles', { title: html, description: '', specification: null, note: '' });
    expect([contact.status(), job.status()]).toEqual([200, 200]);

    const screen = new BasePage(page);
    for (const path of [`pim/viewEmergencyContacts/empNumber/${employee.empNumber}`, 'admin/viewJobTitleList']) {
      await screen.goto(path);
      const row = screen.rows.filter({ hasText: jobKey });
      await expect(row, path).toContainText(html);
      await expect(row.locator('b'), path).toHaveCount(0);
    }
  });
});
