import { expect, type Locator, type Page } from '@playwright/test';

/** Menu, avisos, formulário e tabela: partes comuns a todas as telas. */
export class BasePage {
  readonly menu;
  readonly menuItems;
  readonly menuToggle;
  readonly toast;
  readonly rows;
  readonly noRecords;
  readonly dialog;

  constructor(readonly page: Page) {
    this.menu = page.getByRole('navigation', { name: 'Sidepanel' });
    this.menuItems = this.menu.getByRole('listitem');
    this.menuToggle = page.locator('.oxd-topbar-header-hamburger');
    this.toast = page.locator('.oxd-toast');
    this.rows = page.locator('.oxd-table-body').getByRole('row');
    this.noRecords = page.locator('.orangehrm-paper-container').getByText('No Records Found');
    this.dialog = page.getByRole('dialog');
  }

  async goto(path: string) {
    return this.page.goto(`/web/index.php/${path}`);
  }

  /** Abre uma lista e espera a carga inicial. Sem isso, ela pode chegar depois da pesquisa e trocar o resultado. */
  protected async openList(path: string, apiPath: string) {
    const loaded = this.waitForApi(apiPath);
    await this.goto(path);
    await loaded;
  }

  private waitForApi(apiPath: string) {
    return this.page.waitForResponse((response) => response.url().includes(`/api/v2/${apiPath}?`));
  }

  /** Grupo de um campo. Os rótulos do site não são ligados aos campos, então `getByLabel` não funciona. */
  field(label: string): Locator {
    const exact = this.page.locator('label').getByText(label, { exact: true });
    return this.page.locator('.oxd-input-group').filter({ has: exact }).last();
  }

  input(label: string) {
    return this.field(label).locator('input');
  }

  error(label: string) {
    return this.field(label).locator('.oxd-input-field-error-message');
  }

  async select(label: string, option: string) {
    await this.field(label).locator('.oxd-select-text').click();
    await this.page.getByRole('option', { name: option, exact: true }).click();
  }

  /** Digita no campo de sugestão e escolhe o item da lista. */
  async pick(label: string, text: string) {
    await this.input(label).fill(text);
    await this.page.getByRole('option').filter({ hasText: text }).click();
  }

  /** Converte uma data ISO para o formato em uso no campo, que qualquer administrador da demo pode mudar. */
  async fillDate(label: string, iso: string) {
    const [year, month, day] = iso.split('-');
    const format = (await this.input(label).getAttribute('placeholder'))!;
    await this.input(label).fill(format.replace('yyyy', year).replace('mm', month).replace('dd', day));
    // O campo só valida ao perder o foco.
    await this.input(label).blur();
  }

  async save() {
    await this.page.getByRole('button', { name: 'Save' }).first().click();
  }

  async search(apiPath: string) {
    const response = this.waitForApi(apiPath);
    await this.page.getByRole('button', { name: 'Search' }).click();
    await response;
  }

  /** Recebe a chave do teste: a base é compartilhada e só a linha própria pode ser excluída. */
  async askToDelete(key: string) {
    const row = this.rows.filter({ hasText: key });
    await expect(row).toHaveCount(1);
    await row.locator('button:has(.bi-trash)').click();
  }

  async confirmDelete() {
    await this.dialog.getByRole('button', { name: 'Yes, Delete' }).click();
  }

  async cancelDelete() {
    await this.dialog.getByRole('button', { name: 'No, Cancel' }).click();
  }
}
