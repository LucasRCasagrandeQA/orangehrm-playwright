import { type APIRequestContext, test as base, expect, type PlaywrightWorkerArgs } from '@playwright/test';
import { ApiClient, type Employee } from './api-client';
import { admin, type Credentials, uniqueKey } from './data';
import { CandidatePage } from './pages/candidate-page';
import { EmployeePage } from './pages/employee-page';
import { LeavePage } from './pages/leave-page';
import { LoginPage } from './pages/login-page';
import { UserPage } from './pages/user-page';

type Session = Awaited<ReturnType<typeof signIn>>;

type WorkerFixtures = {
  siteUrl: string;
  adminSession: Session;
  adminApi: ApiClient;
  /** Usuário comum (ESS) com sessão aberta. É o mesmo em todos os testes do worker. */
  ess: { employee: Employee; session: Session };
};

type TestFixtures = {
  /** Chave única do teste. No fim, tudo o que tiver a chave é apagado. */
  key: string;
  /** API com a sessão do Admin. */
  api: ApiClient;
  /** Funcionário já cadastrado pela API. */
  employee: Employee;
  /** Usuário comum já cadastrado pela API, ligado a `employee`. */
  user: Credentials;
  /** Funcionário com sessão própria, para testes que gravam dados dele. */
  member: { employee: Employee; session: Session; api: ApiClient };
  /** Abre uma sessão nova e independente para o usuário. */
  enter: (credentials: Credentials) => Promise<APIRequestContext>;
  /** Requisições sem sessão nenhuma. */
  visitor: APIRequestContext;
  /** A mesma chave. No fim, apaga também vagas e cargos. */
  jobKey: string;
  loginPage: LoginPage;
  employeePage: EmployeePage;
  userPage: UserPage;
  leavePage: LeavePage;
  candidatePage: CandidatePage;
};

/** Entra pelo mesmo formulário da tela, sem abrir o navegador. */
async function signIn(playwright: PlaywrightWorkerArgs['playwright'], baseURL: string, credentials: Credentials) {
  // Sem a sessão vazia, o contexto herdaria a do teste e continuaria como Admin.
  const request = await playwright.request.newContext({ baseURL, storageState: signedOut });
  await expect(async () => {
    const page = await (await request.get('/web/index.php/auth/login')).text();
    const token = page.match(/:token="&quot;(.+?)&quot;"/)?.[1] ?? '';
    expect(token).not.toBe('');
    const response = await request.post('/web/index.php/auth/validate', { form: { _token: token, ...credentials } });
    expect(response.url()).toContain('/dashboard/index');
  }, 'abertura da sessão').toPass({ timeout: 80_000 });
  const state = await request.storageState();
  await request.dispose();
  return state;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  siteUrl: [async ({}, use, workerInfo) => use(workerInfo.project.use.baseURL!), { scope: 'worker' }],

  // Uma sessão por worker: o servidor atende em fila as requisições da mesma sessão.
  adminSession: [
    async ({ playwright, siteUrl }, use) => use(await signIn(playwright, siteUrl, admin)),
    { scope: 'worker', timeout: 90_000 },
  ],

  adminApi: [
    async ({ playwright, siteUrl, adminSession }, use) => {
      const request = await playwright.request.newContext({ baseURL: siteUrl, storageState: adminSession });
      await use(new ApiClient(request));
      await request.dispose();
    },
    { scope: 'worker' },
  ],

  ess: [
    async ({ playwright, siteUrl, adminApi }, use) => {
      const key = uniqueKey();
      try {
        const employee = await adminApi.createEmployee(key);
        const credentials = await adminApi.createUser(key, employee.empNumber);
        await use({ employee, session: await signIn(playwright, siteUrl, credentials) });
      } finally {
        await adminApi.cleanUp(key);
      }
    },
    { scope: 'worker', timeout: 90_000 },
  ],

  // Todo teste começa como Admin. Quem precisa de outra sessão troca com `test.use`.
  storageState: async ({ adminSession }, use) => use(adminSession),

  api: async ({ adminApi }, use) => use(adminApi),

  key: async ({ adminApi }, use) => {
    const key = uniqueKey();
    await use(key);
    await adminApi.cleanUp(key);
  },

  employee: async ({ api, key }, use) => use(await api.createEmployee(key)),
  user: async ({ api, key, employee }, use) => use(await api.createUser(key, employee.empNumber)),

  member: async ({ playwright, siteUrl, employee, user }, use) => {
    const session = await signIn(playwright, siteUrl, user);
    const request = await playwright.request.newContext({ baseURL: siteUrl, storageState: session });
    await use({ employee, session, api: new ApiClient(request) });
    await request.dispose();
  },

  enter: async ({ playwright, siteUrl }, use) => {
    const opened: APIRequestContext[] = [];
    await use(async (credentials) => {
      const storageState = await signIn(playwright, siteUrl, credentials);
      opened.push(await playwright.request.newContext({ baseURL: siteUrl, storageState }));
      return opened.at(-1)!;
    });
    for (const request of opened) await request.dispose();
  },

  visitor: async ({ playwright, siteUrl }, use) => {
    const request = await playwright.request.newContext({ baseURL: siteUrl, storageState: signedOut });
    await use(request);
    await request.dispose();
  },

  jobKey: async ({ adminApi, key }, use) => {
    await use(key);
    await adminApi.cleanUpJobs(key);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  employeePage: async ({ page }, use) => use(new EmployeePage(page)),
  userPage: async ({ page }, use) => use(new UserPage(page)),
  leavePage: async ({ page }, use) => use(new LeavePage(page)),
  candidatePage: async ({ page }, use) => use(new CandidatePage(page)),
});

/** Sessão vazia, para testes de visitante. */
export const signedOut = { cookies: [], origins: [] };

export { expect };
