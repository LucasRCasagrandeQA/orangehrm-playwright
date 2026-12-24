# Testes automatizados do OrangeHRM

[![Testes](https://github.com/LucasRCasagrandeQA/orangehrm-playwright/actions/workflows/tests.yml/badge.svg)](https://github.com/LucasRCasagrandeQA/orangehrm-playwright/actions/workflows/tests.yml)

Suíte de interface e de API com **Playwright** e **TypeScript** para a [demo pública do OrangeHRM](https://opensource-demo.orangehrmlive.com), um sistema de RH de código aberto. Cobre login, funcionários, usuários, permissões, licenças, ponto, reembolso, vagas, recrutamento e segurança, no computador e no celular.

**[Leia o parecer de testes](docs/parecer-de-testes.md)**: conclusão, 14 defeitos com gravidade e correção sugerida, e a lista dos 167 testes.

## Cobertura

| Área | Casos | Arquivo |
|---|---|---|
| Login, saída e acesso sem sessão | LOG01 a LOG07 | [login.spec.ts](tests/ui/login.spec.ts) |
| Funcionários: cadastro, busca, edição e exclusão | PIM01 a PIM11 | [employees.spec.ts](tests/ui/employees.spec.ts) |
| Usuários: cadastro, regras de senha e exclusão | ADM01 a ADM06 | [users.spec.ts](tests/ui/users.spec.ts) |
| Permissões do usuário comum, na tela e na API | PER01 a PER05 | [permissions.spec.ts](tests/ui/permissions.spec.ts) |
| Licenças: filtros e datas | LEA01 a LEA04 | [leave.spec.ts](tests/ui/leave.spec.ts) |
| Minhas informações: contatos de emergência e senha | INF01 a INF05 | [my-info.spec.ts](tests/ui/my-info.spec.ts) |
| Pedido e aprovação de licença | PED01 a PED04 | [leave-requests.spec.ts](tests/ui/leave-requests.spec.ts) |
| Reembolso e ponto | REE01, REE02, PON01 | [claims.spec.ts](tests/ui/claims.spec.ts) |
| Cargos, vagas e etapas do candidato | VAG01 a VAG05 | [vacancies.spec.ts](tests/ui/vacancies.spec.ts) |
| Painel, diretório e mural | PAI01 a PAI03, DIR01, MUR01 | [home.spec.ts](tests/ui/home.spec.ts) |
| Recrutamento: candidatos | REC01 a REC05 | [recruitment.spec.ts](tests/ui/recruitment.spec.ts) |
| API: sessão, cadastro, validação e paginação | API01 a API09 | [api.spec.ts](tests/api/api.spec.ts) |
| API: regras de negócio e acesso a dados de terceiros | REG01 a REG10 | [rules.spec.ts](tests/api/rules.spec.ts) |
| Segurança: sessão e login | SEC01 a SEC11 | [session.spec.ts](tests/security/session.spec.ts) |
| Segurança: controle de acesso | SEC12 a SEC19 | [access.spec.ts](tests/security/access.spec.ts) |
| Segurança: arquivos e conteúdo | SEC20 a SEC24 | [content.spec.ts](tests/security/content.spec.ts) |
| Segurança: cabeçalhos, cache e erros | SEC25 a SEC29 | [server.spec.ts](tests/security/server.spec.ts) |
| Celular: login, menu e largura das telas | MOB01 a MOB03 | [mobile.spec.ts](tests/mobile/mobile.spec.ts) |
| Defeitos conhecidos | D01 a D14 | [interface](tests/ui/known-defects.spec.ts), [API](tests/api/known-defects.spec.ts) e [segurança](tests/security/known-defects.spec.ts) |

Alguns casos rodam com mais de um dado, por isso há mais testes do que números.

## Como rodar

Requer Node 20 ou mais novo.

```bash
npm ci
npx playwright install chromium
npm test
```

| Comando | O que faz |
|---|---|
| `npm run test:ui` | só os testes de interface |
| `npm run test:api` | só os testes de API |
| `npm run test:security` | só os testes de segurança |
| `npm run test:mobile` | só os testes no perfil de celular |
| `npm run report` | abre o relatório HTML da última execução |
| `npm run typecheck` | confere os tipos |

No GitHub Actions a suíte roda a cada push, e o relatório HTML fica anexado à execução.

## Decisões técnicas

- **Base compartilhada:** qualquer pessoa altera a demo. Cada teste cria os próprios dados com uma chave única e, no fim, apaga só o que tem essa chave, mesmo quando falha.
- **Preparo pela API:** o que não é o alvo do teste é criado pela API, mais rápida e estável que a tela.
- **Tela e API conferidas juntas:** depois de cadastrar ou excluir pela tela, o teste confirma o resultado na API.
- **Sessão sem repetir a tela:** cada worker entra uma vez como Admin. Teste que grava dados de um funcionário cria um só para si, com sessão própria. Esses acessos de apoio enviam o formulário de login direto, sem abrir o navegador.
- **Data no formato do momento:** o formato é uma configuração que qualquer administrador da demo pode mudar. O teste lê o formato no próprio campo.
- **Sem espera fixa:** as listas esperam a resposta da API antes e depois da pesquisa.
- **Defeitos conhecidos:** o teste descreve o comportamento correto e usa `test.fail()` só na verificação final. A suíte continua verde e avisa quando o site corrigir o defeito.
- **Segurança sem invasão:** os testes usam só contas e registros próprios, sem força bruta, varredura, injeção ou script ativo.
- **Diagnóstico:** trace e captura de tela são guardados quando um teste falha.
- **Credencial:** `Admin` / `admin123` é pública e aparece na tela de login da demo.

O escopo e os caminhos avaliados estão no [desenho da suíte](docs/desenho.md).
