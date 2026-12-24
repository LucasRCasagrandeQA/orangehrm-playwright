import { type APIRequestContext, expect } from '@playwright/test';
import { type Credentials, buildCandidate, buildCredentials, buildEmployee } from './data';

const essRoleId = 2;

export type Employee = ReturnType<typeof buildEmployee> & { empNumber: number };

/** API interna que a própria tela do OrangeHRM usa. */
export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  private send(method: string, path: string, options: { data?: object; params?: Record<string, string | number> } = {}) {
    return this.request.fetch(`/web/index.php/api/v2/${path}`, { method, ...options });
  }

  get(path: string, params?: Record<string, string | number>) {
    return this.send('GET', path, { params });
  }

  post(path: string, data: object) {
    return this.send('POST', path, { data });
  }

  put(path: string, data: object) {
    return this.send('PUT', path, { data });
  }

  delete(path: string, ids: number[]) {
    return this.send('DELETE', path, { data: { ids } });
  }

  async createEmployee(key: string): Promise<Employee> {
    const employee = buildEmployee(key);
    const response = await this.post('pim/employees', { ...employee, middleName: '', empPicture: null });
    expect(response.status(), 'criação do funcionário').toBe(200);
    return { ...employee, empNumber: (await response.json()).data.empNumber };
  }

  /** Cria um usuário comum (ESS) ligado ao funcionário. */
  async createUser(key: string, empNumber: number, enabled = true): Promise<Credentials> {
    const credentials = buildCredentials(key);
    const response = await this.post('admin/users', { ...credentials, status: enabled, userRoleId: essRoleId, empNumber });
    expect(response.status(), 'criação do usuário').toBe(200);
    return credentials;
  }

  async createCandidate(key: string) {
    const candidate = buildCandidate(key);
    const response = await this.post('recruitment/candidates', candidate);
    expect(response.status(), 'criação do candidato').toBe(200);
    return { ...candidate, id: (await response.json()).data.id as number };
  }

  /**
   * Dá dias de licença ao funcionário e devolve o tipo usado. O saldo vale no período que contém a data e no atual:
   * a tela só oferece tipos com saldo no período atual, e no fim do ano a data já cai no seguinte.
   */
  async grantLeave(empNumber: number, date: string, days: number): Promise<{ id: number; name: string }> {
    type Period = { startDate: string; endDate: string };
    const { data, meta } = await (await this.get('leave/leave-periods')).json();
    const target = (data as Period[]).find(({ startDate, endDate }) => startDate <= date && date <= endDate)!;
    const current: Period = meta.currentLeavePeriod;
    const type = (await (await this.get('leave/leave-types', { limit: 0 })).json()).data[0];
    for (const period of target.startDate === current.startDate ? [target] : [current, target]) {
      const response = await this.post('leave/leave-entitlements', {
        empNumber,
        leaveTypeId: type.id,
        fromDate: period.startDate,
        toDate: period.endDate,
        entitlement: String(days),
      });
      expect(response.status(), 'saldo de licença').toBe(200);
    }
    return type;
  }

  requestLeave(leaveTypeId: number, fromDate: string, toDate = fromDate) {
    return this.post('leave/leave-requests', { leaveTypeId, fromDate, toDate, comment: null, duration: { type: 'full_day' } });
  }

  async createClaim(key: string): Promise<number> {
    const event = (await (await this.get('claim/events', { limit: 1, status: 'true' })).json()).data[0];
    const response = await this.post('claim/requests', { claimEventId: event.id, currencyId: 'BRL', remarks: `QA${key}` });
    expect(response.status(), 'criação do reembolso').toBe(200);
    return (await response.json()).data.id;
  }

  async addExpense(claimId: number, amount: number | string) {
    const type = (await (await this.get('claim/expenses/types', { limit: 1, status: 'true' })).json()).data[0];
    return this.post(`claim/requests/${claimId}/expenses`, { expenseTypeId: type.id, date: '2026-12-01', amount, note: null });
  }

  attach(empNumber: number, name: string, type: string, content = 'teste') {
    return this.post(`pim/employees/${empNumber}/screen/personal/attachments`, {
      attachment: { name, type, size: content.length, base64: Buffer.from(content).toString('base64') },
      description: null,
    });
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.put('pim/update-password', { currentPassword, newPassword });
  }

  punch(direction: 'in' | 'out', date: string, time: string) {
    const record = { date, time, note: null, timezoneOffset: '-3', timezoneName: 'America/Sao_Paulo' };
    return direction === 'in' ? this.post('attendance/records', record) : this.put('attendance/records', record);
  }

  createJobTitle(key: string) {
    return this.post('admin/job-titles', { title: `QA${key}`, description: '', specification: null, note: '' });
  }

  /** Vaga fora do site público de vagas, para não aparecer a visitantes. */
  createVacancy(key: string, jobTitleId: number, employeeId: number, numOfPositions = 1) {
    return this.post('recruitment/vacancies', {
      name: `QA${key}`,
      jobTitleId,
      employeeId,
      numOfPositions,
      description: '',
      status: true,
      isPublished: false,
    });
  }

  /** Apaga vaga e cargo que tenham a chave do teste. */
  async cleanUpJobs(key: string) {
    for (const path of ['recruitment/vacancies', 'admin/job-titles']) {
      await this.deleteMatches(path, { limit: 0 }, 'id', key);
    }
  }

  /** Apaga usuário, funcionário e candidato que tenham a chave do teste. */
  async cleanUp(key: string) {
    const targets: { path: string; params: Record<string, string>; id: string }[] = [
      { path: 'admin/users', params: { username: buildCredentials(key).username }, id: 'id' },
      { path: 'pim/employees', params: { nameOrId: key }, id: 'empNumber' },
      { path: 'recruitment/candidates', params: { candidateName: key }, id: 'id' },
    ];
    for (const { path, params, id } of targets) await this.deleteMatches(path, params, id, key);
  }

  private async deleteMatches(path: string, params: Record<string, string | number>, id: string, key: string) {
    const found = await this.get(path, params);
    expect(found.status(), `busca de limpeza em ${path}`).toBe(200);
    const records: Record<string, unknown>[] = (await found.json()).data;
    // Confere a chave antes de apagar: a base é compartilhada.
    const ids = records.filter((record) => JSON.stringify(record).includes(key)).map((record) => record[id] as number);
    if (ids.length > 0) expect((await this.delete(path, ids)).status(), `limpeza em ${path}`).toBe(200);
  }
}
