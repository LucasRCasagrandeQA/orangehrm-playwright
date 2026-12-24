import { admin } from '../../src/data';
import { expect, signedOut, test } from '../../src/fixtures';
import { BasePage } from '../../src/pages/base-page';

test.describe('Celular', () => {
  test.describe('visitante', () => {
    test.use({ storageState: signedOut });

    test('MOB01: entra no sistema', async ({ page, loginPage }) => {
      await loginPage.open();
      await loginPage.signIn(admin);

      await expect(page).toHaveURL(/dashboard\/index/);
    });
  });

  test('MOB02: o menu abre pelo botão e leva a outra tela', async ({ page }) => {
    const screen = new BasePage(page);
    await screen.goto('dashboard/index');
    const pim = screen.menu.getByRole('link', { name: 'PIM' });
    await expect(pim).not.toBeInViewport();

    await screen.menuToggle.click();
    await expect(pim).toBeInViewport();
    await pim.click();
    await expect(page).toHaveURL(/viewEmployeeList/);
  });

  for (const path of ['dashboard/index', 'pim/viewEmployeeList', 'recruitment/addCandidate']) {
    test(`MOB03: ${path} cabe na largura da tela`, async ({ page }) => {
      await new BasePage(page).goto(path);
      await expect(page.locator('.oxd-layout-context')).not.toBeEmpty();
      await page.waitForLoadState('networkidle');

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
