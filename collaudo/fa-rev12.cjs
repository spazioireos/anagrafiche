/* Collaudo rev 12 di ANAGRAFICHE (dati INVENTATI): il pulsante che conferma la finestra dei trasferimenti («✔ Trasferisci / Importa nell'archivio») sta
   in alto a destra della finestra, rosso vivo con scritta gialla; «Annulla» in fondo, morello con scritta gialla; anche «↶ Annulla le modifiche di questa
   scheda» morello. Confronto con la rev 11 congelata in /anag11/. Banco comune 8340.
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev12.cjs [porta] [cartella-png]                                                                */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/'; const PNG = process.argv[3] || '';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const ana = (c, n, x) => Object.assign({ cognome: c, nome: n }, x || {});
const DIP = { version: 4, anni: [2026], dipendenti: [
  { id: 'A1', nome: 'ROSSI ANNA', ana: ana('ROSSI', 'ANNA', { email: 'anna@esempio.it' }) },
  { id: 'd2', nome: 'NERI PIA', ana: ana('NERI', 'PIA', { cf: 'NREPIA90A41F205Z' }) }], dati: {} };
const DOCS = {
  'anagrafiche/A1': scheda({ codice: 'ROS1', cognome: 'ROSSI', nome: 'ANNA', dip: true, legami: { dip: 'A1' } }),
  'anagrafiche/A2': scheda({ codice: 'VER1', cognome: 'VERDI', nome: 'LUCA', col: true, legami: { col: 'VERDI LUCA' } }),
  'report-ore-mensile/ADMIN0001': DIP
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, vp){
  const ctx = await br.newContext({ viewport: vp || { width: 1400, height: 950 }, acceptDownloads: true, deviceScaleFactor: PNG ? 2 : 1 });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.__dial = []; pg.__risp = []; pg.on('dialog', d => { pg.__dial.push(d.message()); const r = pg.__risp.shift(); (r === false ? d.dismiss() : d.accept()).catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E };
}
const dump = pg => pg.evaluate(p => __fakefb.dump(p), FO);
const sel = async (pg, nome) => { await pg.locator('.voce', { hasText: nome }).click(); await pg.waitForTimeout(300); };
async function scrivi(pg, k, v){ const el = pg.locator('[data-campo="' + k + '"]'); await el.fill(''); await el.type(v); await el.press('Tab'); await pg.waitForTimeout(200); }
const stile = (pg, s) => pg.$eval(s, b => { const c = getComputedStyle(b); return { bg: c.backgroundColor, col: c.color, bordo: c.borderTopColor, bw: c.borderTopWidth, fw: c.fontWeight, fs: c.fontSize, h: Math.round(b.getBoundingClientRect().height), dis: b.disabled, txt: b.textContent.trim() }; });
const ROSSO = { bg: 'rgb(225, 6, 0)', col: 'rgb(255, 230, 0)', bordo: 'rgb(127, 0, 0)' }, MOR = { bg: 'rgb(91, 42, 107)', col: 'rgb(255, 230, 0)', bordo: 'rgb(59, 24, 70)' };
const posModale = pg => pg.evaluate(() => { const c = document.getElementById('modale-corpo').getBoundingClientRect(), ok = document.getElementById('pianoOk').getBoundingClientRect(), no = document.getElementById('pianoNo').getBoundingClientRect(),
  t = document.querySelector('#modale-corpo .mod-tit').getBoundingClientRect(), tab = document.querySelector('#modale-corpo .mod-scroll').getBoundingClientRect();
  return { okDestra: Math.round(c.right - ok.right), okSopraTabella: ok.bottom <= tab.top + 1, okInAlto: Math.round(ok.top - c.top), stessaRigaTit: ok.top < t.bottom && ok.bottom > t.top,
    noSottoTabella: no.top >= tab.bottom - 1, okDentro: ok.left >= c.left && ok.right <= c.right + 0.5, sw: document.documentElement.scrollWidth, w: innerWidth }; });
(async () => {
  const br = await chromium.launch();
  /* confronto con la rev 11 congelata */
  { const R = await apri(br, 'anag11', 'fa12v'); await R.pg.click('#btnDaDip'); await R.pg.waitForSelector('#pianoOk');
    const p11 = await R.pg.evaluate(() => { const ok = document.getElementById('pianoOk').getBoundingClientRect(), tab = document.querySelector('#modale-corpo .mod-scroll').getBoundingClientRect(); return { okSotto: ok.top >= tab.bottom - 1, bg: getComputedStyle(document.getElementById('pianoOk')).backgroundColor }; });
    T('V01 rev 11: il pulsante della finestra stava in fondo, verde', p11.okSotto && p11.bg === 'rgb(21, 128, 61)', JSON.stringify(p11));
    if (PNG) await R.pg.screenshot({ path: path.join(PNG, 'fa-rev12-prima-finestra.png') });
    await R.pg.click('#pianoNo'); await sel(R.pg, 'ROSSI'); await scrivi(R.pg, 'luogoNascita', 'PROVOPOLI'); await sel(R.pg, 'ROSSI');
    if (PNG) { await R.pg.locator('.sch-azioni').scrollIntoViewIfNeeded(); await R.pg.screenshot({ path: path.join(PNG, 'fa-rev12-prima-scheda.png') }); }
    await R.ctx.close(); }
  const { ctx, pg, E } = await apri(br, 'anag', 'fa12');
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  T('B01 targhetta ' + REVF + ' (rev 12 o successiva)', (m => m && +m[1] >= 12)(/rev (\d+) · /.exec(await pg.innerText('.testa .rev'))) && new RegExp(REVF + ' · ').test(await pg.innerText('.testa .rev')));
  /* 💾 principale: invariato (rev 11) */
  const pos = await pg.evaluate(() => { const b = document.getElementById('btnSalva').getBoundingClientRect(), t = document.querySelector('.t1').getBoundingClientRect(); return { destra: Math.round(innerWidth - b.right), riga: b.top < t.bottom && b.bottom > t.top }; });
  T('B02 💾 Salva principale ancora in alto a destra (riga del titolo)', pos.destra < 30 && pos.riga, JSON.stringify(pos));
  /* finestra dei trasferimenti */
  await pg.click('#btnDaDip'); await pg.waitForSelector('#pianoOk');
  let pm = await posModale(pg);
  T('B03 «✔ Trasferisci nell\'archivio» in alto a destra della finestra, sulla riga del titolo, sopra la tabella', pm.okDestra < 30 && pm.okSopraTabella && pm.stessaRigaTit && pm.okInAlto < 40, JSON.stringify(pm));
  T('B04 «Annulla» in fondo alla finestra, sotto la tabella', pm.noSottoTabella, JSON.stringify(pm));
  let s = await stile(pg, '#pianoOk');
  T('B05 pulsante della finestra rosso vivo, scritta gialla, bordo 2px, 900, 15px, alto 40px', s.bg === ROSSO.bg && s.col === ROSSO.col && s.bordo === ROSSO.bordo && s.bw === '2px' && s.fw === '900' && s.fs === '15px' && s.h >= 40 && !s.dis && s.txt === '✔ Trasferisci nell\'archivio', JSON.stringify(s));
  s = await stile(pg, '#pianoNo');
  T('B06 «Annulla» morello con scritta gialla, bordo 2px, testo invariato', s.bg === MOR.bg && s.col === MOR.col && s.bordo === MOR.bordo && s.bw === '2px' && +s.fw >= 800 && s.h >= 36 && s.txt === 'Annulla', JSON.stringify(s));
  const tit = await pg.innerText('#modale-corpo .mod-tit'), testo = await pg.innerText('#modale-corpo');
  T('B07 testi della finestra invariati', /Ho trovato 2 persone: 1 diventano schede nuove, 1 si uniscono/.test(testo) && tit.length > 3, testo.slice(0, 160));
  if (PNG) await pg.screenshot({ path: path.join(PNG, 'fa-rev12-dopo-finestra.png') });
  /* Annulla non salva niente */
  await pg.click('#pianoNo'); await pg.waitForTimeout(250);
  let d = await dump(pg); const chiuso = await pg.evaluate(() => !document.getElementById('modale').classList.contains('on'));
  T('B08 «Annulla» chiude la finestra e non cambia niente', chiuso && Object.keys(d).filter(k => /^anagrafiche\//.test(k)).length === 2 && (await pg.locator('.voce').count()) === 2 && (await pg.$eval('#btnSalva', b => b.disabled)), Object.keys(d).join(','));
  /* il pulsante in alto trasferisce ancora, e il 💾 salva */
  await pg.click('#btnDaDip'); await pg.waitForSelector('#pianoOk'); await pg.click('#pianoOk'); await pg.waitForTimeout(300);
  T('B09 «✔ Trasferisci» trasferisce (3 schede a video, 💾 acceso)', (await pg.locator('.voce').count()) === 3 && !(await pg.$eval('#btnSalva', b => b.disabled)));
  await pg.click('#btnSalva'); await pg.waitForTimeout(1000); d = await dump(pg);
  const neri = Object.keys(d).filter(k => /^anagrafiche\//.test(k)).map(k => d[k]).find(a => a.cognome === 'NERI');
  T('B10 col 💾 il trasferimento arriva nel database', !!neri && neri.cf === 'NREPIA90A41F205Z' && d['anagrafiche/A1'].email === 'anna@esempio.it', JSON.stringify(neri || {}).slice(0, 140));
  /* «↶ Annulla le modifiche di questa scheda»: in fondo alla scheda, morello; non salva */
  await sel(pg, 'VERDI'); await scrivi(pg, 'luogoNascita', 'PROVOPOLI'); await sel(pg, 'VERDI');   /* il pulsante compare al ridisegno della scheda */
  s = await stile(pg, '#btnAnnulla');
  const posA = await pg.evaluate(() => { const b = document.getElementById('btnAnnulla').getBoundingClientRect(), c = document.getElementById('contratti').getBoundingClientRect(); return { sottoContratti: b.top >= c.bottom - 1 }; });
  T('B11 «↶ Annulla le modifiche di questa scheda» morello con scritta gialla, in fondo alla scheda', s.bg === MOR.bg && s.col === MOR.col && s.bordo === MOR.bordo && posA.sottoContratti && s.txt === '↶ Annulla le modifiche di questa scheda', JSON.stringify(s) + ' ' + JSON.stringify(posA));
  if (PNG) { await pg.locator('.sch-azioni').scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(PNG, 'fa-rev12-dopo-scheda.png') }); }
  pg.__risp.push(true); await pg.click('#btnAnnulla'); await pg.waitForTimeout(300);
  d = await dump(pg);
  T('B12 annullando la scheda torna com\'era e niente si scrive nel database', (await pg.inputValue('[data-campo="luogoNascita"]')) === '' && d['anagrafiche/A2'].luogoNascita === '' && (await pg.$eval('#btnSalva', b => b.disabled)));
  /* il 💾 salva ancora */
  await scrivi(pg, 'luogoNascita', 'PROVOPOLI'); await pg.click('#btnSalva'); await pg.waitForTimeout(1000); d = await dump(pg);
  T('B13 il 💾 principale salva ancora', d['anagrafiche/A2'].luogoNascita === 'PROVOPOLI', d['anagrafiche/A2'].luogoNascita);
  /* stile da spento (grigiolino) delle due classi nuove */
  const sp = await pg.evaluate(() => { const r = {}; ['btn btn-salva-main', 'btn btn-annulla-main'].forEach(cl => { const b = document.createElement('button'); b.className = cl; b.disabled = true; b.textContent = 'x'; document.body.appendChild(b); const c = getComputedStyle(b); r[cl] = [c.backgroundColor, c.color, c.borderTopColor].join(' / '); b.remove(); }); return r; });
  T('B14 da non utilizzabili le due classi nuove sono grigioline', Object.values(sp).every(v => v === 'rgb(229, 231, 235) / rgb(156, 163, 175) / rgb(203, 213, 225)'), JSON.stringify(sp));
  /* 390px */
  await pg.setViewportSize({ width: 390, height: 850 }); await pg.waitForTimeout(400);
  await pg.click('#btnDaDip'); await pg.waitForSelector('#pianoOk'); await pg.waitForTimeout(200);
  pm = await posModale(pg);
  T('B15 a 390px: pulsante in alto a destra e dentro la finestra, Annulla in fondo, niente scorrimento laterale', pm.okDentro && pm.okDestra < 30 && pm.okSopraTabella && pm.noSottoTabella && pm.sw <= pm.w, JSON.stringify(pm));
  if (PNG) await pg.screenshot({ path: path.join(PNG, 'fa-rev12-dopo-finestra-390.png') });
  await pg.click('#pianoNo');
  const sw = await pg.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  T('B16 a 390px la pagina non scorre di lato', sw[0] <= sw[1], sw.join('/'));
  T('B17 nessun errore di pagina', !E.length, E.join(' | '));
  await br.close(); console.log('\n=== fa-rev12: ' + P + ' superati, ' + F + ' falliti ==='); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
