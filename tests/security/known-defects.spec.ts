import { expect, test } from '../../src/fixtures';

/** Cada teste descreve o comportamento correto e hoje falha por um defeito do site. */
test.describe('Defeitos conhecidos de segurança', () => {
  test('D10: deveria recusar senha igual ao nome de usuário', async ({ api, key, employee }) => {
    // O nome leva `qa` e a chave para a limpeza encontrar o usuário. A senha precisa de maiúscula, número e símbolo.
    const same = `qa${key}A1!`;
    const response = await api.post('admin/users', {
      username: same,
      password: same,
      status: true,
      userRoleId: 2,
      empNumber: employee.empNumber,
    });
    expect([200, 422]).toContain(response.status());
    if (response.ok()) await api.delete('admin/users', [(await response.json()).data.id]);

    test.fail();
    expect(response.status()).toBe(422);
  });

  test('D11: deveria impedir que outro site abra o sistema em um quadro', async ({ visitor }) => {
    const headers = (await visitor.get('/web/index.php/auth/login')).headers();
    expect(headers['content-security-policy']).toBeTruthy();

    test.fail();
    expect(`${headers['x-frame-options'] ?? ''} ${headers['content-security-policy']}`).toMatch(/DENY|SAMEORIGIN|frame-ancestors/i);
  });

  test('D12: o anexo pessoal não deveria ir para cache público', async ({ enter, user, member }) => {
    const { empNumber } = member.employee;
    const { id } = (await (await member.api.attach(empNumber, 'qa.txt', 'text/plain')).json()).data;
    const response = await (await enter(user)).get(`/web/index.php/pim/viewAttachment/empNumber/${empNumber}/attachId/${id}`);
    expect(response.status()).toBe(200);

    test.fail();
    expect(response.headers()['cache-control']).not.toContain('public');
  });

  test('D13: a política de conteúdo não deveria liberar script embutido nem eval', async ({ visitor }) => {
    const policy = (await visitor.get('/web/index.php/auth/login')).headers()['content-security-policy'];
    expect(policy).toContain('default-src');

    test.fail();
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval/);
  });

  test('D14: o cabeçalho Server não deveria mostrar a versão', async ({ visitor }) => {
    const { server } = (await visitor.get('/web/index.php/auth/login')).headers();
    expect(server).toBeTruthy();

    test.fail();
    expect(server).not.toMatch(/\d/);
  });

  test('D15: a API deveria recusar os campos que a tela bloqueia para o funcionário', async ({ api, member }) => {
    const { empNumber, firstName, lastName, employeeId } = member.employee;
    const path = `pim/employees/${empNumber}/personal-details`;
    const response = await member.api.put(path, {
      firstName,
      middleName: '',
      lastName,
      employeeId: `${employeeId}X`,
      otherId: '',
      drivingLicenseNo: '',
      drivingLicenseExpiredDate: null,
      gender: null,
      maritalStatus: '',
      birthday: '1990-01-01',
      nationalityId: null,
    });
    expect([200, 403, 422]).toContain(response.status());
    const { data } = await (await api.get(path)).json();
    expect(data.empNumber).toBe(empNumber);

    test.fail();
    expect({ employeeId: data.employeeId, birthday: data.birthday }).toEqual({ employeeId, birthday: null });
  });
});
