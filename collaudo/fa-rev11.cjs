/* Collaudo rev 11 di ANAGRAFICHE (dati INVENTATI): 💾 rosso vivo con scritta gialla sulla riga del titolo, a destra; grigiolino e spento se non c'è
   niente da salvare. Banco comune 8340. Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev11.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const EJ = require('/home/user/rendicontazione-usoint/collaudo/comune/.strumenti/node_modules/exceljs');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/'; const PNG = process.argv[3] || '';
const OUT = path.join(__dirname, 'out', 'rev11'); fs.mkdirSync(OUT, { recursive: true });
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda({ codice: 'ROS1', cognome: 'ROSSI', nome: 'ANNA', dip: true, legami: { dip: 'A1' } }),
  'anagrafiche/A2': scheda({ codice: 'VER1', cognome: 'VERDI', nome: 'LUCA', col: true, legami: { col: 'VERDI LUCA' } }),
  'anagrafiche/A3': scheda({ codice: 'BIA1', cognome: 'BIANCHI', nome: 'GIO', col: true, piva: true, partitaIva: '11111111115', legami: { col: 'BIANCHI GIO' } })   /* legami già messi: all'apertura niente da salvare (rev 6) */
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, vp){
  const ctx = await br.newContext({ viewport: vp || { width: 1400, height: 950 }, acceptDownloads: true });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.__dial = []; pg.on('dialog', d => { pg.__dial.push(d.message()); d.accept().catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E };
}
const dump = pg => pg.evaluate(p => __fakefb.dump(p), FO);
const sel = async (pg, nome) => { await pg.locator('.voce', { hasText: nome }).click(); await pg.waitForTimeout(300); };
async function scrivi(pg, k, v){ const el = pg.locator('[data-campo="' + k + '"]'); await el.fill(''); await el.type(v); await el.press('Tab'); await pg.waitForTimeout(200); }
const stile = pg => pg.$eval('#btnSalva', b => { const c = getComputedStyle(b); return { bg: c.backgroundColor, col: c.color, dis: b.disabled, op: c.opacity }; });
(async () => {
  const br = await chromium.launch();
  const { ctx, pg, E } = await apri(br, 'anag', 'fa11');
  T('B01 targhetta rev 11 o successiva', (m => m && +m[1] >= 11)(/rev (\d+) · /.exec(await pg.innerText('.testa .rev'))));
  let st = await stile(pg);
  T('B02 niente da salvare: grigiolino e spento', st.dis && st.bg === 'rgb(229, 231, 235)' && st.col === 'rgb(156, 163, 175)' && st.op === '1', JSON.stringify(st));
  const pos = await pg.evaluate(() => { const b = document.getElementById('btnSalva').getBoundingClientRect(), t = document.querySelector('.t1').getBoundingClientRect(), a = document.querySelector('.azioni').getBoundingClientRect();
    return { destra: Math.round(innerWidth - b.right), stessaRigaTitolo: b.top < t.bottom && b.bottom > t.top, sopraAzioni: b.bottom <= a.top + 2, dentroTit: !!document.querySelector('.tit #btnSalva') }; });
  T('B03 💾 sulla riga del titolo, a destra, sopra gli altri pulsanti', pos.dentroTit && pos.destra < 30 && pos.stessaRigaTitolo && pos.sopraAzioni, JSON.stringify(pos));
  await sel(pg, 'ROSSI'); await scrivi(pg, 'luogoNascita', 'PROVOPOLI');
  st = await stile(pg);
  T('B04 con una modifica: rosso vivo con scritta gialla, acceso', !st.dis && st.bg === 'rgb(225, 6, 0)' && st.col === 'rgb(255, 230, 0)', JSON.stringify(st));
  await pg.click('#btnSalva'); await pg.waitForTimeout(1200);
  const d = await dump(pg);
  T('B05 il 💾 salva davvero', d['anagrafiche/A1'] && d['anagrafiche/A1'].luogoNascita === 'PROVOPOLI', d['anagrafiche/A1'] && d['anagrafiche/A1'].luogoNascita);
  st = await stile(pg); T('B06 dopo il salvataggio torna grigiolino', st.dis && st.bg === 'rgb(229, 231, 235)', JSON.stringify(st));
  const n = await pg.$$eval('.azioni .btn', v => v.filter(b => b.id !== 'btnFoTutti').map(b => b.textContent.trim()));   /* dalla rev 16 il pulsante «🔗 Collega gli account di Fogli ore» si toglie prima del confronto (attesa aggiornata, non aggirata) */
  /* rev 13: le icone nuove (⬅️, 🚪) si tolgono prima del confronto */ const ni = n.map(t => t.replace(/\uFE0F/g, '').replace(/^🚪 /, ''));
  T('B07 gli altri pulsanti ci sono tutti, nello stesso ordine', JSON.stringify(ni) === JSON.stringify(['➕ Nuova persona', '⬅ Trasferisci da Dipendenti', '⬅ Trasferisci da Collaboratori (questo browser)', '⬅ Trasferisci da Collaboratori (backup)', '⬅ Importa da Excel', '📊 Excel', '📥 Backup', '📂 Ripristina backup', 'Esci']), n.join(' | '));
  for (const w of [390, 1700]) { await pg.setViewportSize({ width: w, height: 850 }); await pg.waitForTimeout(400);
    const sc = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, dx: Math.round(innerWidth - document.getElementById('btnSalva').getBoundingClientRect().right) }));
    T('B08 a ' + w + 'px nessuno scorrimento laterale e 💾 a destra', sc.sw <= sc.w && sc.dx < 30, JSON.stringify(sc)); }
  T('B09 nessun errore di pagina', !E.length, E.join(' | '));
  await br.close(); console.log('\n=== fa-rev11: ' + P + ' superati, ' + F + ' falliti ==='); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
