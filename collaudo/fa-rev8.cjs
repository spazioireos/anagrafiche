/* Collaudo rev 8 di ANAGRAFICHE (dati INVENTATI): M11 dell'audit del 13/12/2026 — nel riquadro «Contratti» un avviso quando lo stato della scheda
   contraddice le date del contratto (scheda attiva con contratto finito, scheda archiviata con contratto in corso). Solo avvisi: niente cambia da solo.
   Confronto con la rev 7 in /anag7/. Banco comune 8340. Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev8.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda({ cognome: 'ROSSI', nome: 'ANNA', dip: true, legami: { dip: 'dA1' } }),
  'anagrafiche/A2': scheda({ cognome: 'BIANCHI', nome: 'EVA', dip: true, legami: { dip: 'dA2' } }),
  'anagrafiche/A3': scheda({ cognome: 'NERI', nome: 'PIA', dip: true, archiviata: true, legami: { dip: 'dA3' } }),
  'anagrafiche/A4': scheda({ cognome: 'VERDI', nome: 'LUCA', col: true, legami: { col: 'VERDI LUCA' } }),
  'anagrafiche/A5': scheda({ cognome: 'GIALLI', nome: 'TEO', col: true, legami: { col: 'GIALLI TEO' } }),
  'anagrafiche/A6': scheda({ cognome: 'BLU', nome: 'ADA', col: true, archiviata: true, legami: { col: 'BLU ADA' } }),
  'report-ore-mensile/ADMIN0001': { dipendenti: [
    { id: 'dA1', nome: 'ROSSI ANNA', tipoContratto: 'determinato', dataAssunzione: '01/09/2025', scadenza: '31/08/2026', proroghe: [], ana: {} },
    { id: 'dA2', nome: 'BIANCHI EVA', tipoContratto: 'determinato', dataAssunzione: '01/09/2025', scadenza: '31/08/2026', proroghe: ['31/08/2027'], ana: {} },
    { id: 'dA3', nome: 'NERI PIA', tipoContratto: 'indeterminato', dataAssunzione: '01/01/2020', ana: {} }] }
};
const OPOC = [
  { name: 'VERDI LUCA', anag: { atti: [{ tipoAtto: 'INCARICO INIZIALE', dataAvvio: '01/01/2026', dataConclusione: '30/06/2026' }] } },
  { name: 'GIALLI TEO', anag: { atti: [{ tipoAtto: 'INCARICO INIZIALE', dataAvvio: '01/01/2026', dataConclusione: '30/06/2026', prorogaFlag: true, dataProrogaTacita: '31/12/2026' }] } },
  { name: 'BLU ADA', anag: { atti: [{ tipoAtto: 'INCARICO INIZIALE', dataAvvio: '01/09/2026', dataConclusione: '30/06/2027' }] } }];
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id){
  const ctx = await br.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  await ctx.addInitScript(v => { try { if (!sessionStorage.getItem('__o')){ localStorage.setItem('spazioireos_opoc', v); sessionStorage.setItem('__o', '1'); } } catch (e){} }, JSON.stringify(OPOC));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160))); pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E };
}
async function avv(pg, nome, arch){
  if (arch) { await pg.click('.filtro[data-filtro="arch"]'); await pg.waitForTimeout(200); }
  await pg.locator('.voce', { hasText: nome }).first().click(); await pg.waitForTimeout(600);
  const t = await pg.locator('#contratti .ctr-avv').allInnerTexts();
  if (arch) { await pg.click('.filtro[data-filtro="tutti"]'); await pg.waitForTimeout(200); }
  return t.join(' | ');
}
(async () => {
  const br = await chromium.launch();
  { const V = await apri(br, 'anag7', 'r8-v7'); const t = await avv(V.pg, 'ROSSI');
    T('Y00 rev 7 (prima): nessun avviso sullo stato della scheda', t === '' && /31\/08\/2026/.test(await V.pg.innerText('#contratti'))); await V.ctx.close(); }
  const A = await apri(br, 'anag', 'r8'); const pg = A.pg;
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  T('Y01 targhetta ' + REVF + ' (letta dal file, rev 8 o successiva)', +String(REVF).replace('rev ', '') >= 8 && new RegExp(REVF + ' · ').test(await pg.innerText('.rev')));
  let t = await avv(pg, 'ROSSI');
  T('Y02 dipendente con contratto scaduto il 31/08/2026 e scheda attiva → avviso', /rapporto in Dipendenti risulta finito il 31\/08\/2026/.test(t), t);
  t = await avv(pg, 'BIANCHI');
  T('Y03 stesso contratto ma prorogato al 31/08/2027 → nessun avviso', t === '', t);
  t = await avv(pg, 'NERI', true);
  T('Y04 scheda archiviata con contratto a tempo indeterminato in corso → avviso', /archiviata, ma il contratto in Dipendenti risulta ancora in corso/.test(t), t);
  t = await avv(pg, 'VERDI');
  T('Y05 collaboratore con atti conclusi il 30/06/2026 e scheda attiva → avviso', /Gli atti in Collaboratori risultano tutti conclusi \(l'ultimo il 30\/06\/2026\)/.test(t), t);
  t = await avv(pg, 'GIALLI');
  T('Y06 atto concluso il 30/06 ma con proroga tacita fino al 31/12/2026 → nessun avviso', t === '', t);
  t = await avv(pg, 'BLU', true);
  T('Y07 scheda archiviata con un atto in corso → avviso', /archiviata, ma in Collaboratori c'è un atto ancora in corso/.test(t), t);
  const d = await pg.evaluate(p => { const x = __fakefb.dump(p); return [x['anagrafiche/A1'].dip, x['anagrafiche/A1'].archiviata, x['anagrafiche/A3'].archiviata]; }, FO);
  T('Y08 niente cambia da solo: spunte e archiviazione come prima, 💾 spento', JSON.stringify(d) === '[true,false,true]' && await pg.locator('#btnSalva').isDisabled(), JSON.stringify(d));
  const fsz = await pg.evaluate(() => Array.from(document.querySelectorAll('.ctr-avv')).map(e => parseFloat(getComputedStyle(e).fontSize)));
  T('Y09 avvisi leggibili (almeno 12,5px)', fsz.every(x => x >= 12.5), fsz.join(','));
  T('Y10 nessun errore di pagina', A.E.length === 0, A.E.join(' | '));
  if (process.env.FA_PNG) { await avv(pg, 'ROSSI'); await pg.locator('#contratti').scrollIntoViewIfNeeded(); await pg.screenshot({ path: process.env.FA_PNG + '/fa-rev8-1400.png' }); }
  await A.ctx.close();
  console.log(`\nfa-rev8: ${P} superati, ${F} falliti`); await br.close(); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
