# Parecer de testes: OrangeHRM Demo

**Data da execução:** 23 de dezembro de 2026
**Responsável:** Lucas Ricardo Casagrande, Analista de Qualidade
**Versão testada:** OrangeHRM OS 5.9.1, na [demo pública](https://opensource-demo.orangehrmlive.com)
**Ferramenta:** Playwright com TypeScript, no Chromium

## Conclusão

**Eu recomendaria a publicação, com os defeitos de gravidade média corrigidos na versão seguinte.** Não encontrei defeito de gravidade alta.

- **Funções:** login, funcionários, usuários, licenças, ponto, reembolso, vagas e recrutamento passaram nos cenários principais e na maioria dos de erro.
- **Segurança:** a proteção da sessão e dos dados de colegas é o ponto forte. As fraquezas estão nos campos do próprio cadastro (D15), na regra de senha, nos cabeçalhos do servidor e no cache de anexos.
- **Padrão que mais se repete:** falta validação no servidor. Datas no futuro passam em quatro cadastros (D01, D02, D08 e D09), e regras que a tela aplica não existem na API (D02, D06, D07 e D15).

| Resultado | Testes |
|---|---|
| Comportamento correto | 153 |
| Apontam defeito | 15 |
| **Total** | **168** |

Na suíte, os 15 testes que apontam defeito contam como falha esperada: ela fica verde e avisa quando o site corrigir o problema.

## Defeitos

| Nº | Defeito | Gravidade | Correção sugerida |
|---|---|---|---|
| D01 | O cadastro do funcionário aceita e grava data de nascimento no futuro | Média | Recusar data posterior ao dia atual, na tela e na API |
| D02 | A API aceita candidatura com data no futuro, que a tela recusa | Média | Repetir na API a validação da tela |
| D03 | Os botões de editar e excluir da lista não têm nome para leitor de tela | Média | Adicionar `aria-label` a cada botão |
| D04 | O rótulo não está ligado ao campo: o leitor de tela não anuncia o que preencher | Média | Ligar `label` e `input` com `for` e `id` |
| D08 | O ponto aceita entrada com data no futuro | Média | Recusar data e hora posteriores às atuais |
| D09 | O reembolso aceita despesa com data no futuro | Média | Recusar data posterior ao dia atual |
| D10 | O sistema aceita senha igual ao nome de usuário | Média | Recusar senha que contenha o nome de usuário |
| D11 | Nenhum cabeçalho impede que outro site abra o sistema em um quadro (clickjacking) | Média | Enviar `frame-ancestors 'self'` na política de conteúdo |
| D12 | O anexo pessoal é enviado com `Cache-Control: public`, o que permite cópia em cache compartilhado | Média | Enviar `private, no-store` |
| D15 | Pela API, o funcionário altera o próprio número e a data de nascimento, que a tela bloqueia | Média | Na API, recusar esses campos quando quem envia não é administrador |
| D05 | A API responde erro 500 quando o estado civil vai como nulo | Baixa | Aceitar nulo ou responder 422 com o nome do campo |
| D06 | A API aceita vaga com nome repetido, que a tela recusa | Baixa | Repetir na API a validação da tela |
| D07 | A API aceita vaga com número negativo de posições, que a tela recusa | Baixa | Exigir número maior que zero na API |
| D13 | A política de conteúdo libera script embutido e `eval`, o que enfraquece a defesa contra XSS | Baixa | Remover `unsafe-inline` e `unsafe-eval`, com nonce nos scripts |
| D14 | O cabeçalho `Server` mostra o programa e a versão do servidor | Baixa | Ocultar a versão |

A gravidade é a minha avaliação para o uso em uma empresa real. D03 foi verificado na lista de funcionários, e D04 no campo Username do cadastro de usuário. D11 tem o risco reduzido porque o cookie de sessão é `SameSite=Lax`. D14 depende da hospedagem da demo, não do produto.

D15 só atinge o cadastro do próprio usuário: a API recusou a alteração dos dados de um colega (SEC13).

## Segurança

### O que está correto

- **Sessão:** o cookie é `HttpOnly`, `Secure` e `SameSite=Lax`. O identificador muda no login, e o antigo deixa de valer.
- **Encerramento:** sair, trocar a senha, desativar ou excluir o usuário encerra as sessões abertas. Voltar no navegador depois de sair não mostra dados.
- **Login:** exige token contra CSRF, não aceita GET e responde igual para senha errada e usuário inexistente.
- **Dados de colegas:** o funcionário comum não leu nenhuma das dez seções testadas da ficha de um colega, nem os anexos, reembolsos e licenças.
- **Privilégios:** o funcionário comum não se promoveu a administrador, não excluiu registros e não deu saldo de licença nem salário a si mesmo.
- **Arquivos:** HTML, SVG, PHP e executável são recusados, mesmo com o tipo disfarçado. Anexo é baixado, nunca aberto como página.
- **Conteúdo:** HTML gravado em nome, contato e cargo aparece como texto.
- **Erros:** as respostas de erro testadas não mostram detalhes internos.

### Como foi testado

Os testes usam só contas e registros fictícios criados pela própria suíte. Esta **não é uma invasão autorizada (pentest)**: não houve força bruta, varredura, injeção de SQL, script ativo nem carga. A ausência de defeito nesses pontos não foi avaliada.

No teste de recuperação de senha, a demo respondeu com a mesma falha para usuário existente e inexistente. O envio do e-mail em si não foi avaliado.

## Limites deste parecer

- A demo é compartilhada e restaurada de tempos em tempos. Outras pessoas alteram os dados durante os testes.
- Desempenho sob carga, relatórios, folha de horas, avaliação de desempenho e rotinas de manutenção ficaram de fora.
- Só o Chromium foi usado, em computador e no perfil de celular.

## Resumo por área

| Área | Testes corretos |
|---|---|
| Login | 8 |
| Funcionários | 11 |
| Usuários do sistema | 8 |
| Permissões do usuário comum (ESS) | 9 |
| Minhas informações e senha | 5 |
| Lista de licenças | 4 |
| Pedido de licença | 4 |
| Reembolso | 2 |
| Ponto | 1 |
| Cargos e vagas | 5 |
| Recrutamento | 5 |
| Painel | 3 |
| Diretório | 1 |
| Mural | 1 |
| API: cadastro e validação | 14 |
| API: regras de negócio e acesso | 12 |
| Segurança | 55 |
| Celular | 5 |
| **Total** | **153** |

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

### Minhas informações e senha

| Nº | Cenário | Resultado |
|---|---|---|
| INF01 | Funcionário cadastra contato de emergência | Correto |
| INF02 | Contato de emergência exige nome, parentesco e um telefone válido | Correto |
| INF03 | A tela bloqueia o número e o nascimento para o funcionário | Correto |
| INF04 | Troca a senha, encerra a sessão e entra com a nova | Correto |
| INF05 | Recusa a troca com senha atual incorreta | Correto |

### Lista de licenças

| Nº | Cenário | Resultado |
|---|---|---|
| LEA01 | Recusa data final anterior à inicial | Correto |
| LEA02 | Recusa data em formato inválido | Correto |
| LEA03 | Exige ao menos um status | Correto |
| LEA04 | Funcionário novo não tem licenças | Correto |

### Pedido de licença

| Nº | Cenário | Resultado |
|---|---|---|
| PED01 | Pede licença e o pedido fica pendente | Correto |
| PED02 | Exige tipo e datas | Correto |
| PED03 | Sem saldo, avisa que não há licença disponível | Correto |
| PED04 | Administrador aprova e o funcionário vê a licença agendada | Correto |

### Reembolso

| Nº | Cenário | Resultado |
|---|---|---|
| REE01 | Cria pedido, lança despesa e envia | Correto |
| REE02 | A despesa exige tipo, data e valor | Correto |

### Ponto

| Nº | Cenário | Resultado |
|---|---|---|
| PON01 | Registra entrada e saída | Correto |

### Cargos e vagas

| Nº | Cenário | Resultado |
|---|---|---|
| VAG01 | Cadastra cargo | Correto |
| VAG02 | Recusa cargo repetido | Correto |
| VAG03 | Cadastra vaga | Correto |
| VAG04 | A tela recusa vaga repetida e número negativo de posições | Correto |
| VAG05 | Candidato passa para a lista curta | Correto |

### Recrutamento

| Nº | Cenário | Resultado |
|---|---|---|
| REC01 | Cadastra candidato | Correto |
| REC02 | Exige nome, sobrenome e e-mail | Correto |
| REC03 | Recusa e-mail mal formado | Correto |
| REC04 | Recusa candidatura com data no futuro | Correto |
| REC05 | Busca e exclui candidato | Correto |

### Painel

| Nº | Cenário | Resultado |
|---|---|---|
| PAI01 | O painel mostra os blocos principais | Correto |
| PAI02 | A busca do menu filtra os módulos | Correto |
| PAI03 | A janela Sobre mostra empresa e versão | Correto |

### Diretório

| Nº | Cenário | Resultado |
|---|---|---|
| DIR01 | O diretório encontra o funcionário pelo nome | Correto |

### Mural

| Nº | Cenário | Resultado |
|---|---|---|
| MUR01 | Publica no mural, e só o autor pode editar ou apagar | Correto |

### API: cadastro e validação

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

### API: regras de negócio e acesso

| Nº | Cenário | Resultado |
|---|---|---|
| REG01 | Licença repetida, acima do saldo ou em dia sem trabalho é recusada | Correto |
| REG02 | Funcionário não aprova a própria licença | Correto |
| REG03 | Despesa com valor -5 é recusada | Correto |
| REG03 | Despesa com valor 0 é recusada | Correto |
| REG03 | Despesa com valor abc é recusada | Correto |
| REG04 | Funcionário não aprova o próprio reembolso nem altera depois de enviar | Correto |
| REG05 | Ponto recusa entrada dupla, saída antes da entrada e sobreposição | Correto |
| REG06 | Anexo aceita texto e recusa executável | Correto |
| REG07 | Funcionário não altera o próprio cargo | Correto |
| REG08 | Candidato não pula etapas e a recusa fica no histórico | Correto |
| REG09 | Contatos e anexos são negados | Correto |
| REG10 | Reembolso e licença são negados | Correto |

### Segurança

| Nº | Cenário | Resultado |
|---|---|---|
| SEC01 | O cookie de sessão é HttpOnly, Secure e SameSite | Correto |
| SEC02 | O identificador da sessão muda no login e o antigo não vale | Correto |
| SEC03 | Recusa login sem token contra CSRF, mesmo com a senha certa | Correto |
| SEC03 | Recusa login com token inválido contra CSRF, mesmo com a senha certa | Correto |
| SEC04 | Não aceita login por GET, que deixaria a senha no endereço | Correto |
| SEC05 | Trocar a senha encerra as outras sessões do usuário | Correto |
| SEC06 | Desativar o usuário encerra a sessão aberta | Correto |
| SEC06 | Excluir o usuário encerra a sessão aberta | Correto |
| SEC07 | A API só troca a senha com a atual correta e uma nova forte | Correto |
| SEC08 | A recuperação de senha não revela se o usuário existe | Correto |
| SEC09 | A senha fica oculta e não aparece no endereço | Correto |
| SEC10 | Voltar no navegador depois de sair não mostra dados | Correto |
| SEC11 | HTML digitado no usuário não vira elemento na tela de login | Correto |
| SEC12 | Não lê personal-details de um colega | Correto |
| SEC12 | Não lê emergency-contacts de um colega | Correto |
| SEC12 | Não lê dependents de um colega | Correto |
| SEC12 | Não lê immigrations de um colega | Correto |
| SEC12 | Não lê job-details de um colega | Correto |
| SEC12 | Não lê salary-components de um colega | Correto |
| SEC12 | Não lê memberships de um colega | Correto |
| SEC12 | Não lê supervisors de um colega | Correto |
| SEC12 | Não lê educations de um colega | Correto |
| SEC12 | Não lê skills de um colega | Correto |
| SEC13 | Não altera os dados de um colega | Correto |
| SEC14 | Não se promove a administrador nem cria um | Correto |
| SEC15 | Não exclui funcionário nem usuário | Correto |
| SEC16 | Não dá saldo de licença nem salário a si mesmo | Correto |
| SEC17 | A API nega admin/email-configuration | Correto |
| SEC17 | A API nega admin/ldap-config | Correto |
| SEC17 | A API nega admin/oauth-clients | Correto |
| SEC17 | A API nega admin/modules | Correto |
| SEC17 | A API nega leave/employees/leave-requests | Correto |
| SEC17 | A API nega claim/employees/requests | Correto |
| SEC17 | A API nega time/employees/timesheets/list | Correto |
| SEC18 | A tela admin/listMailConfiguration é negada | Correto |
| SEC18 | A tela admin/registerOAuthClient é negada | Correto |
| SEC18 | A tela maintenance/purgeEmployee é negada | Correto |
| SEC18 | A tela maintenance/accessEmployeeData é negada | Correto |
| SEC18 | A tela leave/addLeaveEntitlement é negada | Correto |
| SEC18 | A tela pim/definePredefinedReport é negada | Correto |
| SEC18 | A tela time/viewEmployeeTimesheet é negada | Correto |
| SEC19 | A manutenção pede a senha de novo até para o administrador | Correto |
| SEC20 | Só o dono baixa o anexo | Correto |
| SEC21 | O anexo é baixado, nunca aberto como página | Correto |
| SEC22 | Recusa anexo qa.html enviado como text/html | Correto |
| SEC22 | Recusa anexo qa.svg enviado como image/svg+xml | Correto |
| SEC22 | Recusa anexo qa.php enviado como text/plain | Correto |
| SEC22 | Recusa anexo qa.exe enviado como text/plain | Correto |
| SEC23 | A foto do funcionário exige sessão | Correto |
| SEC24 | HTML gravado em contato e em cargo aparece como texto | Correto |
| SEC25 | Exige HTTPS por pelo menos um ano e bloqueia adivinhação de tipo | Correto |
| SEC26 | Dados pessoais não ficam em cache compartilhado | Correto |
| SEC27 | A API não libera leitura para outro site | Correto |
| SEC28 | Erros não revelam detalhes internos | Correto |
| SEC29 | A API recusa sessão inventada | Correto |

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
| D06 | Deveria recusar vaga com nome repetido, como a tela faz | Defeito |
| D07 | Deveria recusar vaga com número negativo de posições, como a tela faz | Defeito |
| D08 | Deveria recusar registro de ponto no futuro | Defeito |
| D09 | Deveria recusar despesa com data no futuro | Defeito |
| D10 | Deveria recusar senha igual ao nome de usuário | Defeito |
| D11 | Deveria impedir que outro site abra o sistema em um quadro | Defeito |
| D12 | O anexo pessoal não deveria ir para cache público | Defeito |
| D13 | A política de conteúdo não deveria liberar script embutido nem eval | Defeito |
| D14 | O cabeçalho Server não deveria mostrar a versão | Defeito |
| D15 | A API deveria recusar os campos que a tela bloqueia para o funcionário | Defeito |
