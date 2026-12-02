# Validação — Prato Cheio

*Trabalho 3 · confronto do produto com os critérios de aceite escritos na Unidade 1 (e com os das histórias das Entregas 2 e 3)*

**Verificar × validar.** Os testes e o CI respondem "construímos certo?" (58 testes verdes no PostgreSQL). Este quadro responde "construímos o produto certo?": cada critério combinado na análise está copiado **como foi escrito**, com status e uma evidência que outra pessoa consegue conferir sem confiar em nós.

**Onde conferir as evidências citadas:**
- **Testes** — nome do `it` entre aspas, arquivo em `tests/`. Rodar: `npm test` (58 testes, 6 arquivos).
- **CI da `main`** — GitHub Actions, workflow `CI` (PostgreSQL 16 como serviço, `npm test`, app subindo em `/api/saude`): [execução verde na `main` depois do merge do PR #27 (commit `e828c5b`)](https://github.com/migueldufloth/g1126-template-prato-cheio/actions/runs/46927912731); a sequência completa de merges e CIs está em [`docs/integracao.md`](integracao.md), seção 5. Execuções anteriores: [PR #19 (migração)](https://github.com/migueldufloth/g1126-template-prato-cheio/actions/runs/41932865595/job/126933903765?pr=19), [PR #22 (refatorações)](https://github.com/migueldufloth/g1126-template-prato-cheio/actions/runs/43136343309/job/130912489550?pr=22).
- **Execução manual** — [`docs/evidencias/execucao-2026-12-01.md`](evidencias/execucao-2026-12-01.md): os cenários C1–C3 com `curl` contra o servidor rodando, o estado gravado no PostgreSQL e a saída do `npm test`. Script reproduzível: `bash docs/evidencias/cenarios.sh`.
- **Demo** — passos de [`docs/demo.md`](demo.md).

## 1. Critérios da Unidade 1 (`docs/analise.md`)

| # | Critério de aceite (da Unidade 1) | Atende? | Evidência |
|:--:|---|:--:|---|
| 1 | **H1.** Dado que o doador informa tipo, quantidade e validade / Quando ele publica a doação / Então ela aparece com status `disponivel` | **atende** | teste "mostra a doação publicada na lista de disponíveis" (`doacoes.test.js`); execução manual, passo 1 (201, `status: disponivel`); demo, passo 2 |
| 2 | **H1.** Dado que falta algum campo obrigatório / Quando o doador tenta publicar / Então a publicação é recusada com erro 400 | **atende** | teste "recusa doação sem os campos obrigatórios"; caracterização "publicar sem campos lista os que faltam…"; integração "C3 · erro: publicação incompleta é recusada e nada é gravado"; execução manual, passo 12 (400 `campos obrigatórios ausentes: validade` e nenhuma linha gravada no `psql`); demo, passo 6 |
| 3 | **H2.** Dado que existe uma doação publicada com status `disponivel` / Quando uma ONG consulta a lista de doações / Então a doação aparece na lista | **atende** | teste "mostra a doação publicada na lista de disponíveis"; execução manual, passos 3 e 5; demo, passo 2 |
| 4 | **H3.** Dado que existe uma doação disponível / Quando uma ONG a aceita / Então a doação passa a ter status `aceita` e o nome da ONG registrado | **atende** | teste "marca a doação como aceita pela ONG"; execução manual, passo 11 (`status: aceita`, `ong` preenchida) e tabela do `psql` |
| 5 | **H3.** Dado que uma doação já foi aceita / Quando ela é consultada na lista de disponíveis / Então ela não aparece mais | **atende** | teste "remove a doação da lista de disponíveis depois de aceita"; integração C1 e C2 (lista final); execução manual, passo 14; demo, passo 4 |
| 6 | **H3.** Dado que uma doação já foi aceita por uma ONG / Quando outra ONG tenta aceitá-la / Então o pedido é recusado com erro 400 | **atende** | teste "recusa aceitar uma doação que já foi aceita por outra ONG"; `repositorio.test.js` "não aceita uma doação que já foi aceita" (prova no próprio `UPDATE`, sem passar pela regra); integração C2 (aceites simultâneos: exatamente um 200 e um 400); execução manual, passo 11 |

### O que a análise também prometeu (objetivos, hipótese, restrições)

Não são critérios de aceite, mas estão na análise e o produto precisa responder por eles.

| # | Compromisso da análise | Atende? | Evidência / o que falta |
|:--:|---|:--:|---|
| 7 | Restrição do piloto: **rodar no navegador do celular** | **parcial** | A tela tem `viewport` e layout de uma coluna, e todas as ações (publicar com observações, filtrar, reservar, aceitar, cancelar, confirmar) estão nela — demo, passos 1–6, em modo celular do navegador. Falta: teste num celular de verdade, com rede instável (3G). A suíte prova a API, não a tela. |
| 8 | Objetivo de impacto 1: **reduzir o tempo entre "disponível" e "reservada"** — o produto precisa **medir** esse tempo | **parcial** | A doação grava `criada_em` e, quando reservada, `reservada_em` (execução manual, passos 1 e 4): o tempo até a reserva é calculável. Falta: o **aceite direto** (`POST /aceitar`) não grava horário, então nesse caminho o tempo não é medido; e não há tela/relatório que mostre a medição. |
| 9 | Hipótese: "mais alimento será redistribuído antes de vencer do que pelo canal informal" | **não atende** | O experimento com doador e ONG reais nunca foi rodado (a análise o deixou "para as próximas unidades"). O produto está pronto para o piloto, mas a hipótese continua sem evidência. |

## 2. Critérios das histórias das Entregas 2 e 3 (`docs/projeto.md`)

| # | Critério | Atende? | Evidência |
|:--:|---|:--:|---|
| 10 | **H4.1** Reservar uma doação `disponivel` → `reservada`, com ONG e horário, e sai da lista | **atende** | "permite que uma ONG reserve uma doação disponível temporariamente"; "remove a doação reservada da listagem…"; integração C1; execução manual, passos 4–5 |
| 11 | **H4.2** Reservar inexistente, reservada ou aceita → 400 | **atende** | "recusa reservar uma doação inexistente"; "recusa reservar doação que já está reservada ou aceita"; caracterização "reservar: inexistente, indisponível e cancelada" |
| 12 | **H4.3** A mesma ONG confirma dentro do prazo → `aceita` | **atende** | "permite que a ONG que reservou confirme o aceite dentro do prazo"; integração C1; execução manual, passo 7 |
| 13 | **H4.4** Outra ONG tenta confirmar → 400 | **atende** | "recusa confirmação de reserva por uma ONG diferente da que reservou"; integração C1; execução manual, passo 6; demo, passo 5 |
| 14 | **H4.5** Reserva com mais de 20 min volta a `disponivel` | **atende** | "libera doação reservada de volta…(timeout)"; caracterização "reserva com 19 minutos ainda está ativa" e "…21 minutos já expirou e volta à lista". Não é mostrado na demo (exigiria esperar 20 min). |
| 15 | **H4.6** Duas ONGs reservando ao mesmo tempo → só uma consegue | **atende** | "garante que apenas uma ONG vence a corrida de reserva simultânea (Promise.all)"; `repositorio.test.js` "duas reservas simultâneas: exatamente uma vence" |
| 16 | **H5.1** Cancelar `disponivel` → `cancelada`, com data e motivo opcional | **atende** | "cancela uma doação disponível e registra data e motivo"; "aceita cancelar sem informar motivo"; integração C2; execução manual, passo 9 |
| 17 | **H5.2** Cancelada não aparece na lista | **atende** | "remove a doação cancelada da lista de disponíveis"; execução manual, passo 14 |
| 18 | **H5.3** Reservar ou aceitar cancelada → 400 "doação foi cancelada pelo doador" | **atende** | "impede que uma ONG reserve ou aceite uma doação cancelada"; integração C2; execução manual, passo 10; demo, passo 3 |
| 19 | **H5.4** Cancelar com reserva ativa ou já aceita → 400, reserva/aceite continuam | **atende** | "recusa cancelar uma doação com reserva ativa"; "recusa cancelar uma doação já aceita"; integração C1 (cancelar a aceita é recusado) |
| 20 | **H5.5** Cancelar inexistente ou já cancelada → 400 | **atende** | "recusa cancelar uma doação inexistente"; "recusa cancelar duas vezes a mesma doação" |
| 21 | **H5.6** Reserva expirada → cancelamento aceito | **atende** | "permite cancelar depois que a reserva expirou" |
| 22 | **H5.7** Cancelamento e reserva ao mesmo tempo → só um acontece | **atende** | "quando cancelamento e reserva chegam juntos, só um dos dois acontece"; `repositorio.test.js` "não cancela uma doação reservada" |
| 23 | **H6.1–H6.3** Filtro por tipo: contém o texto, sem diferenciar maiúsculas; sem correspondência → lista vazia; sem filtro → todas | **atende** | `filtro-tipo.test.js` (3 primeiros testes e "sem filtro…"); integração C1; execução manual, passo 3 |
| 24 | **H6.4** Canceladas, reservadas e aceitas não aparecem no filtro | **atende** | "não mostra doações canceladas, reservadas ou aceitas, mesmo que o tipo combine" |
| 25 | **H6.5** `%`, `_` e aspas valem como texto, sem injeção de SQL | **atende** | "trata % e _ digitados como texto comum…"; "não é vulnerável a injeção de SQL no filtro" |
| 26 | **H6.6** Filtro com mais de 50 caracteres ou repetido → 400 | **atende** | "recusa um filtro com mais de 50 caracteres"; "recusa um filtro repetido na URL" |
| 27 | **H7.1** Observações informadas aparecem na lista | **atende** | `observacoes.test.js` "guarda as observações e mostra na lista de disponíveis"; integração C1; execução manual, passos 1 e 3; demo, passo 1 |
| 28 | **H7.2–H7.3** Observações opcionais; só espaços = sem observações | **atende** | "observações são opcionais"; "texto em branco vira sem observações" |
| 29 | **H7.4** Mais de 200 caracteres ou não-texto → 400, nada gravado | **atende** | "recusa observações com mais de 200 caracteres"; "recusa observações que não sejam texto" |

## Critérios que não atendem — por quê

- **#7 Celular (parcial).** Funciona: a tela é de uma coluna, com `meta viewport`, e foi exercitada em modo celular do navegador (demo). Falta: um teste num aparelho real com rede ruim e um teste automatizado da tela (a suíte é toda pela API). Ficou de fora porque a prioridade da iteração foi a migração de banco e a integração; seria preciso um teste E2E (ex.: Playwright em viewport de celular, com rede limitada).
- **#8 Medição do tempo até a reserva (parcial).** Funciona: `criada_em` e `reservada_em` são gravados no PostgreSQL. Falta: o aceite direto não grava `aceita_em`, e ninguém vê a medição. Ficou de fora porque nenhuma história das Entregas 2–3 pediu o relatório; seria preciso uma coluna `aceita_em` (gravada no `transicionar()` do aceite e da confirmação) e uma consulta "tempo médio até reserva/aceite".
- **#9 Hipótese (não atende).** O experimento com usuários reais não foi feito em nenhuma unidade; a disciplina não teve um piloto com doador e ONG. Seria preciso rodar 2 semanas num bairro, medindo doações aceitas antes do vencimento contra o canal por WhatsApp.

**Limitações conhecidas que não quebram critério, mas aparecem na demo** (detalhes no fim de [`docs/refatoracoes.md`](refatoracoes.md)):
- todo erro devolve **400**, inclusive "doação não encontrada" (deveria ser 404) — execução manual, passo 13;
- aceitar uma doação **reservada** responde "doação já foi aceita por outra ONG" (mensagem que engana);
- **sem login**: qualquer um publica, cancela ou aceita em nome de qualquer ONG; sem `ong` no corpo, a ação vai em nome de "ONG";
- a expiração de 20 min é "preguiçosa": só acontece quando alguém consulta.

## Mudanças de critério ao longo do semestre

- **"Recusada com erro 400" (critérios #2 e #6)** foi escrito na Unidade 1 pensando em todo erro como 400. Hoje vemos que "não encontrada" deveria ser 404 e "já aceita" poderia ser 409. O critério continua atendido como foi escrito, mas, se reescrito, diria "recusado com mensagem clara e código adequado (400 entrada inválida, 404 inexistente, 409 conflito)".
- **O critério #6 não provava a regra central.** Os testes de "aceitar duas vezes" e as corridas com `Promise.all` passavam **mesmo sem** a condição `AND status = ?` no `UPDATE`, porque a regra confere o status antes de gravar (achado das refatorações, Aula 12). A evidência real passou a ser `tests/repositorio.test.js`, que chama o repositório direto. Aprendizado: um critério atendido "pelo teste" depende de o teste conseguir falhar.
- **Faltou um critério de medição na Unidade 1.** A história zero deveria gravar o instante da publicação e do aceite (a "medição que faltava"); escrevemos critérios só de comportamento. A versão medível seria: "Dado uma doação aceita, então ficam gravados o horário da publicação e o horário do aceite" — é o que falta no #8.

## Uso de IA

- **Nesta iteração (integração final, 01/12):** Miguel Balladares usou o Claude (Anthropic) como colaborador para: diagnosticar o repositório (descobriu que a História 7 tinha sido mesclada em `migracao/postgres` e não na `main`); fazer o merge e corrigir o teste de caracterização que quebrou (conflito de sentido); acrescentar o campo de observações na tela; reescrever o README para PostgreSQL e corrigir a leitura do `.env`; escrever `tests/integracao.test.js` e `docs/evidencias/cenarios.sh`; rodar os cenários num PostgreSQL 16 e registrar as saídas; e rascunhar este quadro, `docs/demo.md`, `docs/integracao.md` e o rascunho da retrospectiva.
- **O que verificamos:** rodamos `npm test` (58/58) e o roteiro da demo; conferimos cada linha do quadro contra o nome real do teste e a saída real em `docs/evidencias/`; conferimos os critérios copiados contra `docs/analise.md` e `docs/projeto.md`.
- **O que alteramos / decidimos nós:** *[preencher: o que o grupo mudou no rascunho — status revistos, frases reescritas]*. O status de cada critério é do grupo: quem marca "atende" é quem viu a evidência.
- Uso de IA em iterações anteriores: `docs/projeto.md` (seção 7) e `docs/refatoracoes.md`.
