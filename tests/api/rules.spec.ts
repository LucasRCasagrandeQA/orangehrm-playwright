import { ApiClient } from '../../src/api-client';
import { buildCandidate, futureDates } from '../../src/data';
import { expect, test } from '../../src/fixtures';

const { tuesday, wednesday, nextTuesday, saturday } = futureDates();

test.describe('Regras de negócio pela API', () => {
  test('REG01: licença repetida, acima do saldo ou em dia sem trabalho é recusada', async ({ api, member }) => {
    const type = await api.grantLeave(member.employee.empNumber, tuesday, 2);
    expect((await member.api.requestLeave(type.id, tuesday)).status()).toBe(200);

    for (const { from, to, message } of [
      { from: tuesday, to: tuesday, message: 'Overlapping Leave Request Found' },
      { from: wednesday, to: nextTuesday, message: 'Leave Balance Exceeded' },
      { from: saturday, to: saturday, message: 'Failed to Submit: No Working Days Selected' },
    ]) {
      const response = await member.api.requestLeave(type.id, from, to);
      expect(response.status(), message).toBe(400);
      expect((await response.json()).error.message).toBe(message);
    }
  });

  test('REG02: funcionário não aprova a própria licença', async ({ api, member }) => {
    const type = await api.grantLeave(member.employee.empNumber, tuesday, 1);
    const { data } = await (await member.api.requestLeave(type.id, tuesday)).json();
    const response = await member.api.put(`leave/employees/leave-requests/${data.id}`, { action: 'APPROVE' });

    expect(response.status()).toBe(400);
    expect((await response.json()).error.message).toBe('Performed action not allowed');
  });

  for (const amount of [-5, 0, 'abc']) {
    test(`REG03: despesa com valor ${amount} é recusada`, async ({ key, member }) => {
      const response = await member.api.addExpense(await member.api.createClaim(key), amount);

      expect(response.status()).toBe(422);
      expect((await response.json()).error.data.invalidParamKeys).toEqual(['amount']);
    });
  }

  test('REG04: funcionário não aprova o próprio reembolso nem altera depois de enviar', async ({ key, member }) => {
    const id = await member.api.createClaim(key);
    expect((await member.api.addExpense(id, 10.5)).status()).toBe(200);
    expect((await member.api.put(`claim/requests/${id}/action`, { action: 'APPROVE' })).status()).toBe(403);

    expect((await member.api.put(`claim/requests/${id}/action`, { action: 'SUBMIT' })).status()).toBe(200);
    expect((await member.api.addExpense(id, 1)).status()).toBe(403);
  });

  test('REG05: ponto recusa entrada dupla, saída antes da entrada e sobreposição', async ({ member }) => {
    const day = '2026-12-01';
    expect((await member.api.punch('in', day, '09:00')).status()).toBe(200);
    expect((await member.api.punch('in', day, '10:00')).status(), 'entrada dupla').toBe(400);
    expect((await member.api.punch('out', day, '08:00')).status(), 'saída antes da entrada').toBe(400);
    expect((await member.api.punch('out', day, '12:00')).status()).toBe(200);
    expect((await member.api.punch('in', day, '10:00')).status(), 'sobreposição').toBe(400);
  });

  test('REG06: anexo aceita texto e recusa executável', async ({ member }) => {
    const attach = (name: string, type: string, content: string) =>
      member.api.post(`pim/employees/${member.employee.empNumber}/screen/personal/attachments`, {
        attachment: { name, type, size: content.length, base64: Buffer.from(content).toString('base64') },
        description: null,
      });

    expect((await attach('qa.txt', 'text/plain', 'teste')).status()).toBe(200);
    expect((await attach('qa.exe', 'application/x-msdownload', 'MZ')).status()).toBe(422);
  });

  test('REG07: funcionário não altera o próprio cargo', async ({ member }) => {
    const response = await member.api.put(`pim/employees/${member.employee.empNumber}/job-details`, { jobTitleId: 1 });

    expect(response.status()).toBe(403);
  });

  test('REG08: candidato não pula etapas e a recusa fica no histórico', async ({ api, jobKey, employee }) => {
    const job = (await (await api.createJobTitle(jobKey)).json()).data;
    const vacancy = (await (await api.createVacancy(jobKey, job.id, employee.empNumber)).json()).data;
    const created = await api.post('recruitment/candidates', { ...buildCandidate(jobKey), vacancyId: vacancy.id });
    const path = `recruitment/candidates/${(await created.json()).data.id}`;

    expect((await api.put(`${path}/hire`, { note: null })).status(), 'contratação direta').toBe(403);
    expect((await api.put(`${path}/shortlist`, { note: null })).status()).toBe(200);
    expect((await api.put(`${path}/reject`, { note: null })).status()).toBe(200);
    const { data } = await (await api.get(`${path}/history`)).json();
    expect(data.map((item: { action: { label: string } }) => item.action.label)).toEqual([
      'Rejected',
      'Shortlisted',
      'Application Initiated',
      'Added',
    ]);
  });
});

test.describe('Dados de outro funcionário pela API', () => {
  test.use({ storageState: async ({ ess }, use) => use(ess.session) });

  test('REG09: contatos e anexos são negados', async ({ request, employee }) => {
    const base = `pim/employees/${employee.empNumber}`;
    for (const path of [`${base}/emergency-contacts`, `${base}/screen/personal/attachments`]) {
      expect([403, 422], path).toContain((await new ApiClient(request).get(path)).status());
    }
  });

  test('REG10: reembolso e licença são negados', async ({ request, api, key, member }) => {
    const type = await api.grantLeave(member.employee.empNumber, tuesday, 1);
    const leave = (await (await member.api.requestLeave(type.id, tuesday)).json()).data;
    const claim = await member.api.createClaim(key);
    const stranger = new ApiClient(request);

    expect((await member.api.get(`claim/requests/${claim}`)).status(), 'o dono lê').toBe(200);
    expect((await stranger.get(`claim/requests/${claim}`)).status()).toBe(403);
    expect((await stranger.get(`leave/leave-requests/${leave.id}/leaves`)).status()).toBe(403);
  });
});
