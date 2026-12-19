/* Collaudo rev 5 di ANAGRAFICHE (dati INVENTATI): pulsante «⇩ Domicilio = residenza» nel gruppo Domicilio
   (Christian, 05/12/2026: «In anagrafiche serve pulsante per riempire il domicilio uguale alla residenza»). Confronto con la rev 4 in /anag4/.
   Banco comune 8340 (prepara-comune.sh + bash build.sh). Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev5.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (id, cod, x) => { const o = { codice: cod, dip: true, col: false, archiviata: false, ver: 1, legami: { dip: 'd' + id }, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda('A1', 'ROS1', { cognome: 'ROSSI', nome: 'ANNA', indRes: 'VIA UNO 1', capRes: '20100', luogoRes: 'PROVOPOLI' }),
  'anagrafiche/A2': scheda('A2', 'VER1', { cognome: 'VERDI', nome: 'LUCA', indRes: 'VIA DUE 2', capRes: '20200', luogoRes: 'CITTADELLA', indDom: 'VIA VECCHIA 9', capDom: '20900', luogoDom: 'BORGO' }),
  'anagrafiche/A3': scheda('A3', 'NER1', { cognome: 'NERI', nome: 'PIA' }),
  'anagrafiche/A4': scheda('A4', 'BLU1', { cognome: 'BLU', nome: 'EVA', indRes: 'VIA TRE 3', capRes: '20300', luogoRes: 'PROVOPOLI', indDom: 'VIA TRE 3', capDom: '20300', luogoDom: 'PROVOPOLI' })
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, vp){
  const ctx = await br.newContext({ viewport: vp || { width: 1400, height: 950 } });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.__risp = true; pg.__dial = []; pg.on('dialog', d => { pg.__dial.push(d.message()); (pg.__risp ? d.accept() : d.dismiss()).catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E };
}
const db = pg => pg.evaluate(p => { const d = __fakefb.dump(p); const o = {}; Object.keys(d).filter(k => /^anagrafiche\//.test(k)).forEach(k => o[k.slice(12)] = d[k]); return o; }, FO);
async function scegli(pg, nome){ await pg.locator('.voce', { hasText: nome }).first().click(); await pg.waitForTimeout(200); }
const val = (pg, c) => pg.locator('[data-campo="' + c + '"]').inputValue();
const dom = async pg => [await val(pg, 'indDom'), await val(pg, 'capDom'), await val(pg, 'luogoDom')].join(' | ');
const toast = pg => pg.evaluate(() => Array.from(document.querySelectorAll('.toast, #toast, [class*=toast]')).map(e => e.innerText).join(' ')).catch(() => '');
async function salva(pg){ await pg.click('#btnSalva'); await pg.waitForTimeout(800); }
(async () => {
  const br = await chromium.launch();
  { const V = await apri(br, 'anag4', 'r5-v4'); await scegli(V.pg, 'ROSSI');
    T('D00 rev 4 (confronto): nessun pulsante per il domicilio', (await V.pg.locator('#btnDom').count()) === 0); await V.ctx.close(); }
  const A = await apri(br, 'anag', 'r5'); const pg = A.pg;
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  T('D01 targhetta ' + REVF + ' (letta dal file, rev 5 o successiva)', +String(REVF).replace('rev ', '') >= 5 && new RegExp(REVF + ' · ').test(await pg.innerText('.rev')));
  await scegli(pg, 'ROSSI');
  const b = pg.locator('#btnDom');
  T('D02 pulsante «⇩ Domicilio = residenza» nel titolo del gruppo Domicilio', (await b.count()) === 1 && /(⇩|🏠) Domicilio = residenza/.test(  /* rev 13: icona 🏠 */ await b.innerText()) && (await b.evaluate(e => e.closest('.grp-tit').innerText)).startsWith('Domicilio'));
  const bb = await b.boundingBox(); const fs1 = await b.evaluate(e => parseFloat(getComputedStyle(e).fontSize));
  T('D03 pulsante alto almeno 30px, scritta 13px (come gli altri pulsanti piccoli)', bb.height >= 30 && fs1 >= 12.5, bb.height + 'px · ' + fs1 + 'px');
  /* tre giri: copia, 💾, archivio */
  await b.click(); await pg.waitForTimeout(200);
  T('D04 domicilio vuoto: copiato senza domande', (await dom(pg)) === 'VIA UNO 1 | 20100 | PROVOPOLI' && pg.__dial.length === 0, await dom(pg));
  let d = await db(pg);
  T('D05 prima del 💾 l\'archivio non cambia, 💾 acceso', d.A1.indDom === '' && !(await pg.locator('#btnSalva').isDisabled()));
  await salva(pg); d = await db(pg);
  T('D06 col 💾 il domicilio arriva nell\'archivio', d.A1.indDom === 'VIA UNO 1' && d.A1.capDom === '20100' && d.A1.luogoDom === 'PROVOPOLI' && d.A1.indRes === 'VIA UNO 1');
  await scegli(pg, 'VERDI'); pg.__dial = []; pg.__risp = false; await pg.click('#btnDom'); await pg.waitForTimeout(200);
  T('D07 domicilio diverso già scritto: chiede (attuale e nuovo) e annullando resta', /DOMICILIO ATTUALE[\s\S]*VIA VECCHIA 9[\s\S]*LO SOSTITUISCO CON LA RESIDENZA[\s\S]*VIA DUE 2/.test(pg.__dial[0] || '') && (await dom(pg)) === 'VIA VECCHIA 9 | 20900 | BORGO', await dom(pg));
  pg.__risp = true; await pg.click('#btnDom'); await pg.waitForTimeout(200); await salva(pg); d = await db(pg);
  T('D08 confermando si sostituisce e col 💾 arriva nell\'archivio', (await dom(pg)) === 'VIA DUE 2 | 20200 | CITTADELLA' && d.A2.indDom === 'VIA DUE 2' && d.A2.luogoDom === 'CITTADELLA');
  await scegli(pg, 'NERI'); pg.__dial = []; await pg.click('#btnDom'); await pg.waitForTimeout(200);
  T('D09 residenza vuota: «La residenza è vuota …» e niente cambia', /residenza è vuota/.test(pg.__dial[0] || '') && (await dom(pg)) === ' |  | ');
  await scegli(pg, 'BLU'); pg.__dial = []; await pg.click('#btnDom'); await pg.waitForTimeout(200);
  T('D10 domicilio già uguale: avviso, nessuna domanda, 💾 resta spento', pg.__dial.length === 0 && /già uguale alla residenza/.test(await toast(pg)) && (await pg.locator('#btnSalva').isDisabled()), await toast(pg));
  /* il resto della scheda */
  await scegli(pg, 'ROSSI'); await pg.locator('[data-campo="email"]').fill('anna@esempio.it'); await pg.locator('[data-campo="email"]').dispatchEvent('change'); await salva(pg); d = await db(pg);
  T('D11 gli altri campi si scrivono e si salvano come prima', d.A1.email === 'anna@esempio.it' && d.A1.indDom === 'VIA UNO 1');
  T('D12 nessun errore di pagina', A.E.length === 0, A.E.join(' | '));
  await A.ctx.close();
  { const M = await apri(br, 'anag', 'r5-390', { width: 390, height: 844 }); await scegli(M.pg, 'ROSSI');
    const sw = await M.pg.evaluate(() => document.documentElement.scrollWidth); const bx = await M.pg.locator('#btnDom').boundingBox();
    T('D13 a 390px il pulsante sta nello schermo e la pagina non scorre di lato', sw <= 390 && bx && bx.x + bx.width <= 390, sw + ' · ' + JSON.stringify(bx));
    if (process.env.FA_PNG) { await M.pg.locator('#btnDom').scrollIntoViewIfNeeded(); await M.pg.screenshot({ path: process.env.FA_PNG + '/fa-rev5-390.png' }); }
    await M.ctx.close(); }
  if (process.env.FA_PNG) { const G = await apri(br, 'anag', 'r5-png'); await scegli(G.pg, 'VERDI'); await G.pg.locator('#btnDom').scrollIntoViewIfNeeded(); await G.pg.screenshot({ path: process.env.FA_PNG + '/fa-rev5-1400.png' }); await G.ctx.close(); }
  console.log(`\nfa-rev5: ${P} superati, ${F} falliti`);
  await br.close(); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
