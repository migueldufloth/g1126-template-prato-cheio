// Executa o roteiro de docs/demo.md pela tela, em viewport de celular.
import { chromium, devices } from 'playwright';
const B = 'http://localhost:3000';
const log = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 12 Pro'] });
const page = await ctx.newPage();
let respostas = [];
page.on('dialog', async (d) => {
  log.push(`   [${d.type()}] ${d.message()}`);
  if (d.type() === 'alert') return d.accept();
  const r = respostas.shift();
  if (r === false) return d.dismiss();
  return d.type() === 'prompt' ? d.accept(r) : d.accept();
});
const li = (n) => page.locator('#lista li', { hasText: `#${n} -` });
const foto = async (nome) => page.screenshot({ path: `/out/${nome}.png`, fullPage: true });
const lista = async () => (await page.locator('#lista li strong').allInnerTexts()).join(' | ') || (await page.locator('#lista').innerText());
const passo = (t) => log.push(`\n## ${t}`);
const pausa = () => page.waitForTimeout(600);
async function publicar(tipo, qtd, val, obs) {
  await page.fill('#tipo', tipo); await page.fill('#quantidade', qtd);
  if (val) await page.fill('#validade', val);
  if (obs) await page.fill('#observacoes', obs);
  await page.click('#publicar'); await pausa();
}

await page.goto(B); await pausa();
passo('0. Tela inicial'); log.push(`   lista: ${await lista()}`); await foto('0-inicio');

passo('1. Publicar sopa com observações');
await publicar('Sopa de legumes', '20 porções', '2026-12-03', 'retirar na portaria B até 18h');
log.push(`   lista: ${await lista()}`);
log.push(`   item #1: ${(await li(1).innerText()).split('\n').slice(0,2).join(' / ')}`);
log.push(`   formulário vazio: ${(await page.inputValue('#tipo')) === '' && (await page.inputValue('#observacoes')) === ''}`);
await foto('1-publicar-sopa');

passo('2. Publicar arroz e leite; filtrar por "sopa"; limpar filtro');
await publicar('Arroz', '10 kg', '2026-12-30'); await publicar('Leite', '12 L', '2026-12-05');
log.push(`   lista: ${await lista()}`);
await page.fill('#filtroTipo', 'sopa'); await pausa();
log.push(`   com filtro "sopa": ${await lista()}`); await foto('2-filtro-sopa');
await page.fill('#filtroTipo', ''); await pausa();
log.push(`   sem filtro: ${await lista()}`);

passo('3. Cancelar o leite (#3) e tentar reservar pela API');
respostas = [true, 'lote vencido'];
await li(3).getByRole('button', { name: 'Cancelar doação (doador)' }).click(); await pausa();
log.push(`   lista: ${await lista()}`); await foto('3-cancelar-leite');
const r = await page.request.post(`${B}/api/doacoes/3/reservar`, { data: { ong: 'Casa Esperança' } });
log.push(`   POST /api/doacoes/3/reservar → HTTP ${r.status()} ${await r.text()}`);

passo('4. Aceitar imediato o arroz (#2) por Casa Esperança');
respostas = ['Casa Esperança'];
await li(2).getByRole('button', { name: 'Aceitar Imediato' }).click(); await pausa();
log.push(`   lista: ${await lista()}`); await foto('4-aceitar-arroz');

passo('5. Reservar a sopa (#1); confirmar com Lar Solidário (erro) e com Casa Esperança');
respostas = ['Casa Esperança'];
await li(1).getByRole('button', { name: 'Reservar (tolerância 20 min)' }).click(); await pausa();
log.push(`   lista: ${await lista()}`);
await page.fill('#idReserva', '1'); await page.fill('#ongConfirmar', 'Lar Solidário');
await page.click('#btnConfirmar'); await pausa(); await foto('5a-confirmar-outra-ong');
await page.fill('#ongConfirmar', 'Casa Esperança');
await page.click('#btnConfirmar'); await pausa(); await foto('5b-confirmar-mesma-ong');

passo('6. Publicar feijão sem validade (erro)');
await publicar('Feijão', '5 kg');
log.push(`   lista: ${await lista()}`); await foto('6-publicar-sem-validade');

await browser.close();
console.log(log.join('\n'));
