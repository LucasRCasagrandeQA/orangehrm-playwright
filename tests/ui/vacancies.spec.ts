import { buildCandidate } from '../../src/data';
import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

test.describe('Cargos e vagas', () => {
  test('VAG01: cadastra cargo', async ({ page, jobKey }) => {
    const screen = new BasePage(page);
    await screen.goto('admin/saveJobTitle');
    await screen.input('Job Title').fill(`QA${jobKey}`);
    await screen.save();

    await expect(screen.toast).toContainText('Successfully Saved');
    await expect(screen.rows.filter({ hasText: jobKey })).toHaveCount(1);
  });

  test('VAG02: recusa cargo repetido', async ({ page, api, jobKey }) => {
    expect((await api.createJobTitle(jobKey)).status()).toBe(200);
    const screen = new BasePage(page);
    await screen.goto('admin/saveJobTitle');
    await screen.input('Job Title').fill(`QA${jobKey}`);

    await expect(screen.error('Job Title')).toHaveText('Already exists');
  });

  test('VAG03: cadastra vaga', async ({ page, api, jobKey, employee }) => {
    expect((await api.createJobTitle(jobKey)).status()).toBe(200);
    const screen = new BasePage(page);
    await screen.goto('recruitment/addJobVacancy');
    await screen.input('Vacancy Name').fill(`QA${jobKey}`);
    await screen.select('Job Title', `QA${jobKey}`);
    await screen.pick('Hiring Manager', employee.firstName);
    await screen.input('Number of Positions').fill('2');
    // Não publica a vaga no site público.
    await page.locator('.oxd-switch-input').last().click();
    await screen.save();

    await expect(page).toHaveURL(/addJobVacancy\/\d+/);
    const { data } = await (await api.get('recruitment/vacancies', { limit: 0 })).json();
    expect(data).toContainEqual(expect.objectContaining({ name: `QA${jobKey}`, numOfPositions: 2, isPublished: false }));
  });

  test('VAG04: a tela recusa vaga repetida e número negativo de posições', async ({ page, api, jobKey, employee }) => {
    const job = (await (await api.createJobTitle(jobKey)).json()).data;
    expect((await api.createVacancy(jobKey, job.id, employee.empNumber)).status()).toBe(200);
    const screen = new BasePage(page);
    await screen.goto('recruitment/addJobVacancy');
    await screen.input('Vacancy Name').fill(`QA${jobKey}`);
    await screen.input('Number of Positions').fill('-1');

    await expect(screen.error('Vacancy Name')).toHaveText('Already exists');
    await expect(screen.error('Number of Positions')).toHaveText('Should be a numeric value');
  });

  test('VAG05: candidato passa para a lista curta', async ({ page, api, jobKey, employee }) => {
    const job = (await (await api.createJobTitle(jobKey)).json()).data;
    const vacancy = (await (await api.createVacancy(jobKey, job.id, employee.empNumber)).json()).data;
    const created = await api.post('recruitment/candidates', { ...buildCandidate(jobKey), vacancyId: vacancy.id });
    const { id } = (await created.json()).data;
    const screen = new BasePage(page);
    await screen.goto(`recruitment/addCandidate/${id}`);
    await expect(page.getByText('Status: Application Initiated')).toBeVisible();
    await page.getByRole('button', { name: 'Shortlist' }).click();
    await screen.save();

    await expect(screen.toast).toContainText('Successfully Updated');
    expect((await (await api.get(`recruitment/candidates/${id}`)).json()).data.status.label).toBe('Shortlisted');
  });
});
