import { ApiClient } from '../../src/api-client';
import { futureDates } from '../../src/data';
import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

const adminRoleId = 1;

/** `member` é a vítima e `ess` é o colega curioso. Os dois são contas fictícias criadas pela suíte. */
test.describe('Controle de acesso', () => {
  test.describe('funcionário comum', () => {
    test.use({ storageState: async ({ ess }, use) => use(ess.session) });

    for (const section of [
      'personal-details',
      'emergency-contacts',
      'dependents',
      'immigrations',
      'job-details',
      'salary-components',
      'memberships',
      'supervisors',
      'educations',
      'skills',
    ]) {
      test(`SEC12: não lê ${section} de um colega`, async ({ request, member }) => {
        const path = `pim/employees/${member.employee.empNumber}/${section}`;
        expect((await member.api.get(path)).status(), 'o dono lê').toBe(200);

        expect([403, 422]).toContain((await new ApiClient(request).get(path)).status());
      });
    }

    test('SEC13: não altera os dados de um colega', async ({ request, api, employee }) => {
      const path = `pim/employees/${employee.empNumber}/personal-details`;
      const response = await new ApiClient(request).put(path, {
        firstName: 'Invadido',
        middleName: '',
        lastName: 'Invadido',
        employeeId: employee.employeeId,
        otherId: '',
        drivingLicenseNo: '',
        drivingLicenseExpiredDate: null,
        gender: null,
        maritalStatus: '',
        birthday: null,
        nationalityId: null,
      });

      expect([403, 422]).toContain(response.status());
      expect((await (await api.get(path)).json()).data).toMatchObject(employee);
    });

    test('SEC14: não se promove a administrador nem cria um', async ({ api, member, user, key }) => {
      const find = async () => (await (await api.get('admin/users', { username: user.username })).json()).data[0];
      const { id } = await find();
      const account = { status: true, userRoleId: adminRoleId, empNumber: member.employee.empNumber };
      const promote = await member.api.put(`admin/users/${id}`, {
        ...account,
        username: user.username,
        password: '',
        changePassword: false,
      });
      const create = await member.api.post('admin/users', { ...account, username: `qb${key}`, password: user.password });

      expect([promote.status(), create.status()]).toEqual([403, 403]);
      expect((await find()).userRole.name).toBe('ESS');
    });

    test('SEC15: não exclui funcionário nem usuário', async ({ request, api, employee, user }) => {
      const colleague = new ApiClient(request);
      const find = async () => (await (await api.get('admin/users', { username: user.username })).json()).data;
      const [{ id }] = await find();

      expect((await colleague.delete('pim/employees', [employee.empNumber])).status()).toBe(403);
      expect((await colleague.delete('admin/users', [id])).status()).toBe(403);
      expect(await find()).toHaveLength(1);
    });

    test('SEC16: não dá saldo de licença nem salário a si mesmo', async ({ member }) => {
      const { empNumber } = member.employee;
      const { tuesday } = futureDates();
      const leave = await member.api.post('leave/leave-entitlements', {
        empNumber,
        leaveTypeId: 1,
        fromDate: tuesday,
        toDate: tuesday,
        entitlement: '5',
      });
      const salary = await member.api.post(`pim/employees/${empNumber}/salary-components`, {
        salaryComponent: 'QA',
        salaryAmount: '1',
        currencyId: 'BRL',
      });

      expect([leave.status(), salary.status()]).toEqual([403, 403]);
    });

    for (const path of [
      'admin/email-configuration',
      'admin/ldap-config',
      'admin/oauth-clients',
      'admin/modules',
      'leave/employees/leave-requests',
      'claim/employees/requests',
      'time/employees/timesheets/list',
    ]) {
      test(`SEC17: a API nega ${path}`, async ({ request }) => {
        expect((await new ApiClient(request).get(path)).status()).toBe(403);
      });
    }

    for (const path of [
      'admin/listMailConfiguration',
      'admin/registerOAuthClient',
      'maintenance/purgeEmployee',
      'maintenance/accessEmployeeData',
      'leave/addLeaveEntitlement',
      'pim/definePredefinedReport',
      'time/viewEmployeeTimesheet',
    ]) {
      test(`SEC18: a tela ${path} é negada`, async ({ request }) => {
        expect((await request.get(`/web/index.php/${path}`)).status()).toBe(403);
      });
    }
  });

  test('SEC19: a manutenção pede a senha de novo até para o administrador', async ({ page }) => {
    await new BasePage(page).goto('maintenance/purgeEmployee');

    await expect(page.getByRole('heading', { name: 'Administrator Access' })).toBeVisible();
    await expect(page.locator('input[type=password]')).toBeVisible();
  });
});
