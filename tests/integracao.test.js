// Testes de integração (Trabalho 3): cada cenário atravessa várias histórias
// pela API, sobre o PostgreSQL, e confere o ESTADO FINAL — não só o status HTTP.
// Os mesmos cenários são executados à mão no roteiro da demo (docs/demo.md) e
// as saídas reais estão em docs/evidencias/.
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { migrar, limparBanco, encerrar } from '../src/db.js';

const app = criarApp();

async function publicar(dados) {
  const res = await request(app).post('/api/doacoes').send(dados);
  expect(res.status).toBe(201);
  return res.body;
}
const acao = (id, nome, corpo = {}) => request(app).post(`/api/doacoes/${id}/${nome}`).send(corpo);
const disponiveis = async (tipo) =>
  (await request(app).get('/api/doacoes').query(tipo ? { tipo } : {})).body;

describe('integração: cenários que atravessam várias histórias', () => {
  beforeEach(async () => { await migrar(); await limparBanco(); });
  afterAll(async () => { await encerrar(); });

  it('C1 · publicar com observações (H7) → filtrar por tipo (H6) → reservar e confirmar (H4) → sai da lista (H1–3)', async () => {
    const sopa = await publicar({ tipo: 'Sopa de legumes', quantidade: '20 porções',
      validade: '2026-12-03', observacoes: 'retirar na portaria B até 18h' });
    await publicar({ tipo: 'Pão francês', quantidade: '40 unidades', validade: '2026-12-02' });

    const filtradas = await disponiveis('sopa');
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0]).toMatchObject({ id: sopa.id, observacoes: 'retirar na portaria B até 18h' });

    const reserva = await acao(sopa.id, 'reservar', { ong: 'Casa Esperança' });
    expect(reserva.body).toMatchObject({ status: 'reservada', reservada_por: 'Casa Esperança' });
    expect((await disponiveis()).map((d) => d.tipo)).toEqual(['Pão francês']);

    const intrusa = await acao(sopa.id, 'confirmar', { ong: 'Lar Solidário' });
    expect(intrusa.status).toBe(400);
    expect(intrusa.body.erro).toBe('doação foi reservada por outra ONG');

    const confirmada = await acao(sopa.id, 'confirmar', { ong: 'Casa Esperança' });
    expect(confirmada.body).toMatchObject({ status: 'aceita', ong: 'Casa Esperança',
      observacoes: 'retirar na portaria B até 18h' });

    const cancelarAceita = await acao(sopa.id, 'cancelar', { motivo: 'desisti' });
    expect(cancelarAceita.status).toBe(400);
    expect((await disponiveis('sopa'))).toEqual([]);
  });

  it('C2 · doador cancela (H5) → ONG não consegue reservar; duas ONGs disputam outra doação → só uma vence (H3)', async () => {
    const leite = await publicar({ tipo: 'Leite', quantidade: '12 L', validade: '2026-12-05' });
    const arroz = await publicar({ tipo: 'Arroz', quantidade: '10 kg', validade: '2026-12-30' });

    const cancelada = await acao(leite.id, 'cancelar', { motivo: 'lote vencido' });
    expect(cancelada.body).toMatchObject({ status: 'cancelada', motivo_cancelamento: 'lote vencido' });
    expect(cancelada.body.cancelada_em).toBeTruthy();

    const reservarCancelada = await acao(leite.id, 'reservar', { ong: 'Casa Esperança' });
    expect(reservarCancelada.status).toBe(400);
    expect(reservarCancelada.body.erro).toBe('doação foi cancelada pelo doador');

    const [a, b] = await Promise.all([
      acao(arroz.id, 'aceitar', { ong: 'Casa Esperança' }),
      acao(arroz.id, 'aceitar', { ong: 'Lar Solidário' }),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 400]);
    const vencedora = a.status === 200 ? a.body.ong : b.body.ong;
    const perdedora = a.status === 400 ? a.body : b.body;
    expect(perdedora.erro).toBe('doação já foi aceita por outra ONG');

    const novaReserva = await acao(arroz.id, 'reservar', { ong: 'Outra ONG' });
    expect(novaReserva.status).toBe(400);
    expect(['Casa Esperança', 'Lar Solidário']).toContain(vencedora);
    expect(await disponiveis()).toEqual([]);
  });

  it('C3 · erro: publicação incompleta é recusada e nada é gravado; doação inexistente é recusada', async () => {
    const antes = await disponiveis();
    const incompleta = await request(app).post('/api/doacoes')
      .send({ tipo: 'Feijão', quantidade: '5 kg', observacoes: 'portaria A' });
    expect(incompleta.status).toBe(400);
    expect(incompleta.body.erro).toBe('campos obrigatórios ausentes: validade');
    expect(await disponiveis()).toEqual(antes);

    const inexistente = await acao(9999, 'aceitar', { ong: 'Casa Esperança' });
    expect(inexistente.status).toBe(400); // limitação conhecida: deveria ser 404
    expect(inexistente.body.erro).toBe('doação não encontrada');
  });
});
