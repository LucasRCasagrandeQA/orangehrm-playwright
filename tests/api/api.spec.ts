import { ApiClient } from '../../src/api-client';
import { buildCandidate, buildEmployee, uniqueKey } from '../../src/data';
import { expect, signedOut, test } from '../../src/fixtures';

const invalid = (field: string) => ({ error: { message: 'Invalid Parameter', data: { invalidParamKeys: [field] } } });

test.describe('API sem sessão', () => {
  test.use({ storageState: signedOut });

  for (const path of ['pim/employees', 'admin/users', 'recruitment/candidates']) {
    test(`API01: ${path} responde 401`, async ({ request }) => {
      const response = await new ApiClient(request).get(path);

      expect(response.status()).toBe(401);
      expect(await response.json()).toMatchObject({ error: { message: 'Session expired' } });
    });
  }
});

test.describe('API', () => {
  test('API02: cria, lê, altera e exclui funcionário', async ({ api, key }) => {
    const employee = await api.createEmployee(key);
    const path = `pim/employees/${employee.empNumber}/personal-details`;
    const { data } = await (await api.get(path)).json();
    expect(data).toMatchObject(employee);

    const updated = await api.put(path, {
      firstName: employee.firstName,
      middleName: '',
      lastName: 'Alterado',
      employeeId: key,
      otherId: '',
      drivingLicenseNo: '',
      drivingLicenseExpiredDate: null,
      gender: null,
      maritalStatus: '',
      birthday: '1990-05-20',
      nationalityId: null,
    });
    expect(updated.status()).toBe(200);
    expect((await (await api.get(path)).json()).data).toMatchObject({ lastName: 'Alterado', birthday: '1990-05-20' });

    expect((await api.delete('pim/employees', [employee.empNumber])).status()).toBe(200);
    expect((await api.delete('pim/employees', [employee.empNumber])).status(), 'segunda exclusão').toBe(404);
  });

  for (const { title, change, field } of [
    { title: 'nome vazio', change: { firstName: '' }, field: 'firstName' },
    { title: 'nome só com espaços', change: { firstName: '   ' }, field: 'firstName' },
    { title: 'nome com 31 caracteres', change: { firstName: 'a'.repeat(31) }, field: 'firstName' },
  ]) {
    test(`API03: recusa funcionário com ${title}`, async ({ api, key }) => {
      const response = await api.post('pim/employees', { ...buildEmployee(key), middleName: '', empPicture: null, ...change });

      expect(response.status()).toBe(422);
      expect(await response.json()).toMatchObject(invalid(field));
    });
  }

  test('API04: recusa número de funcionário repetido', async ({ api, employee }) => {
    const response = await api.post('pim/employees', { ...buildEmployee(employee.employeeId), middleName: '', empPicture: null });

    expect(response.status()).toBe(422);
    expect(await response.json()).toMatchObject(invalid('employeeId'));
  });

  test('API05: a paginação respeita o limite e não repete registro', async ({ api, employee }) => {
    // Outro registro próprio garante duas páginas mesmo com a base recém-restaurada.
    const second = uniqueKey();
    try {
      await api.createEmployee(second);
      const page = async (offset: number) => (await (await api.get('pim/employees', { limit: 1, offset })).json()).data;
      const [first, next] = [await page(0), await page(1)];

      expect(first).toHaveLength(1);
      expect(next).toHaveLength(1);
      expect(next[0].empNumber).not.toBe(first[0].empNumber);
    } finally {
      await api.cleanUp(second);
    }
  });

  test('API06: a consulta de usuários não devolve a senha', async ({ api, user }) => {
    const response = await api.get('admin/users', { username: user.username });
    const body = await response.text();

    expect(JSON.parse(body).meta.total).toBe(1);
    expect(body).not.toContain(user.password);
    expect(body.toLowerCase()).not.toContain('password');
  });

  test('API07: recusa usuário com senha fraca mesmo sem passar pela tela', async ({ api, key, employee }) => {
    const response = await api.post('admin/users', {
      username: `qa${key}`,
      password: '123',
      status: true,
      userRoleId: 2,
      empNumber: employee.empNumber,
    });

    expect(response.status()).toBe(422);
    expect(await response.json()).toMatchObject(invalid('password'));
  });

  for (const { change, field } of [
    { change: { email: 'semarroba' }, field: 'email' },
    { change: { contactNumber: 'abc' }, field: 'contactNumber' },
  ]) {
    test(`API08: recusa candidato com ${field} inválido`, async ({ api, key }) => {
      const response = await api.post('recruitment/candidates', { ...buildCandidate(key), ...change });

      expect(response.status()).toBe(422);
      expect(await response.json()).toMatchObject(invalid(field));
    });
  }

  test('API09: recusa período de licença invertido', async ({ api }) => {
    const response = await api.get('leave/employees/leave-requests', { fromDate: '2026-12-31', toDate: '2026-01-01' });

    expect(response.status()).toBe(422);
    expect(await response.json()).toMatchObject(invalid('fromDate'));
  });
});
