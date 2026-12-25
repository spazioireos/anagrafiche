/* Collaudo rev 14 di ANAGRAFICHE (dati INVENTATI): adozione della libreria comune v1 (raccolta degli errori nel browser).
   Confronto con la rev 13 in /anag13/: stessa pagina, stessi pulsanti, stesse funzioni. Banco comune 8340.
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev14.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 300) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = { 'anagrafiche/A1': scheda({ codice: 'ROS1', cognome: 'ROSSI', nome: 'ANNA', sesso: 'F', dataNascita: '01/01/1990', luogoNascita: 'PROVOPOLI', indRes: 'VIA UNO 1', capRes: '20100', luogoRes: 'PROVOPOLI', dip: true }),
  'anagrafiche/A2': scheda({ codice: 'VER1', cognome: 'VERDI', nome: 'LUCA', sesso: 'M', col: true }) };
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, opz){
  opz = opz || {};
  const ctx = await br.newContext({ viewport: opz.vp || { width: 1400, height: 950 }, acceptDownloads: true });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  if (opz.senzaLib) await ctx.route('**/gestionale-v*.js', r => r.abort());
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.__dial = []; pg.on('dialog', d => { pg.__dial.push(d.message()); d.accept().catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(600); await pg.click('.voce'); await pg.waitForTimeout(400); return { ctx, pg, E };
}
const testo = pg => pg.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('#btnFoTutti, #fobox').forEach(e => e.remove()); document.body.appendChild(c); c.style.position = 'absolute'; const t = c.innerText; c.remove(); return t; }).then(t => t.replace(/rev 1\d · \d\d[a-z]{3}\d\d/g, 'REV').replace(/\s+/g, ' ').replace(/ ?Titolari P\.IVA letto alle \d\d\.\d\d/, '').replace(/ ?💼 Da Titolari P\.IVA (Leggo Titolari P\.IVA…|Nessun incarico in Titolari P\.IVA\.|Segnata «Titolare P\.IVA», ma in Titolari P\.IVA non c'è ancora nessun incarico \(si crea lì\)\.)/, ''));   /* dalla rev 16 il pulsante e il riquadro di Fogli ore si tolgono prima del confronto */   /* dalla rev 15 la sezione degli incarichi P.IVA si toglie prima del confronto */
const pulsanti = pg => pg.$$eval('button', bs => bs.filter(b => b.id !== 'btnFoTutti' && !b.closest('#fobox')).map(b => [b.innerText.trim(), b.getAttribute('data-col') || '', getComputedStyle(b).backgroundColor, b.id].join('|')));
const registro = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('spazioireos_errori') || '[]'));
async function salvaCognome(pg, v){
  const inp = await pg.$('input[data-campo="cognome"]');
  await inp.fill(v); await inp.dispatchEvent('input'); await inp.dispatchEvent('change'); await pg.waitForTimeout(200);
  await pg.click('#btnSalva'); await pg.waitForTimeout(1500);
}
(async () => {
  const br = await chromium.launch();
  const SRC = fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8'); const REVF = (SRC.match(/var REV = "(rev \d+)"/) || [])[1], DATAF = (SRC.match(/var REV_DATA = "(\w+)"/) || [])[1];   /* versione e data lette dal file (attese aggiornate, non aggirate) */
  const V = await apri(br, 'anag13', 'v13'); const A = await apri(br, 'anag', 'v14'); const pg = A.pg;
  T('R01 targhetta ' + REVF + ' · ' + DATAF, (await pg.innerText('.rev')).indexOf(REVF + ' · ' + DATAF) >= 0, await pg.innerText('.rev'));
  T('R02 la rev 13 non ha la libreria, la rev 14 e successive sì (v1 o più nuova)', await V.pg.evaluate(() => typeof window.GSI) === 'undefined' && /^v[1-9]/.test(await pg.evaluate(() => window.GSI && GSI.versione)));
  const t13 = await testo(V.pg), t14 = await testo(pg);
  T('R03 stessa pagina della rev 13 (testo uguale, salvo la targhetta)', t13 === t14, t13.length + ' / ' + t14.length);
  const p13 = await pulsanti(V.pg), p14 = await pulsanti(pg);
  T('R04 stessi pulsanti, stessi colori e stessi id della rev 13', JSON.stringify(p13) === JSON.stringify(p14), p14.length + ' pulsanti');
  T('R05 in uso normale il registro degli errori resta vuoto', (await registro(pg)).length === 0);
  await salvaCognome(pg, 'ROSSINI');
  T('R06 il 💾 salva come prima (nessun avviso di errore, registro vuoto)', !pg.__dial.some(d => /NIENTE SALVATO/.test(d)) && (await registro(pg)).length === 0 && /ROSSINI/.test(await pg.innerText('body')), pg.__dial.join(' | '));
  await pg.evaluate(() => { setTimeout(() => { throw new Error('errore di prova provocato'); }, 0); }); await pg.waitForTimeout(400);
  let r = await registro(pg);
  T('R07 un errore di pagina finisce nel registro con app e revisione', r.length === 1 && r[0].app === 'Anagrafiche' && r[0].rev === REVF && r[0].tipo === 'pagina' && /prova/.test(r[0].msg), JSON.stringify(r[0]));
  await pg.evaluate(() => { window.__fakefb.failWrites = true; });
  await salvaCognome(pg, 'ROSSETTI');
  r = await registro(pg);
  T('R08 salvataggio non riuscito: avviso di sempre e riga «database» nel registro', pg.__dial.some(d => /NIENTE SALVATO/.test(d)) && r.some(x => x.tipo === 'database' && /unavailable/.test(x.msg)), r.map(x => x.tipo + ':' + x.msg).join(' | '));
  T('R09 nel registro non ci sono nomi o mail delle persone', !/ROSS|VERDI|@/.test(JSON.stringify(r)), JSON.stringify(r).slice(0, 200));
  await pg.evaluate(() => { window.__fakefb.failWrites = false; });
  T('R10 nessun errore di pagina oltre a quello provocato', A.E.filter(e => !/prova provocato/.test(e)).length === 0 && V.E.length === 0, A.E.concat(V.E).join(' | '));
  await A.ctx.close(); await V.ctx.close();
  const S = await apri(br, 'anag', 'senza', { senzaLib: true });
  T('R11 se la libreria non si carica, l\'app si apre lo stesso', !!(await S.pg.$('#btnSalva')) && await S.pg.evaluate(() => typeof window.GSI) === 'undefined');
  await salvaCognome(S.pg, 'ROSSINI');
  T('R12 … e salva come prima, senza errori di pagina', !S.pg.__dial.some(d => /NIENTE SALVATO/.test(d)) && S.E.length === 0 && /ROSSINI/.test(await S.pg.innerText('body')), S.E.join(' | ') + S.pg.__dial.join(' | '));
  await S.ctx.close();
  const M = await apri(br, 'anag', 'tel', { vp: { width: 390, height: 844 } });
  const sw = await M.pg.evaluate(() => document.documentElement.scrollWidth);
  T('R13 390px senza scorrimento laterale', sw <= 390, sw); await M.ctx.close();
  await br.close(); console.log('\nSUPERATI ' + P + ' · FALLITI ' + F); process.exit(F ? 1 : 0);
})();
