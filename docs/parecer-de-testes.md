# Parecer de testes: OrangeHRM Demo

**Data da execução:** 23 de dezembro de 2026
**Responsável:** Lucas Ricardo Casagrande, Analista de Qualidade
**Versão testada:** OrangeHRM OS 5.9.1, na [demo pública](https://opensource-demo.orangehrmlive.com)
**Ferramenta:** Playwright com TypeScript, no Chromium

## Conclusão

As funções testadas funcionam: login, funcionários, usuários, licenças, recrutamento e API passaram nos cenários principais e nos de erro. O controle de acesso também passou: o usuário comum não abriu nenhuma das telas de administração testadas, nem leu dados pessoais de outro funcionário.

Não encontrei defeito de gravidade alta. **Eu recomendaria a publicação**, com a correção dos três defeitos de dados (D01, D02 e D05) e dos dois de acessibilidade (D03 e D04) na versão seguinte.

| Resultado | Testes |
|---|---|
| Comportamento correto | 64 |
| Apontam defeito | 5 |
| **Total** | **69** |

Na suíte, os cinco testes que apontam defeito contam como falha esperada: ela fica verde e avisa quando o site corrigir o problema.

## Defeitos

| Nº | Defeito | Gravidade | Correção sugerida |
|---|---|---|---|
| D01 | O cadastro do funcionário aceita e grava data de nascimento no futuro | Média | Recusar data posterior ao dia atual, na tela e na API |
| D02 | A API aceita candidatura com data no futuro, que a tela recusa | Média | Repetir na API a validação da tela |
| D03 | Os botões de editar e excluir da lista não têm nome para leitor de tela | Média | Adicionar `aria-label` a cada botão |
| D04 | O rótulo não está ligado ao campo: o leitor de tela não anuncia o que preencher | Média | Ligar `label` e `input` com `for` e `id` |
| D05 | A API responde erro 500 quando o estado civil vai como nulo | Baixa | Aceitar nulo ou responder 422 com o nome do campo |

A gravidade é a minha avaliação para o uso em uma empresa real. D03 foi verificado na lista de funcionários, e D04 no campo Username do cadastro de usuário.

## Limites deste parecer

- A demo é compartilhada, e outras pessoas alteram os dados durante os testes.
- Os testes cobrem parte do sistema. Desempenho, relatórios, ponto, avaliação e reembolso ficaram de fora.
- Só o Chromium foi usado, em computador e no perfil de celular.

## Todos os testes executados

### Login

| Nº | Cenário | Resultado |
|---|---|---|
| LOG01 | Entra com usuário e senha corretos | Correto |
| LOG02 | Recusa senha incorreta | Correto |
| LOG03 | Usuário inexistente recebe a mesma mensagem da senha incorreta | Correto |
| LOG04 | Exige usuário e senha | Correto |
| LOG05 | Recusa usuário desativado | Correto |
| LOG06 | Sair encerra a sessão também no servidor | Correto |
| LOG07 | Visitante que abre pim/viewEmployeeList volta para o login | Correto |
| LOG07 | Visitante que abre admin/viewSystemUsers volta para o login | Correto |

### Funcionários

| Nº | Cenário | Resultado |
|---|---|---|
| PIM01 | Cadastra funcionário | Correto |
| PIM02 | Exige nome e sobrenome | Correto |
| PIM03 | Aceita nome com 30 caracteres e recusa com 31 | Correto |
| PIM04 | Recusa número de funcionário repetido | Correto |
| PIM05 | Busca por número | Correto |
| PIM06 | Busca por nome | Correto |
| PIM07 | Busca sem resultado mostra aviso | Correto |
| PIM08 | Edita o sobrenome e mantém após recarregar | Correto |
| PIM09 | Exclui após confirmar | Correto |
| PIM10 | Cancelar a exclusão mantém o funcionário | Correto |
| PIM11 | HTML digitado no nome aparece como texto | Correto |

### Usuários do sistema

| Nº | Cenário | Resultado |
|---|---|---|
| ADM01 | Cadastra usuário comum | Correto |
| ADM02 | Exige todos os campos | Correto |
| ADM03 | Recusa nome de usuário repetido | Correto |
| ADM04 | Recusa a senha fraca "Qa!1" | Correto |
| ADM04 | Recusa a senha fraca "abcdefgh" | Correto |
| ADM04 | Recusa a senha fraca "12345678" | Correto |
| ADM05 | Recusa confirmação diferente da senha | Correto |
| ADM06 | Usuário excluído não entra mais | Correto |

### Permissões do usuário comum (ESS)

| Nº | Cenário | Resultado |
|---|---|---|
| PER01 | O menu não mostra as áreas de administração | Correto |
| PER02 | Abrir admin/viewSystemUsers pelo endereço é negado | Correto |
| PER02 | Abrir pim/viewEmployeeList pelo endereço é negado | Correto |
| PER02 | Abrir pim/addEmployee pelo endereço é negado | Correto |
| PER02 | Abrir recruitment/viewCandidates pelo endereço é negado | Correto |
| PER03 | A API nega a leitura de admin/users | Correto |
| PER03 | A API nega a leitura de recruitment/candidates | Correto |
| PER04 | A API entrega só os dados pessoais do próprio usuário | Correto |
| PER05 | A API nega o cadastro de funcionário | Correto |

### Licenças

| Nº | Cenário | Resultado |
|---|---|---|
| LEA01 | Recusa data final anterior à inicial | Correto |
| LEA02 | Recusa data em formato inválido | Correto |
| LEA03 | Exige ao menos um status | Correto |
| LEA04 | Funcionário novo não tem licenças | Correto |

### Recrutamento

| Nº | Cenário | Resultado |
|---|---|---|
| REC01 | Cadastra candidato | Correto |
| REC02 | Exige nome, sobrenome e e-mail | Correto |
| REC03 | Recusa e-mail mal formado | Correto |
| REC04 | Recusa candidatura com data no futuro | Correto |
| REC05 | Busca e exclui candidato | Correto |

### API

| Nº | Cenário | Resultado |
|---|---|---|
| API01 | Pim/employees responde 401 | Correto |
| API01 | Admin/users responde 401 | Correto |
| API01 | Recruitment/candidates responde 401 | Correto |
| API02 | Cria, lê, altera e exclui funcionário | Correto |
| API03 | Recusa funcionário com nome vazio | Correto |
| API03 | Recusa funcionário com nome só com espaços | Correto |
| API03 | Recusa funcionário com nome com 31 caracteres | Correto |
| API04 | Recusa número de funcionário repetido | Correto |
| API05 | A paginação respeita o limite e não repete registro | Correto |
| API06 | A consulta de usuários não devolve a senha | Correto |
| API07 | Recusa usuário com senha fraca mesmo sem passar pela tela | Correto |
| API08 | Recusa candidato com email inválido | Correto |
| API08 | Recusa candidato com contactNumber inválido | Correto |
| API09 | Recusa período de licença invertido | Correto |

### Celular

| Nº | Cenário | Resultado |
|---|---|---|
| MOB01 | Entra no sistema | Correto |
| MOB02 | O menu abre pelo botão e leva a outra tela | Correto |
| MOB03 | Dashboard/index cabe na largura da tela | Correto |
| MOB03 | Pim/viewEmployeeList cabe na largura da tela | Correto |
| MOB03 | Recruitment/addCandidate cabe na largura da tela | Correto |

### Defeitos conhecidos

| Nº | Cenário | Resultado |
|---|---|---|
| D01 | Deveria recusar data de nascimento no futuro | Defeito |
| D02 | Deveria recusar candidatura com data no futuro, como a tela faz | Defeito |
| D03 | Os botões de editar e excluir deveriam ter nome acessível | Defeito |
| D04 | O rótulo deveria estar ligado ao campo | Defeito |
| D05 | Estado civil nulo não deveria causar erro interno | Defeito |
