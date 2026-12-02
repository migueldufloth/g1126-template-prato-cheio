# Integração de software — o que pesquisamos e como aplicamos no Prato Cheio

*Trabalho 3 · item "Pesquisar sobre integração de software" e "Integrar o projeto"*

## 1. Conceitos

| Conceito | O que é | Por que importa |
|---|---|---|
| **Integração Contínua (CI)** | Prática de integrar o trabalho de cada pessoa na linha principal (`main`) com frequência, e a cada integração rodar automaticamente o build e uma suíte de testes que se verifica sozinha (Fowler, *Continuous Integration*). | Quanto mais tempo uma branch fica separada, maior e mais confusa é a integração. Com a `main` sempre verde, qualquer um pode partir dela, e quem quebra descobre na hora. Build quebrado é prioridade do time. |
| **Pipeline de CI** | O roteiro automático que o servidor executa a cada push/PR (aqui, GitHub Actions). | É a evidência que não depende do autor: roda num ambiente limpo, igual para todos. |
| **Pull Request (PR)** | Pedido para integrar uma branch em outra, com o diff, a discussão, a revisão de outra pessoa e o resultado do CI no mesmo lugar. | Junta as três barreiras antes da `main`: teste automático, revisão humana e definição de pronto. |
| **Merge** | Operação que junta o histórico de duas branches. Um *merge commit* registra que a integração aconteceu (o histórico mostra "Merge pull request #N"). | É o momento em que o código de um encontra o código do outro — e onde aparecem os conflitos. |
| **Conflito de texto** | As duas branches mudaram as mesmas linhas; o Git para e pede que alguém escolha. | O Git **avisa**. Resolve-se lendo os dois lados, mantendo a intenção de ambos e rodando os testes. |
| **Conflito de sentido (semântico)** | O merge entra limpo, sem conflito de texto, mas o comportamento quebra (ex.: um renomeia uma função e o outro chama o nome antigo; Fowler, *Semantic Conflict*). | O Git **não avisa** — só a suíte de testes, rodando sobre a `main` integrada. Por isso "o CI do PR estava verde" não basta: verde contra qual `main`? |
| **Teste de integração** | Teste que exercita várias partes juntas (rota → regra → SQL → banco real) e, de preferência, várias funcionalidades num mesmo fluxo. | Testes de unidade/rota provam cada peça; o de integração prova que as peças conversam — inclusive com o PostgreSQL de verdade. |

**A regra da reta final** (Aula 13): um PR por vez → atualizar a branch com a `main` → esperar o CI do PR → merge → conferir o CI da `main` → só então o próximo. `main` vermelha: ninguém integra nada até ela voltar.

## 2. Como isso está no nosso repositório

- **Pipeline** — [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), roda em todo push na `main` e em todo PR:
  1. sobe um **PostgreSQL 16** como `services:` do job (com `pg_isready` como health check);
  2. `npm ci` (instala exatamente o `package-lock.json`);
  3. `npm test` (58 testes, todos contra o PostgreSQL);
  4. `npm start` em segundo plano e `curl --fail http://localhost:3000/api/saude` — prova que a aplicação sobe e conecta no banco.
- **Fluxo de PR** — desde a Unidade 2 nada entra direto na `main` (README, "Como trabalhar"; definição de pronto exige CI verde e revisão de outro integrante). Os PRs #10–#22 têm merge commits no histórico (`git log --merges`).
- **Testes de integração** — todos os testes passam pela API HTTP (`supertest`) até o PostgreSQL real; `tests/integracao.test.js` tem 3 cenários que atravessam várias histórias (C1: observações → filtro → reserva → confirmação; C2: cancelamento + disputa entre duas ONGs; C3: erros).

## 3. O que encontramos ao integrar (01/12)

1. **A História 7 não estava na `main`.** O PR #21 (observações) foi aberto com base na branch `migracao/postgres`, não na `main`. O PR #19 (migração) foi mesclado na `main` primeiro; depois o #21 foi mesclado... na `migracao/postgres`, que já não ia para lugar nenhum. O GitHub mostrava "merged", mas o código nunca chegou à `main`. **Como achamos:** `git branch -r --contains 17dbb2c` não listava a `main`, e `grep observac src/` na `main` não achava nada.
2. **Conflito de sentido real.** Ao trazer a História 7 para a `main`, o merge entrou **sem nenhum conflito de texto**, mas a suíte ficou **54 verdes / 1 vermelho**: o teste de caracterização "a operação devolve a doação completa, com todos os campos" fixa a lista exata de colunas, e a História 7 acrescentou `observacoes`. Como a coluna nova é mudança intencional, atualizamos o teste (commit "test(caracterizacao): inclui observacoes…") → 55/55. É exatamente o caso que o Git não detecta e só a suíte detecta.
3. **O README não subia o produto.** Um clone limpo seguindo o README falhava: ele ainda descrevia SQLite, e o `.env.example` existia mas nada carregava o `.env` (o projeto não usa `dotenv`), então dava `DATABASE_URL não definida`. Corrigido: README para PostgreSQL, `docker-compose.yml` com o mesmo `postgres:16-alpine` do CI, e scripts com `node --env-file-if-exists=.env`. Clone limpo repetido: `db:migrar` → `schema criado`, `npm test` verde, `/api/saude` → `{"ok":true}`.

