import { buildCandidate, buildEmployee } from '../../src/data';
import { expect, test } from '../../src/fixtures';

/** Cada teste descreve o comportamento correto e hoje falha por um defeito do site. */
test.describe('Defeitos conhecidos da API', () => {
  test('D02: deveria recusar candidatura com data no futuro, como a tela faz', async ({ api, key }) => {
    const response = await api.post('recruitment/candidates', { ...buildCandidate(key), dateOfApplication: '2090-01-15' });
    expect([200, 422]).toContain(response.status());

    test.fail();
    expect(response.status()).toBe(422);
  });

  test('D05: estado civil nulo não deveria causar erro interno', async ({ api, employee }) => {
    const response = await api.put(`pim/employees/${employee.empNumber}/personal-details`, {
      ...buildEmployee(employee.employeeId),
      middleName: '',
      otherId: '',
      drivingLicenseNo: '',
      drivingLicenseExpiredDate: null,
      gender: null,
      maritalStatus: null,
      birthday: null,
      nationalityId: null,
    });
    expect([200, 422, 500]).toContain(response.status());

    test.fail();
    expect(response.status()).not.toBe(500);
  });

  test('D06: deveria recusar vaga com nome repetido, como a tela faz', async ({ api, jobKey, employee }) => {
    const job = (await (await api.createJobTitle(jobKey)).json()).data;
    expect((await api.createVacancy(jobKey, job.id, employee.empNumber)).status()).toBe(200);
    const response = await api.createVacancy(jobKey, job.id, employee.empNumber);
    expect([200, 422]).toContain(response.status());

    test.fail();
    expect(response.status()).toBe(422);
  });

  test('D07: deveria recusar vaga com número negativo de posições, como a tela faz', async ({ api, jobKey, employee }) => {
    const job = (await (await api.createJobTitle(jobKey)).json()).data;
    const response = await api.createVacancy(jobKey, job.id, employee.empNumber, -1);
    expect([200, 422]).toContain(response.status());

    test.fail();
    expect(response.status()).toBe(422);
  });
});
