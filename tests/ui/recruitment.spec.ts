import { buildCandidate } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('Recrutamento', () => {
  test('REC01: cadastra candidato', async ({ page, api, candidatePage, key }) => {
    const data = buildCandidate(key);
    await candidatePage.openForm();
    await candidatePage.fill(data);
    await candidatePage.save();

    await expect(candidatePage.toast).toContainText('Successfully Saved');
    await expect(page).toHaveURL(/addCandidate\/\d+/);
    const saved = await (await api.get('recruitment/candidates', { candidateName: key })).json();
    expect(saved.data).toEqual([expect.objectContaining(data)]);
  });

  test('REC02: exige nome, sobrenome e e-mail', async ({ candidatePage }) => {
    await candidatePage.openForm();
    await candidatePage.save();

    await expect(candidatePage.nameErrors).toHaveText(['Required', 'Required']);
    await expect(candidatePage.error('Email')).toHaveText('Required');
  });

  test('REC03: recusa e-mail mal formado', async ({ candidatePage }) => {
    await candidatePage.openForm();
    await candidatePage.input('Email').fill('semarroba');

    await expect(candidatePage.error('Email')).toHaveText('Expected format: admin@example.com');
  });

  test('REC04: recusa candidatura com data no futuro', async ({ candidatePage }) => {
    await candidatePage.openForm();
    await candidatePage.fillDate('Date of Application', '2090-01-15');

    await expect(candidatePage.error('Date of Application')).toHaveText('Should be the current date or a previous date');
  });

  test('REC05: busca e exclui candidato', async ({ candidatePage, api, key }) => {
    const candidate = await api.createCandidate(key);
    await candidatePage.searchByName(candidate.firstName);
    await expect(candidatePage.rows).toHaveCount(1);

    await candidatePage.askToDelete(candidate.firstName);
    await candidatePage.confirmDelete();

    await expect(candidatePage.toast).toContainText('Successfully Deleted');
    const found = await (await api.get('recruitment/candidates', { candidateName: key })).json();
    expect(found.meta.total).toBe(0);
  });
});
