# Roteiro da demo — Prato Cheio

*Trabalho 3 · 3 minutos · outra pessoa precisa conseguir reproduzir só lendo isto*

## Antes de começar (fora dos 3 minutos)

Pré-requisitos: Node.js 22.13+, Docker (ou um PostgreSQL 16 instalado — ver README).

```bash
docker compose down -v && docker compose up -d   # PostgreSQL limpo (a demo assume os ids 1, 2, 3)
cp .env.example .env                              # Windows (PowerShell): copy .env.example .env
npm install
npm run db:migrar                                 # deve imprimir: schema criado
npm start                                         # deve imprimir: Prato Cheio rodando em http://localhost:3000
```

1. Abrir `http://localhost:3000` no Chrome ou no Edge.
2. Ligar o **modo celular**: `F12` → `Ctrl+Shift+M` → escolher um aparelho (ex.: "iPhone 12 Pro"). A tela mostra "Publicar doação", a lista "Nenhuma doação disponível no momento." e "Confirmar reserva ativa".
3. Deixar um terminal aberto ao lado (para o passo 3).

## Roteiro (3 minutos)

| Tempo | O que mostrar | O que se prova |
|---|---|---|
| 0:00–0:20 | O problema em uma frase | por que o produto existe |
| 0:20–1:50 | Passos 1 a 4: publicar com observações, filtrar, cancelar, aceitar | o produto executa ponta a ponta, sobre PostgreSQL |
| 1:50–2:30 | Passos 5 e 6: reserva confirmada por outra ONG, publicação incompleta | o limite foi pensado |
| 2:30–3:00 | O que falta e por quê | sabemos onde estamos |

**Fala de abertura (0:00–0:20):** "Restaurantes e padarias jogam fora comida boa porque avisar as ONGs pelo WhatsApp é lento. O Prato Cheio é um canal único: o doador publica, a ONG vê e garante a doação, e uma doação nunca vai para duas ONGs."

## Passo a passo reproduzível

| # | Ação exata | Resultado esperado |
|:--:|---|---|
| 1 | Em **Publicar doação**: Tipo `Sopa de legumes`, Quantidade `20 porções`, Validade `03/12/2026` (o campo segue o idioma do navegador: em inglês, digitar `12/03/2026`), Observações `retirar na portaria B até 18h` → **Publicar**. | Na lista aparece **#1 - Sopa de legumes — 20 porções (validade: 2026-12-03)** e, abaixo, *Obs.: retirar na portaria B até 18h*. Os campos do formulário ficam vazios. |
| 2 | Publicar também `Arroz` · `10 kg` · `30/12/2026` e `Leite` · `12 L` · `05/12/2026` (sem observações). Depois digitar `sopa` em **Filtrar por tipo de alimento** e então apagar o filtro. | A lista mostra #1, #2 e #3. Com o filtro `sopa`, só a #1 aparece; sem o filtro, as três voltam. |
| 3 | No **#3 Leite**, clicar **Cancelar doação (doador)** → OK → motivo `lote vencido` → OK. No terminal, tentar reservar a doação cancelada: `curl -X POST http://localhost:3000/api/doacoes/3/reservar -H "Content-Type: application/json" -d "{\"ong\":\"Casa Esperança\"}"` | Alerta "Doação #3 cancelada." e o leite some da lista. O `curl` responde `{"erro":"doação foi cancelada pelo doador"}` (HTTP 400): a doação cancelada não pode ser reservada. |
| 4 | No **#2 Arroz**, clicar **Aceitar Imediato** → ONG `Casa Esperança` → OK. | Alerta "Doação #2 aceita com sucesso por Casa Esperança!" e o arroz some da lista (só a sopa fica). |
| 5 | **Caso de erro:** na **#1 Sopa**, clicar **Reservar (tolerância 20 min)** → ONG `Casa Esperança` → OK. Em **Confirmar reserva ativa**: ID `1`, ONG `Lar Solidário` → **Confirmar Coleta**. Depois repetir com ONG `Casa Esperança`. | Reserva: alerta "Doação #1 reservada com sucesso para Casa Esperança!…" e a sopa sai da lista. Com Lar Solidário: alerta **"Erro ao confirmar: doação foi reservada por outra ONG"**. Com Casa Esperança: alerta "Reserva da doação #1 confirmada com sucesso! Status atualizado para 'aceita'." |
| 6 | **Caso de erro:** publicar Tipo `Feijão`, Quantidade `5 kg`, **sem validade** → **Publicar**. | Alerta **"Erro ao publicar: campos obrigatórios ausentes: validade"**; nada é publicado (a lista continua "Nenhuma doação disponível no momento."). |

**Fala de fechamento — o que falta e por quê (2:30–3:00):**
- **Sem login.** Quem cancela não precisa provar que é o doador, e qualquer um aceita em nome de qualquer ONG. Ficou fora do escopo desde a análise, porque o piloto é de um bairro só.
- **Todo erro devolve 400**, até "doação não encontrada", que deveria ser 404. Corrigir muda a API, então ficou como história futura; depois da refatoração, a mudança fica num lugar só (`rota()` em `src/app.js`).
- **Ninguém confirma a coleta, e o tempo até o aceite não é medido** no aceite direto. A validação marca isso como parcial (`docs/validacao.md`, #8).
- **Não testamos num celular de verdade com rede ruim**, só no modo celular do navegador.

## Se der errado na hora

- `DATABASE_URL não definida` → faltou o `.env` (`cp .env.example .env`).
- `ECONNREFUSED 127.0.0.1:5432` → o PostgreSQL não está no ar (`docker compose up -d`).
- Os ids não são 1, 2, 3 → o banco tinha dados; rodar `docker compose down -v && docker compose up -d` e `npm run db:migrar` de novo.

## Evidência da mesma sequência pela API

Os passos acima, feitos com `curl`, com as respostas reais e o estado final no PostgreSQL: [`docs/evidencias/execucao-2026-12-01.md`](evidencias/execucao-2026-12-01.md) (script: `bash docs/evidencias/cenarios.sh`). Automatizados em `tests/integracao.test.js`.

## Testado por

Outro integrante executou este roteiro: **Miguel Angelo Dufloth Filho**, em **02/12/2026**, a partir de um clone novo do GitHub (`main` em `e828c5b`), seguindo só o README e este arquivo. Os passos na tela foram feitos com um navegador automatizado em viewport de celular, com captura de cada passo, e conferidos por ele. Resultado: 6 de 6 passos como o esperado. Evidência: [`docs/evidencias/demo-tela-2026-12-02.md`](evidencias/demo-tela-2026-12-02.md).
Onde travou / o que mudou no roteiro depois disso: **não travou. O campo de validade segue o idioma do navegador (`mm/dd/yyyy` em inglês, `dd/mm/aaaa` em português); acrescentamos esse aviso no passo 1.**
