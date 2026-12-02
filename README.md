# Prato Cheio — 404 Fome Not Found

Projeto da disciplina **Análise, Projeto e Desenvolvimento Ágil**.
Conecta doadores de alimentos excedentes a ONGs, antes que a comida se perca.

> Este repositório é a base do produto que evolui nas três unidades:
> walking skeleton (U1) → incremento guiado pelo projeto (U2) → produto refatorado (U3).

## Integrantes
- Miguel Angel Balladares Huertas — @miguettohuertas
- Miguel Angelo Dufloth Filho — @migueldufloth
- Lucas Honorato dos Santos — @honoratoog
- Leonardo Lotério de Lima — @leonardosth

## Diagramas

Atividade de diagramas UML (estados da doação e sequência do aceite): [docs/diagramas/README.md](docs/diagramas/README.md).

## Como rodar

Requisitos: **Node.js 22.13 ou superior** e um **PostgreSQL 16** acessível. O jeito mais simples de ter o banco é o Docker (o mesmo `postgres:16-alpine` do CI).

```bash
# 1. Subir o PostgreSQL (cria os bancos pratocheio e pratocheio_test)
docker compose up -d

# 2. Configurar a conexão (valores de exemplo, iguais aos do docker-compose.yml)
cp .env.example .env          # no Windows (PowerShell): copy .env.example .env

# 3. Os comandos do projeto
npm install       # só na primeira vez
npm run db:migrar # cria o schema no banco da DATABASE_URL
npm start         # sobe em http://localhost:3000
npm test          # roda os testes (no banco da DATABASE_URL_TEST)
npm run dev       # sobe recarregando a cada alteração
```

Para conferir que subiu: `curl http://localhost:3000/api/saude` responde `{"ok":true}`.

**Sem Docker?** Instale o PostgreSQL 16 na máquina, crie os dois bancos (`createdb pratocheio` e `createdb pratocheio_test`) e ajuste usuário e senha no `.env`:

```
DATABASE_URL=postgres://USUARIO:SENHA@localhost:5432/pratocheio
DATABASE_URL_TEST=postgres://USUARIO:SENHA@localhost:5432/pratocheio_test
```

O `.env` é lido automaticamente pelos scripts (`node --env-file-if-exists=.env`) e pelo Vitest, e não vai para o Git. **Use bancos diferentes** para `DATABASE_URL` e `DATABASE_URL_TEST`: os testes apagam as doações antes de cada caso.

## O banco: de SQLite para PostgreSQL

| Unidade | Banco | Onde está registrado |
|---|---|---|
| 1 — Análise | SQLite (`node:sqlite`, embutido) | [ADR 0001](docs/adr/0001-escolha-da-stack.md) |
| 2 — Projeto | SQLite; decisão de migrar | [ADR 0002](docs/adr/0002-migrar-sqlite-para-postgresql.md), [ADR 0003](docs/adr/0003-revisao-banco-multiplas-cidades.md) |
| 3 — Construção | **PostgreSQL 16** (`pg`) | [Refatoração 1](docs/refatoracoes.md) — PR #19, 33 testes verdes antes e depois |

A troca ficou contida em `src/db.js`: ele expõe `query(sql, valores)` devolvendo `{ rows, alteradas }` e converte `?` em `$1, $2…`, então `src/doacoes.js` e `src/app.js` não mudaram na migração. No CI, o PostgreSQL sobe como `services:` do job ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Estrutura

```
src/server.js        entrypoint (npm start)
src/db.js            conexão e schema do banco (pronto)
src/app.js           rotas da API
src/doacoes.js       regras de negócio      <- implementar (U1)
src/repositorio.js   acesso ao banco (SQL)  <- implementar (U1)
public/index.html    interface (funciona no celular)
tests/               testes automatizados
docs/analise.md      documento de análise   (Trabalho 1)
docs/projeto.md      documento de projeto   (Trabalho 2)
docs/adr/            decisões arquiteturais (Trabalho 2)
docs/validacao.md    validação e testes     (Trabalho 3)
docs/refatoracoes.md refatorações feitas    (Trabalho 3)
docs/demo.md         roteiro da demo        (Trabalho 3)
docs/retrospectivas/ retrospectiva de cada iteração
.github/workflows/   pipeline de CI
```

## Como trabalhar (fluxo de Pull Request)

A partir da Unidade 2, **nada entra direto na `main`**:

```bash
git checkout -b historia/ong-aceita-doacao
# ... implementa, escreve o teste, roda npm test ...
git commit -m "ONG aceita uma doação e ela sai da lista"
git push -u origin historia/ong-aceita-doacao
```

Abra o Pull Request no GitHub, preencha o template, espere o **CI ficar verde** e
peça a revisão de **outro integrante**. Só então faça o merge.

## O que já está pronto e o que falta

| Unidade | O que entrou | Onde ver |
|---|---|---|
| 1 | História zero: publicar → listar → aceitar (some da lista) | [`docs/analise.md`](docs/analise.md) |
| 2 | Reserva com prazo de 20 min (H4), cancelamento pelo doador (H5), filtro por tipo (H6) | [`docs/projeto.md`](docs/projeto.md) |
| 3 | Migração para PostgreSQL, 4 refatorações, observações de retirada (H7), integração e validação | [`docs/refatoracoes.md`](docs/refatoracoes.md), [`docs/validacao.md`](docs/validacao.md), [`docs/demo.md`](docs/demo.md) |

Limitações conhecidas (sem login, todo erro devolve 400, etc.): ver `docs/validacao.md` e o fim de `docs/refatoracoes.md`.

## Uso de IA

A IA pode participar da produção, mas o grupo é responsável por verificar, testar,
corrigir e **defender** o resultado. Registre em cada Pull Request o que foi gerado
com IA e o que vocês alteraram.

## Definição de pronto (DoD)

Uma história só é considerada pronta quando:

- [ ] Os critérios de aceite foram atendidos e demonstrados funcionando
- [ ] Há teste automatizado do caminho feliz e de pelo menos um caso de erro
- [ ] `npm test` passa localmente e o CI está verde no Pull Request
- [ ] O PR foi revisado e aprovado por outro integrante do grupo
- [ ] Regras de negócio ficam em `src/doacoes.js` e SQL fica só em `src/repositorio.js`
- [ ] Toda mudança de status usa `UPDATE` condicional (`AND status = ...`) e tem teste de corrida (`Promise.all`) quando houver disputa possível
- [ ] Cada mensagem de erro de regra de negócio está coberta por um teste
- [ ] Nenhum segredo foi commitado (usar `.env` / `.env.example`)
- [ ] Documentação afetada atualizada (README, `docs/`, ADR se houve decisão)
- [ ] Uso de IA registrado no PR: o que foi gerado, o que mantivemos, o que mudamos e por quê
