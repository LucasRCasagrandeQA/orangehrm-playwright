# Desenho da suíte

**Objetivo:** mostrar, em portfólio, automação de um sistema interno de RH com login, perfis de acesso e cadastros.

**Alvo:** a [demo pública do OrangeHRM](https://opensource-demo.orangehrmlive.com). Ela é compartilhada: qualquer pessoa muda os dados, e o site pode ser restaurado a qualquer momento.

## Regras

- Cada teste cria os próprios dados, com uma chave única, e apaga tudo o que tem essa chave no fim.
- Nenhum teste altera o usuário Admin nem registros de terceiros.
- Nenhum teste depende de quantidade ou de registro que já existia.
- Só entra como defeito o que foi reproduzido por um teste.
- Segurança é testada só com contas e registros próprios. Fora do escopo: carga e invasão.

## Caminhos avaliados

| Caminho | Decisão |
|---|---|
| Repositório próprio, contra a demo pública | **Escolhido**: quem visita reconhece o sistema e pode rodar sem instalar nada |
| Pasta dentro de outro repositório | Mistura dois sistemas |
| OrangeHRM local em Docker | Mais estável, porém mais pesado de rodar |

## Organização

| Pasta | Conteúdo |
|---|---|
| `src/api-client.ts` | Preparo, consulta e limpeza de dados pela API |
| `src/fixtures.ts` | Sessões, chave única e páginas prontas para o teste |
| `src/pages` | Page Objects |
| `tests/ui`, `tests/api`, `tests/security`, `tests/mobile` | Testes, um projeto do Playwright para cada pasta |
