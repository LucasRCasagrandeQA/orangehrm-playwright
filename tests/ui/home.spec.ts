import { expect, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

test.describe('Painel, diretório e mural', () => {
  test('PAI01: o painel mostra os blocos principais', async ({ page }) => {
    await new BasePage(page).goto('dashboard/index');

    for (const title of ['Time at Work', 'My Actions', 'Quick Launch', 'Buzz Latest Posts']) {
      await expect(page.getByText(title, { exact: true }), title).toBeVisible();
    }
  });

  test('PAI02: a busca do menu filtra os módulos', async ({ page }) => {
    const screen = new BasePage(page);
    await screen.goto('dashboard/index');
    await screen.menu.getByPlaceholder('Search').fill('leave');
    await expect(screen.menuItems).toHaveText(['Leave']);

    await screen.menu.getByPlaceholder('Search').fill('inexistente');
    await expect(screen.menuItems).toHaveCount(0);
  });

  test('PAI03: a janela Sobre mostra empresa e versão', async ({ page }) => {
    const screen = new BasePage(page);
    await screen.goto('dashboard/index');
    await page.locator('.oxd-userdropdown-tab').click();
    await page.getByRole('menuitem', { name: 'About' }).click();

    await expect(screen.dialog).toContainText('Company Name');
    await expect(screen.dialog).toContainText(/OrangeHRM OS \d+\.\d+/);
  });

  test('DIR01: o diretório encontra o funcionário pelo nome', async ({ page, employee }) => {
    const screen = new BasePage(page);
    await screen.goto('directory/viewDirectory');
    await screen.pick('Employee Name', employee.firstName);
    await screen.search('directory/employees');

    await expect(page.locator('.orangehrm-directory-card')).toHaveCount(1);
    await expect(page.locator('.orangehrm-directory-card')).toContainText(employee.firstName);
  });

  test.describe('funcionário', () => {
    test.use({ storageState: async ({ member }, use) => use(member.session) });

    test('MUR01: publica no mural, e só o autor pode editar ou apagar', async ({ page, playwright, baseURL, ess, member, key }) => {
      await new BasePage(page).goto('buzz/viewBuzz');
      await page.getByPlaceholder("What's on your mind?").fill(`QA${key}`);
      await page.getByRole('button', { name: 'Post', exact: true }).click();
      await expect(page.locator('.orangehrm-buzz-post-body').getByText(`QA${key}`)).toBeVisible();

      const { data } = await (await member.api.get('buzz/feed', { limit: 10, sortOrder: 'DESC', sortField: 'share.createdAtUtc' })).json();
      const share = data.find((item: { text: string | null }) => item.text?.includes(key));
      const stranger = await playwright.request.newContext({ baseURL, storageState: ess.session });
      const api = '/web/index.php/api/v2/buzz';
      expect((await stranger.put(`${api}/posts/${share.post.id}`, { data: { type: 'text', text: 'x' } })).status()).toBe(403);
      expect((await stranger.delete(`${api}/shares/${share.id}`)).status()).toBe(403);
      await stranger.dispose();
      expect((await page.request.delete(`${api}/shares/${share.id}`)).status(), 'o autor apaga').toBe(200);
    });
  });
});
