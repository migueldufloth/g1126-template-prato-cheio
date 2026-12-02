#!/usr/bin/env bash
# Executa os cenários de integração contra o servidor rodando (npm start).
# Uso: bash docs/evidencias/cenarios.sh [http://localhost:3000]
# Pré-requisito: banco limpo (os ids abaixo assumem que é a primeira execução
# depois de `npm run db:migrar` num banco vazio; com dados antigos os ids mudam).
B=${1:-http://localhost:3000}
J='Content-Type: application/json'
passo() { echo; echo "### $1"; }
req() { echo "\$ $*"; curl -s -w '\n[HTTP %{http_code}]\n' "$@"; }

passo "Saúde"
req $B/api/saude

echo; echo "======== C1 · publicar com observações → filtrar → reservar → confirmar"
passo "1. Doador publica sopa com observações (H7)"
req -X POST $B/api/doacoes -H "$J" -d '{"tipo":"Sopa de legumes","quantidade":"20 porções","validade":"2026-12-03","observacoes":"retirar na portaria B até 18h"}'
passo "2. Doador publica pão"
req -X POST $B/api/doacoes -H "$J" -d '{"tipo":"Pão francês","quantidade":"40 unidades","validade":"2026-12-02"}'
passo "3. ONG filtra por 'sopa' (H6)"
req "$B/api/doacoes?tipo=sopa"
passo "4. Casa Esperança reserva a sopa (H4)"
req -X POST $B/api/doacoes/1/reservar -H "$J" -d '{"ong":"Casa Esperança"}'
passo "5. Lista de disponíveis: só o pão"
req $B/api/doacoes
passo "6. ERRO: Lar Solidário tenta confirmar a reserva da outra ONG"
req -X POST $B/api/doacoes/1/confirmar -H "$J" -d '{"ong":"Lar Solidário"}'
passo "7. Casa Esperança confirma (reservada → aceita)"
req -X POST $B/api/doacoes/1/confirmar -H "$J" -d '{"ong":"Casa Esperança"}'

echo; echo "======== C2 · cancelar e disputa entre duas ONGs"
passo "8. Doador publica leite e arroz"
req -X POST $B/api/doacoes -H "$J" -d '{"tipo":"Leite","quantidade":"12 L","validade":"2026-12-05"}'
req -X POST $B/api/doacoes -H "$J" -d '{"tipo":"Arroz","quantidade":"10 kg","validade":"2026-12-30"}'
passo "9. Doador cancela o leite (H5)"
req -X POST $B/api/doacoes/3/cancelar -H "$J" -d '{"motivo":"lote vencido"}'
passo "10. ERRO: ONG tenta reservar o leite cancelado"
req -X POST $B/api/doacoes/3/reservar -H "$J" -d '{"ong":"Casa Esperança"}'
passo "11. Duas ONGs aceitam o arroz ao mesmo tempo (só uma vence)"
curl -s -w ' [HTTP %{http_code}]\n' -X POST $B/api/doacoes/4/aceitar -H "$J" -d '{"ong":"Casa Esperança"}' > /tmp/a.txt &
curl -s -w ' [HTTP %{http_code}]\n' -X POST $B/api/doacoes/4/aceitar -H "$J" -d '{"ong":"Lar Solidário"}' > /tmp/b.txt &
wait; echo "Casa Esperança: $(cat /tmp/a.txt)"; echo "Lar Solidário:  $(cat /tmp/b.txt)"

echo; echo "======== C3 · casos de erro"
passo "12. ERRO: publicar sem validade"
req -X POST $B/api/doacoes -H "$J" -d '{"tipo":"Feijão","quantidade":"5 kg"}'
passo "13. ERRO: aceitar doação inexistente (limitação: devolve 400, não 404)"
req -X POST $B/api/doacoes/9999/aceitar -H "$J" -d '{"ong":"Casa Esperança"}'
passo "14. Lista final de disponíveis: só o pão (sopa e arroz aceitos, leite cancelado)"
req $B/api/doacoes
