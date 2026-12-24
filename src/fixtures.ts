import { test as base, type Browser, expect } from '@playwright/test';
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
  loginPage: LoginPage;
  employeePage: EmployeePage;
  userPage: UserPage;
  leavePage: LeavePage;
  candidatePage: CandidatePage;
};

async function signIn(browser: Browser, baseURL: string, credentials: Credentials) {
  const context = await browser.newContext({ baseURL, storageState: undefined });
  const page = await context.newPage();
  const login = new LoginPage(page);
  await expect(async () => {
    await login.open();
    await login.signIn(credentials);
    await page.waitForURL('**/dashboard/index', { timeout: 30_000 });
  }, 'abertura da sessão').toPass({ timeout: 80_000 });
  const state = await context.storageState();
  await context.close();
  return state;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  siteUrl: [async ({}, use, workerInfo) => use(workerInfo.project.use.baseURL!), { scope: 'worker' }],

  // Uma sessão por worker: o servidor atende em fila as requisições da mesma sessão.
  adminSession: [
    async ({ browser, siteUrl }, use) => use(await signIn(browser, siteUrl, admin)),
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
    async ({ browser, siteUrl, adminApi }, use) => {
      const key = uniqueKey();
      try {
        const employee = await adminApi.createEmployee(key);
        const credentials = await adminApi.createUser(key, employee.empNumber);
        await use({ employee, session: await signIn(browser, siteUrl, credentials) });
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

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  employeePage: async ({ page }, use) => use(new EmployeePage(page)),
  userPage: async ({ page }, use) => use(new UserPage(page)),
  leavePage: async ({ page }, use) => use(new LeavePage(page)),
  candidatePage: async ({ page }, use) => use(new CandidatePage(page)),
});

/** Sessão vazia, para testes de visitante. */
export const signedOut = { cookies: [], origins: [] };

export { expect };
