/* Collaudo rev 13 di ANAGRAFICHE (dati INVENTATI): colori dei pulsanti come nelle altre app (scelta «B») e icone sui pulsanti tortora.
   Confronto con la rev 12 in /anag12/ (stessi pulsanti salvo le icone, funzioni invariate). Banco comune 8340.
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev13.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 300) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = { 'anagrafiche/A1': scheda({ codice: 'ROS1', cognome: 'ROSSI', nome: 'ANNA', sesso: 'F', dataNascita: '01/01/1990', luogoNascita: 'PROVOPOLI', indRes: 'VIA UNO 1', capRes: '20100', luogoRes: 'PROVOPOLI', dip: true }),
  'anagrafiche/A2': scheda({ codice: 'VER1', cognome: 'VERDI', nome: 'LUCA', sesso: 'M', col: true }) };
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }, { email: 'op@prova.it', password: PWD, uid: 'OP0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' }, 'users/OP0001': { role: 'worker', name: 'OP PROVA' } }, DOCS) } });
async function apri(br, cart, id, vp, mail){
  const ctx = await br.newContext({ viewport: vp || { width: 1400, height: 950 }, acceptDownloads: true });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.__dial = []; pg.on('dialog', d => { pg.__dial.push(d.message()); (pg.__no ? d.dismiss() : d.accept()).catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', mail || ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector(mail ? '#btnAltro' : '#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(600); return { ctx, pg, E };
}
const elenco = pg => pg.$$eval('button', bs => bs.filter(b => b.id !== 'btnFoTutti' && !b.closest('#fobox')).map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), c: b.getAttribute('data-col') || '', bg: getComputedStyle(b).backgroundColor, fg: getComputedStyle(b).color, cl: b.className, id: b.id })));
const senzaIcone = t => t.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B05\u21A9\u21BB\u21E9\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
(async () => {
  const br = await chromium.launch();
  const V = await apri(br, 'anag12', 'v12'); await V.pg.click('.voce'); await V.pg.waitForTimeout(400); const e12 = await elenco(V.pg);
  const salva12 = await V.pg.$eval('#btnSalva', b => { const r = b.getBoundingClientRect(); return [Math.round(r.right), Math.round(r.top)]; });
  T('R00 la rev 12 non ha data-col', e12.every(b => !b.c), e12.length + ' pulsanti');
  const A = await apri(br, 'anag', 'v13'); const pg = A.pg; await pg.click('.voce'); await pg.waitForTimeout(400); const e13 = await elenco(pg);
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  const DATAF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV_DATA = "(\w+)"/) || [])[1]; /* 23/12/2026: data letta dal file (attesa aggiornata con la rev 14, non aggirata) */
  T('R01 targhetta ' + REVF + ' · ' + DATAF, (await pg.innerText('.rev')).indexOf(REVF + ' · ' + DATAF) >= 0, await pg.innerText('.rev'));
  const n12 = e12.map(b => senzaIcone(b.t)), n13 = e13.map(b => senzaIcone(b.t));
  T('R02 stessi pulsanti della rev 12, salvo le icone', JSON.stringify(n12) === JSON.stringify(n13), n13.join(' | '));
  T('R03 ogni pulsante ha data-col', e13.every(b => b.c), e13.filter(b => !b.c).map(b => b.t).join(', '));
  const by = t => e13.find(b => b.t.indexOf(t) >= 0) || {};
  const verde = 'rgb(0, 139, 41)', tort = 'rgb(216, 205, 176)', mor = 'rgb(91, 42, 107)';
  T('R04 «Importa da Excel» e «📊 Excel» verdi RAL 6037 con scritta bianca', [by('Importa da Excel'), by('📊 Excel')].every(b => b.c === 'xls' && b.bg === verde && b.fg === 'rgb(255, 255, 255)'));
  const tortora = e13.filter(b => b.c === 'alt');
  T('R05 gli altri tortora con scritta morello (anche la testata, scelta «B»)', tortora.length >= 12 && tortora.every(b => b.bg === tort && b.fg === mor) && by('Nuova persona').c === 'alt' && by('Esci').c === 'alt' && by('Domicilio').c === 'alt', tortora.map(b => b.t).join(' | '));
  const keep = e13.filter(b => b.c === 'keep');
  const ok6 = keep.every(b => { const v = e12[e13.indexOf(b)]; return v && v.bg === b.bg && v.fg === b.fg; });
  T('R06 «keep» con gli stessi colori della rev 12 (💾 Salva, filtri, elenco delle persone)', ok6 && /btn-salva/.test(by('Salva').cl) && by('Salva').c === 'keep' && e13.filter(b => /filtro/.test(b.cl)).every(b => b.c === 'keep'), keep.map(b => b.t.slice(0, 20) + ' ' + b.bg).join(' | '));
  T('R07 icone nuove', ['🚪 Esci', '🏠 Domicilio = residenza', '🗄️ Archivia', '⬅️ Trasferisci da Dipendenti', '⬅️ Importa da Excel'].every(t => e13.some(b => b.t === t)), '');
  const src = fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8');
  T('R07b icone nel codice: 🔄 Rileggi, ✅ Usa quello di, 📌 Tieni questo, ↩️ Riattiva, 🔑 Entra come amministratore', ['>🔄 Rileggi<', '✅ Usa quello di', '📌 Tieni questo', '↩️ Riattiva', '🔑 Entra come amministratore'].every(t => src.indexOf(t) >= 0));
  const s13 = await pg.$eval('#btnSalva', b => { const r = b.getBoundingClientRect(); return [Math.round(r.right), Math.round(r.top)]; });
  T('R08 💾 Salva nello stesso posto (in alto a destra)', Math.abs(s13[0] - salva12[0]) <= 2 && Math.abs(s13[1] - salva12[1]) <= 2, salva12 + ' → ' + s13);
  /* funzioni */
  await pg.click('#btnDom'); await pg.waitForTimeout(400);
  const dom = await pg.evaluate(() => [...document.querySelectorAll('input')].map(i => i.value).filter(v => v === 'VIA UNO 1').length);
  T('R09 «🏠 Domicilio = residenza» copia ancora la residenza', dom >= 2, dom);
  pg.__no = true; const d0 = pg.__dial.length; await pg.click('#btnArch'); await pg.waitForTimeout(300);
  T('R10 «🗄️ Archivia» chiede ancora conferma e annullando niente cambia', pg.__dial.length === d0 + 1 && /Archiviare «ROSSI ANNA»/.test(pg.__dial[d0]) && /🗄️ Archivia/.test(await pg.innerText('#btnArch')), pg.__dial[d0]); pg.__no = false;
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 20000 }).catch(() => null), pg.click('#btnExcel')]);
  T('R11 «📊 Excel» scarica ancora', !!dl && /\.xlsx$/.test(dl.suggestedFilename()), dl && dl.suggestedFilename());
  await pg.click('#btnEsci'); await pg.waitForSelector('#lgMail', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(400);
  const lg = await elenco(pg); const entra = lg.find(b => b.id === 'lgOk') || {};
  T('R12 «🚪 Esci» esce; «Entra» resta com\'era (keep)', !!(await pg.$('#lgMail')) && entra.c === 'keep', entra.bg);
  T('R13 0 errori di pagina', A.E.length === 0 && V.E.length === 0, A.E.concat(V.E).join(' | '));
  await A.ctx.close(); await V.ctx.close();
  const O = await apri(br, 'anag', 'op', null, 'op@prova.it'); const al = await elenco(O.pg); const bA = al.find(b => b.id === 'btnAltro') || {};
  T('R14 account non amministratore: «🔑 Entra come amministratore» tortora', bA.t === '🔑 Entra come amministratore' && bA.c === 'alt' && bA.bg === tort, bA.t + ' ' + bA.bg); await O.ctx.close();
  const M = await apri(br, 'anag', 'tel', { width: 390, height: 844 }); await M.pg.click('.voce'); await M.pg.waitForTimeout(400);
  const sw = await M.pg.evaluate(() => document.documentElement.scrollWidth);
  T('R15 390px senza scorrimento laterale', sw <= 390, sw); await M.ctx.close();
  await br.close(); console.log('\nSUPERATI ' + P + ' · FALLITI ' + F); process.exit(F ? 1 : 0);
})();