## 4. Ordem de integração usada

| Ordem | PR / branch | Toca | Por que nesta posição |
|:--:|---|---|---|
| 1 | `historia/observacoes-na-main` (História 7 + teste + tela) | `src/`, `tests/`, `public/`, `docs/projeto.md` | É a única mudança de código e de schema; tudo depois (evidências, demo) precisa dela na `main`. |
| 2 | `docs/readme-postgres` | README, `package.json`, `vitest.config.js`, `docker-compose.yml`, `.env.example` | Muda como os scripts leem o ambiente: integrar antes do roteiro da demo, que depende do README. |
| 3 | `docs/revisao-orangotango` e `adr/0004-reescrita-postgresql` (não integrado, ver seção 5) | só `docs/` | Sem risco de conflito; entram em qualquer ordem. |
| 4 | `docs/integracao-validacao-demo` | `tests/integracao.test.js`, `docs/` | Por último: o roteiro e o quadro de validação descrevem o produto final e foram executados sobre a `main` integrada. |

Entre um e outro: atualizar a branch, CI do PR verde, revisão, merge, CI da `main` verde.

## 5. A integração executada (02/12)

Cada PR foi revisado e aprovado por quem não o abriu e mesclado com merge commit, e o CI da `main` ficou verde depois de cada merge. A exceção à regra "só integrar o próximo com a `main` verde" foi o #27: ele foi mesclado às 13h41, quando o CI do merge do #24 (13h29) ainda não tinha disparado por causa do incidente do GitHub Actions. A execução do #24 apareceu às 13h46, verde.

| Ordem | PR | Merge na `main` | CI da `main` depois do merge |
|:--:|---|---|---|
| 1 | #25 — História 7 na `main` | `110bfc2` | [verde](https://github.com/migueldufloth/g1126-template-prato-cheio/actions/runs/46922275419) |
| 2 | #26 — README para PostgreSQL | `1987199` | [verde](https://github.com/migueldufloth/g1126-template-prato-cheio/actions/runs/46923205819) |
| 3 | #24 — revisão do grupo orangotango | `6ef3c7d` | [verde](https://github.com/migueldufloth/g1126-template-prato-cheio/actions/runs/46928494112) |
| 4 | #27 — integração final | `e828c5b` | [verde](https://github.com/migueldufloth/g1126-template-prato-cheio/actions/runs/46927912731) |
| 5 | #28 — estado da implementação nos ADRs 0002 e 0003 | — | — |

- **Antes dos merges**, a `main` final foi simulada localmente (os PRs acima mesclados em sequência numa cópia da `main`): nenhum conflito de texto, `npm test` 58/58 no PostgreSQL 16, e `docs/evidencias/cenarios.sh` com os 14 passos no resultado esperado. A simulação seguiu só o README: `cp .env.example .env` sem editar, `npm run db:migrar`, `npm test`, `npm start`.
- **O que deu errado:** os pushes dos merges #24 e #27 ficaram mais de 10 minutos sem disparar o CI. O motivo era externo: o GitHub registrava um incidente em Actions e Webhooks (githubstatus.com, 02/12). As execuções apareceram depois, ambas verdes. Não forçamos um commit direto na `main` para disparar o CI.
- **O que ficou de fora:** o ADR 0004 (PR #8) não entrou. Ele foi fechado em 15/10 por ser quase idêntico ao ADR 0002, e o texto ainda descreve o código em SQLite.

## Referências

- FOWLER, M. *Continuous Integration*. martinfowler.com, 2006 (rev. 2024).
- FOWLER, M. *Semantic Conflict*. martinfowler.com/bliki, 2011.
- HUMBLE, J.; FARLEY, D. *Continuous Delivery*. Addison-Wesley, 2010.
- FORSGREN, N.; HUMBLE, J.; KIM, G. *Accelerate*. IT Revolution, 2018.
- Documentação do GitHub Actions: *About service containers* (PostgreSQL como serviço do job).
