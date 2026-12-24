import { ApiClient } from '../../src/api-client';
import { buildEmployee } from '../../src/data';
import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

test.describe('Permissões do usuário comum (ESS)', () => {
  test.use({ storageState: async ({ ess }, use) => use(ess.session) });

  test('PER01: o menu não mostra as áreas de administração', async ({ page }) => {
    const screen = new BasePage(page);
    await screen.goto('dashboard/index');

    await expect(screen.menuItems.filter({ hasText: 'My Info' })).toBeVisible();
    for (const item of ['Admin', 'PIM', 'Recruitment', 'Maintenance']) {
      await expect(screen.menuItems.filter({ hasText: item }), item).toHaveCount(0);
    }
  });

  for (const path of ['admin/viewSystemUsers', 'pim/viewEmployeeList', 'pim/addEmployee', 'recruitment/viewCandidates']) {
    test(`PER02: abrir ${path} pelo endereço é negado`, async ({ page }) => {
      const response = await new BasePage(page).goto(path);

      expect(response!.status()).toBe(403);
      await expect(page.getByText('Credential Required')).toBeVisible();
    });
  }

  for (const path of ['admin/users', 'recruitment/candidates']) {
    test(`PER03: a API nega a leitura de ${path}`, async ({ request }) => {
      expect((await new ApiClient(request).get(path)).status()).toBe(403);
    });
  }

  test('PER04: a API entrega só os dados pessoais do próprio usuário', async ({ request, ess, employee }) => {
    const essApi = new ApiClient(request);
    const own = await essApi.get(`pim/employees/${ess.employee.empNumber}/personal-details`);
    expect(own.status()).toBe(200);
    expect((await own.json()).data.employeeId).toBe(ess.employee.employeeId);

    const other = await essApi.get(`pim/employees/${employee.empNumber}/personal-details`);
    expect([403, 422]).toContain(other.status());
    expect(await other.text()).not.toContain(employee.employeeId);
  });

  test('PER05: a API nega o cadastro de funcionário', async ({ request, api, key }) => {
    const response = await new ApiClient(request).post('pim/employees', { ...buildEmployee(key), middleName: '', empPicture: null });

    expect(response.status()).toBe(403);
    expect((await (await api.get('pim/employees', { nameOrId: key })).json()).meta.total).toBe(0);
  });
});
