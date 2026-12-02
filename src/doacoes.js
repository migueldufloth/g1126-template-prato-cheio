// Regras de negócio das doações.
import * as repo from './repositorio.js';
import { STATUS } from './status.js';

const CAMPOS_OBRIGATORIOS = ['tipo', 'quantidade', 'validade'];
const ERRO_JA_ACEITA = 'doação já foi aceita por outra ONG';
const ERRO_CANCELADA = 'doação foi cancelada pelo doador';

// Toda operação sobre uma doação começa igual: ela precisa existir.
async function buscarExistente(id) {
  const doacao = await repo.buscarPorId(id);
  if (!doacao) throw new Error('doação não encontrada');
  return doacao;
}

// História zero — "um doador publica uma doação".
// Critério: tipo, quantidade e validade são obrigatórios.
export async function criarDoacao({ tipo, quantidade, validade, observacoes } = {}) {
  const faltando = CAMPOS_OBRIGATORIOS.filter((campo) => !{ tipo, quantidade, validade }[campo]);
  if (faltando.length > 0) {
    throw new Error(`campos obrigatórios ausentes: ${faltando.join(', ')}`);
  }
  const obs = validarObservacoes(observacoes);
  return repo.inserir({ tipo, quantidade, validade, observacoes: obs });
}

// História zero — "uma ONG vê as doações disponíveis".
// História 6 (Entrega 2) — "uma ONG filtra as doações disponíveis por tipo de alimento".
// Critérios: filtro opcional e parcial; texto vazio equivale a sem filtro;
// filtro inválido (não é texto ou passa de 50 caracteres) é recusado.
const TAMANHO_MAX_FILTRO = 50;

export async function listarDisponiveis({ tipo } = {}) {
  if (tipo !== undefined) {
    if (typeof tipo !== 'string') throw new Error('filtro de tipo inválido');
    if (tipo.trim().length > TAMANHO_MAX_FILTRO) {
      throw new Error(`filtro de tipo deve ter no máximo ${TAMANHO_MAX_FILTRO} caracteres`);
    }
  }
  return repo.listarDisponiveis({ tipo: tipo?.trim() });
}

// História zero — "uma ONG aceita uma doação".
// Regra do caso: uma doação aceita não fica disponível para outra ONG.
export async function aceitar(id, ong) {
  const doacao = await buscarExistente(id);
  if (doacao.status === STATUS.CANCELADA) throw new Error(ERRO_CANCELADA);
  if (doacao.status !== STATUS.DISPONIVEL) throw new Error(ERRO_JA_ACEITA);

  const atualizada = await repo.aceitar(id, ong);
  if (!atualizada) throw new Error(ERRO_JA_ACEITA);
  return atualizada;
}

// Decisão 2 (Aula 6) — "uma ONG reserva uma doação temporariamente".
export async function reservar(id, ong) {
  const doacao = await buscarExistente(id);
  if (doacao.status === STATUS.CANCELADA) throw new Error(ERRO_CANCELADA);
  if (doacao.status !== STATUS.DISPONIVEL) throw new Error('doação não está disponível para reserva');

  const atualizada = await repo.reservar(id, ong);
  if (!atualizada) throw new Error('doação não está disponível para reserva');
  return atualizada;
}

// Decisão 2 (Aula 6) — "uma ONG confirma a doação que reservou dentro do prazo".
export async function confirmarReserva(id, ong) {
  const doacao = await buscarExistente(id);
  if (doacao.status !== STATUS.RESERVADA) throw new Error('doação não está em estado de reserva');
  if (doacao.reservada_por !== ong) throw new Error('doação foi reservada por outra ONG');

  const atualizada = await repo.confirmarReserva(id, ong);
  if (!atualizada) throw new Error('reserva expirada ou inválida');
  return atualizada;
}

// História 2 (Entrega 2) — "um doador cancela uma doação que ainda está disponível".
// Critério: só cancela se estiver `disponivel`. Reservada (com reserva ativa),
// aceita ou já cancelada é recusada, para não tirar o alimento de uma ONG que
// já se comprometeu com ele. Reserva vencida já voltou a `disponivel` e pode ser cancelada.
const MENSAGEM_POR_STATUS = {
  [STATUS.RESERVADA]: 'doação está reservada por uma ONG e não pode ser cancelada',
  [STATUS.ACEITA]: 'doação já foi aceita por uma ONG e não pode ser cancelada',
  [STATUS.CANCELADA]: 'doação já foi cancelada',
};

export async function cancelar(id, { motivo } = {}) {
  const doacao = await buscarExistente(id);
  if (doacao.status !== STATUS.DISPONIVEL) {
    throw new Error(MENSAGEM_POR_STATUS[doacao.status] ?? 'doação não pode ser cancelada');
  }

  const atualizada = await repo.cancelar(id, motivo?.trim() || null);
  // Entre a verificação e a gravação outra requisição pode ter mudado o status
  // (por exemplo, uma ONG reservou). O UPDATE condicional não altera nada e recusamos.
  if (!atualizada) throw new Error('doação deixou de estar disponível e não pode ser cancelada');
  return atualizada;
}

// História 7 (Entrega 3) — "doador adiciona observações de retirada ao publicar".
// Critérios: campo opcional; texto em branco equivale a sem observações;
// não-texto ou mais de 200 caracteres é recusado.
const TAMANHO_MAX_OBSERVACOES = 200;

function validarObservacoes(observacoes) {
  if (observacoes === undefined || observacoes === null) return null;
  if (typeof observacoes !== 'string') throw new Error('observações inválidas');
  const texto = observacoes.trim();
  if (texto.length > TAMANHO_MAX_OBSERVACOES) {
    throw new Error(`observações devem ter no máximo ${TAMANHO_MAX_OBSERVACOES} caracteres`);
  }
  return texto || null;
}
