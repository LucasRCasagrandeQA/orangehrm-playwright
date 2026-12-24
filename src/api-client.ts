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

  /** Apaga usuário, funcionário e candidato que tenham a chave do teste. */
  async cleanUp(key: string) {
    const targets: { path: string; params: Record<string, string>; id: string }[] = [
      { path: 'admin/users', params: { username: buildCredentials(key).username }, id: 'id' },
      { path: 'pim/employees', params: { nameOrId: key }, id: 'empNumber' },
      { path: 'recruitment/candidates', params: { candidateName: key }, id: 'id' },
    ];
    for (const { path, params, id } of targets) {
      const found = await this.get(path, params);
      expect(found.status(), `busca de limpeza em ${path}`).toBe(200);
      const records: Record<string, unknown>[] = (await found.json()).data;
      // Confere a chave antes de apagar: a base é compartilhada.
      const ids = records.filter((record) => JSON.stringify(record).includes(key)).map((record) => record[id] as number);
      if (ids.length > 0) expect((await this.delete(path, ids)).status(), `limpeza em ${path}`).toBe(200);
    }
  }
}
