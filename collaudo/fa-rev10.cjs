/* Collaudo rev 10 di ANAGRAFICHE (dati INVENTATI): spunta «Titolare P.IVA», campi Partita IVA / Ragione sociale / PEC, badge «P»,
   filtro «Titolari P.IVA», avvisi sulla partita IVA, 💾, Excel con le 4 colonne in più. Confronto con la rev 9 in /anag9/.
   Banco comune 8340. Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev10.cjs [porta] [cartella-png] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const EJ = require('/home/user/rendicontazione-usoint/collaudo/comune/.strumenti/node_modules/exceljs');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/'; const PNG = process.argv[3] || '';
const OUT = path.join(__dirname, 'out', 'rev10'); fs.mkdirSync(OUT, { recursive: true });
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda({ codice: 'ROS1', cognome: 'ROSSI', nome: 'ANNA', dip: true }),
  'anagrafiche/A2': scheda({ codice: 'VER1', cognome: 'VERDI', nome: 'LUCA', col: true }),
  'anagrafiche/A3': scheda({ codice: 'BIA1', cognome: 'BIANCHI', nome: 'GIO', col: true, piva: true, partitaIva: '11111111115' })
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
(async () => {
  const br = await chromium.launch();
  /* rev 9: niente spunta P.IVA */
  const V = await apri(br, 'anag9', 'r10-v9'); await sel(V.pg, 'ROSSI');
  T('Y00 rev 9 (confronto): nessuna spunta «Titolare P.IVA» e nessun filtro', !(await V.pg.$('[data-cat="piva"]')) && !/Titolari P\.IVA/.test(await V.pg.innerText('body')));
  await V.ctx.close();
  const A = await apri(br, 'anag', 'r10'); const pg = A.pg;
  T('Y01 targhetta rev 10 o successiva', (m => m && +m[1] >= 10)(/rev (\d+) · /.exec(await pg.innerText('.rev'))));   /* dalla rev 11: attesa aggiornata, non aggirata */
  T('Y02 filtro «Titolari P.IVA 1» e badge «P» su BIANCHI', /Titolari P\.IVA 1/.test(await pg.innerText('.filtri')) && (await pg.locator('.voce', { hasText: 'BIANCHI' }).locator('.cat-p').count()) === 1);
  await pg.click('[data-filtro="piva"]'); await pg.waitForTimeout(300);
  let voci = await pg.$$eval('.voce .v-nome', v => v.map(x => x.innerText));
  T('Y03 il filtro mostra solo BIANCHI', JSON.stringify(voci) === '["BIANCHI GIO"]', voci.join(','));
  await pg.click('[data-filtro="tutti"]'); await pg.waitForTimeout(300);
  await sel(pg, 'ROSSI');
  T('Y04 ROSSI: spunta presente e spenta, riquadro P.IVA nascosto', (await pg.$('[data-cat="piva"]')) && !(await pg.isChecked('[data-cat="piva"]')) && !/Titolare di partita IVA/.test(await pg.innerText('#scheda')));
  await pg.check('[data-cat="piva"]'); await pg.waitForTimeout(400);
  const av = await pg.innerText('#avvisi');
  T('Y05 spuntando compare il riquadro e l\'avviso «manca la partita IVA»', /Titolare di partita IVA/.test(await pg.innerText('#scheda')) && /manca la partita IVA/.test(av), av);
  await scrivi(pg, 'partitaIva', '12345678901');
  T('Y06 partita IVA sbagliata: ✗ e avviso', /non torna/.test(await pg.innerText('#avvisi')), await pg.innerText('#avvisi'));
  await scrivi(pg, 'partitaIva', '11111111115');
  T('Y07 stessa partita IVA di BIANCHI: avviso del doppione', /è anche di BIANCHI GIO/.test(await pg.innerText('#avvisi')), await pg.innerText('#avvisi'));
  await scrivi(pg, 'partitaIva', '01234567897'); await scrivi(pg, 'ragSoc', 'studio rossi'); await scrivi(pg, 'pec', 'anna@pec.it');
  const av2 = await pg.innerText('#avvisi');
  T('Y08 partita IVA giusta: nessun avviso sulla partita IVA', !/partita IVA/.test(av2), av2);
  const pre = await dump(pg);
  T('Y09 niente nell\'archivio prima del 💾', !pre['anagrafiche/A1'].piva);
  await pg.click('#btnSalva'); await pg.waitForTimeout(900);
  const d1 = (await dump(pg))['anagrafiche/A1'];
  T('Y10 col 💾: piva true, partita IVA, ragione sociale in maiuscolo, PEC; i 13 campi e le categorie intatti', d1.piva === true && d1.partitaIva === '01234567897' && d1.ragSoc === 'STUDIO ROSSI' && d1.pec === 'anna@pec.it' && d1.dip === true && d1.cognome === 'ROSSI', JSON.stringify(d1).slice(0, 260));
  const d2 = (await dump(pg))['anagrafiche/A2'];
  T('Y11 le altre schede: nessun valore P.IVA inventato (piva falso, campi vuoti)', !d2.piva && !d2.partitaIva && !d2.ragSoc && !d2.pec, JSON.stringify(d2).slice(0, 200));
  await pg.reload(); await pg.waitForSelector('#btnSalva'); await pg.waitForTimeout(600); await sel(pg, 'ROSSI');
  T('Y12 dopo il ricaricamento la spunta e la partita IVA ci sono', await pg.isChecked('[data-cat="piva"]') && await pg.inputValue('[data-campo="partitaIva"]') === '01234567897');
  /* togliere solo categorie → avviso «nessuna app la vedrà» */
  await sel(pg, 'VERDI'); await pg.uncheck('[data-cat="col"]'); await pg.waitForTimeout(400);
  T('Y13 senza categorie: avviso che nomina anche il titolare di partita IVA', /né come titolare di partita IVA/.test(await pg.innerText('#avvisi')), await pg.innerText('#avvisi'));
  await pg.check('[data-cat="col"]'); await pg.waitForTimeout(300);
  /* Excel */
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 20000 }), pg.click('#btnExcel')]); const f = path.join(OUT, dl.suggestedFilename()); await dl.saveAs(f);
  const wb = new EJ.Workbook(); await wb.xlsx.readFile(f); const ws = wb.worksheets[0]; let intest = null, riga = null, tot = '';
  ws.eachRow(r => { const v = r.values.map(x => x && x.richText ? x.richText.map(t => t.text).join('') : x); if (v.indexOf('PARTITA IVA') >= 0) intest = v; if (v.indexOf('ROSSI') >= 0) riga = v; if (typeof v[1] === 'string' && /^TOTALE/.test(v[1])) tot = v[1]; });
  T('Y14 Excel: 4 colonne in fondo (TITOLARE P.IVA, PARTITA IVA, RAGIONE SOCIALE, PEC)', intest && intest.slice(-4).join('|') === 'TITOLARE P.IVA|PARTITA IVA|RAGIONE SOCIALE|PEC', intest && intest.slice(-5).join('|'));
  T('Y15 Excel: riga di ROSSI con i suoi valori', riga && riga.slice(-3).join('|') === '01234567897|STUDIO ROSSI|anna@pec.it', riga && riga.slice(-4).join('|'));
  T('Y16 TOTALE conta 2 titolari P.IVA', /2 titolari P\.IVA/.test(tot), tot);
  T('Y17 A4 orizzontale, una pagina in larghezza', ws.pageSetup.paperSize === 9 && ws.pageSetup.orientation === 'landscape' && ws.pageSetup.fitToWidth === 1);
  T('Y18 zero errori di pagina', A.E.length === 0, A.E.join(' | '));
  if (PNG){ await sel(pg, 'ROSSI'); await pg.screenshot({ path: path.join(PNG, 'anag10-1400.png'), fullPage: true }); }
  await A.ctx.close();
  const B = await apri(br, 'anag', 'r10b', { width: 390, height: 844 }); await sel(B.pg, 'BIANCHI');
  const w = await B.pg.evaluate(() => document.documentElement.scrollWidth);
  T('Y19 390px: niente scorrimento laterale col riquadro P.IVA', w <= 390, w);
  await B.ctx.close(); await br.close();
  console.log('\n=== fa-rev10: ' + P + ' superati, ' + F + ' falliti ==='); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
