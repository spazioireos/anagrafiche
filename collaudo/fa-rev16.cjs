/* Collaudo rev 16 di ANAGRAFICHE (dati INVENTATI): collegamento della persona al suo account di Fogli ore (legami.fo = uid).
   Confronto con la rev 15 in /anag15/. Banco comune 8340.
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev16.cjs [porta] [cartella-png] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const PNG = process.argv[3] || ''; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 300) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, piva: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda({ codice: 'ALF1', cognome: 'ALFA', nome: 'ANNA', col: true, legami: { col: 'ALFA ANNA' } }),
  'anagrafiche/A2': scheda({ codice: 'BET1', cognome: 'BETA', nome: 'BRUNO', dip: true, legami: { dip: 'D2' } }),
  'anagrafiche/A3': scheda({ codice: 'GAM1', cognome: 'GAMMA', nome: 'GIULIA', col: true, legami: { col: 'GAMMA GIULIA' } }),
  'anagrafiche/A4': scheda({ codice: 'DEL1', cognome: 'DELTA', nome: 'DARIO', col: true, legami: { col: 'DELTA DARIO' } }),
  'anagrafiche/A5': scheda({ codice: 'EPS1', cognome: 'EPSILON', nome: 'ELENA', col: true, legami: { col: 'EPSILON ELENA', fo: 'U5' } }),
  'anagrafiche/A6': scheda({ codice: 'ZET1', cognome: 'ZETA', nome: 'ZENO', col: true, legami: { col: 'ZETA ZENO', fo: 'UX' } }),
  'anagrafiche/A7': scheda({ codice: 'ETA1', cognome: 'ETA', nome: 'EVA', piva: true, partitaIva: '01234567890' }),
  'users/U1': { role: 'worker', cognome: 'ALFA', nome: 'ANNA', name: 'ALFA ANNA', email: 'alfa@prova.it' },
  'users/U9': { role: 'worker', cognome: 'BETTA', nome: 'BRUNO', name: 'BETTA BRUNO', email: 'beta@prova.it' },
  'users/U3a': { role: 'worker', name: 'GAMMA GIULIA', email: 'gamma1@prova.it' },
  'users/U3b': { role: 'editor', name: 'GAMMA GIULIA', email: 'gamma2@prova.it' },
  'users/U5': { role: 'worker', cognome: 'EPSILON', nome: 'ELENA', email: 'eps@prova.it' },
  'users/UV': { role: 'viewer', name: 'VEDE TUTTO', email: 'vede@prova.it' },
  'report-ore-mensile/ADMIN0001': { dipendenti: [{ id: 'D2', nome: 'BETA BRUNO', foUid: 'U9' }], dati: {} }
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, opz){
  opz = opz || {};
  const ctx = await br.newContext({ viewport: opz.vp || { width: 1400, height: 950 }, deviceScaleFactor: opz.dsf || 1 });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = [], D = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.on('dialog', d => { D.push(d.message()); (pg._no ? d.dismiss() : d.accept()).catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(700); return { ctx, pg, E, D };
}
async function sceglie(pg, cognome){
  const vs = await pg.$$('.voce'); for (const v of vs){ const t = (await v.innerText()).trim(); if (t.indexOf(cognome + ' ') === 0){ await v.click(); break; } }
  await pg.waitForTimeout(600);
}
const foTesto = pg => pg.evaluate(() => { const b = document.getElementById('fobox'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; });
const schTesto = pg => pg.evaluate(() => { const s = document.getElementById('scheda').cloneNode(true); const f = s.querySelector('#fobox'); if (f) f.remove(); return s.innerText.replace(/rev 1[56] · \d\d[a-z]{3}\d\d/g, '').replace(/[A-Za-z]+ letto alle \d\d\.\d\d/g, '').replace(/\s+/g, ' '); });
const dump = pg => pg.evaluate(p => __fakefb.dump(p), FO);
(async () => {
  const br = await chromium.launch();
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  const V = await apri(br, 'anag15', 'v15'); const A = await apri(br, 'anag', 'v16'); const pg = A.pg;
  T('F01 targhetta ' + REVF, (await pg.innerText('.rev')).indexOf(REVF) >= 0, await pg.innerText('.rev'));
  const b15 = await V.pg.$('#btnFoTutti'), b16 = await pg.$('#btnFoTutti');
  T('F02 pulsante «🔗 Collega gli account di Fogli ore»: c\'è nella rev 16, non nella 15', !b15 && !!b16 && /Collega gli account di Fogli ore/.test(await b16.innerText()));
  for (const cg of ['ETA', 'ALFA', 'EPSILON']){
    await sceglie(V.pg, cg); await sceglie(pg, cg);
    const s15 = await schTesto(V.pg), s16 = await schTesto(pg);
    T('F03 ' + cg + ': scheda uguale alla rev 15 salvo il riquadro nuovo', s15 === s16, s15.length + ' / ' + s16.length);
  }
  await sceglie(pg, 'ETA'); T('F04 ETA (solo Titolare P.IVA): niente riquadro', !(await pg.$('#fobox')));
  await sceglie(pg, 'ALFA'); let t = await foTesto(pg);
  T('F05 ALFA: proposta per nome, tendina vuota', /Proposta: ALFA ANNA · alfa@prova\.it \(stesso nome\)/.test(t) && await pg.$eval('#selFo', s => s.value) === '', t);
  const opz = await pg.$$eval('#selFo option', os => os.map(o => o.textContent));
  T('F06 tendina: «nessun account» + i 5 operatori (niente viewer), in ordine; l\'editor e l\'account già usato segnati', opz.length === 6 && opz[0] === '— nessun account —' && !opz.some(o => /VEDE/.test(o)) && opz.some(o => /gamma2@prova\.it \(editor\)/.test(o)) && opz.some(o => /EPSILON ELENA · eps@prova\.it — già collegato a un'altra persona/.test(o)), opz.join(' | '));
  const st = await pg.$eval('#selFo', s => { const c = getComputedStyle(s); return c.backgroundColor + ' ' + c.borderTopColor + ' ' + c.minHeight; });
  T('F07 tendina giallina col bordo ambra, alta 38px', /255, 251, 235|254, 249, 195|255, 253/.test(st) && /245, 158, 11/.test(st) && /38px/.test(st), st);
  const d0 = await dump(pg);
  await pg.click('#btnFoProp'); await pg.waitForTimeout(300); t = await foTesto(pg);
  T('F08 «✅ Collega»: tendina su ALFA, «Collegata», 💾 acceso, archivio non ancora toccato', await pg.$eval('#selFo', s => s.value) === 'U1' && /✅ Collegata/.test(t) && !(await pg.$eval('#btnSalva', b => b.disabled)) && !((await dump(pg))['anagrafiche/A1'].legami || {}).fo, t);
  await pg.click('#btnSalva'); await pg.waitForTimeout(1200); let d1 = await dump(pg);
  const a1 = d1['anagrafiche/A1'], a10 = d0['anagrafiche/A1'];
  T('F09 col 💾 legami.fo = U1 nell\'archivio, legami.col e i dati invariati', a1.legami.fo === 'U1' && a1.legami.col === 'ALFA ANNA' && C13.every(c => a1[c] === a10[c]), JSON.stringify(a1.legami));
  T('F10 nessuna scrittura negli account di Fogli ore', JSON.stringify(Object.keys(d1).filter(k => /^users\//.test(k)).map(k => d1[k])) === JSON.stringify(Object.keys(d0).filter(k => /^users\//.test(k)).map(k => d0[k])) && !(await pg.evaluate(() => (__fakefb.log || []).some(o => /^(set|update|delete)$/.test(o.op) && /^users/.test(o.path || '')))));
  await sceglie(pg, 'BETA'); t = await foTesto(pg);
  T('F11 BETA: proposta dall\'aggancio di Dipendenti, anche col nome diverso', /Proposta: BETTA BRUNO · beta@prova\.it \(già agganciato in Dipendenti\)/.test(t), t);
  await pg.click('#btnFoProp'); await pg.waitForTimeout(300); t = await foTesto(pg);
  T('F12 dopo il collegamento: avviso «In Fogli ore il nome è «BETTA BRUNO»»', /In Fogli ore il nome è «BETTA BRUNO»: controlla che sia proprio questa persona/.test(t), t);
  await sceglie(pg, 'GAMMA'); t = await foTesto(pg);
  T('F13 GAMMA: due account con lo stesso nome → si sceglie a mano', /ci sono 2 account con questo nome: scegli tu/.test(t) && !(await pg.$('#btnFoProp')), t);
  await sceglie(pg, 'DELTA'); t = await foTesto(pg);
  T('F14 DELTA: nessun account con questo nome', /non c'è nessun account con questo nome/.test(t), t);
  await sceglie(pg, 'EPSILON'); t = await foTesto(pg);
  T('F15 EPSILON: già collegata, tendina sul suo account, nessun avviso', await pg.$eval('#selFo', s => s.value) === 'U5' && /✅ Collegata/.test(t) && !/avv/.test(await pg.$eval('#fobox', b => b.innerHTML.replace('avv-', 'XX').indexOf('avv') >= 0 ? 'avv' : '')), t);
  await sceglie(pg, 'ZETA'); t = await foTesto(pg);
  T('F16 ZETA: account collegato che non c\'è più → avviso, voce «non trovato» nella tendina', /non c'è più fra gli operatori di Fogli ore/.test(t) && /account non trovato in Fogli ore: UX/.test(await pg.$eval('#selFo', s => s.selectedOptions[0].textContent)), t);
  await sceglie(pg, 'GAMMA'); await pg.selectOption('#selFo', 'U5'); await pg.waitForTimeout(300); t = await foTesto(pg);
  const avvGamma = await pg.$eval('#avvisi', b => b.innerText);
  T('F17 stesso account su due persone: avviso rosso nel riquadro e fra i bloccanti', /collegato anche a EPSILON ELENA/.test(t) && /già collegato a EPSILON ELENA/.test(avvGamma), avvGamma);
  const dPrima = await dump(pg); A.D.length = 0; await pg.click('#btnSalva'); await pg.waitForTimeout(1000);
  T('F18 il 💾 si rifiuta e l\'archivio non cambia', A.D.some(m => /Non salvo/.test(m) && /GAMMA GIULIA/.test(m)) && JSON.stringify(await dump(pg)) === JSON.stringify(dPrima), A.D.join(' | ').slice(0, 200));
  await pg.selectOption('#selFo', ''); await pg.waitForTimeout(300);
  T('F19 «— nessun account —» toglie il collegamento e l\'avviso', !/collegato anche/.test(await foTesto(pg)) && !/già collegato a EPSILON/.test(await pg.$eval('#avvisi', b => b.innerText)));
  if (PNG){ fs.mkdirSync(PNG, { recursive: true }); await sceglie(pg, 'BETA'); const el = await pg.$('#fobox'); await el.screenshot({ path: path.join(PNG, 'anag-rev16-beta-1400.png') }); }
  /* collegamento di tutti in una volta, su una scheda nuova del banco */
  const B = await apri(br, 'anag', 'v16b'); const pb = B.pg;
  await sceglie(pb, 'ALFA'); await pb.waitForTimeout(800); B.D.length = 0; pb._no = true; await pb.click('#btnFoTutti'); await pb.waitForTimeout(500);
  const msg = B.D.join('\n');
  T('F20 «Collega tutti»: elenca ALFA e BETA (da Dipendenti), GAMMA a mano, DELTA senza; annullando niente cambia', /ALFA ANNA → ALFA ANNA · alfa@prova\.it/.test(msg) && /BETA BRUNO → BETTA BRUNO · beta@prova\.it \(da Dipendenti\)/.test(msg.replace(/\n/g, ' ')) && /GAMMA GIULIA \(2 account con questo nome\)/.test(msg) && /Senza un account con lo stesso nome: 1/.test(msg) && await pb.$eval('#btnSalva', b => b.disabled), msg.slice(0, 400));
  pb._no = false; await pb.click('#btnFoTutti'); await pb.waitForTimeout(500);
  const leg = await pb.evaluate(() => ({ a1: (S.schede.A1.legami || {}).fo, a2: (S.schede.A2.legami || {}).fo, a3: (S.schede.A3.legami || {}).fo, a4: (S.schede.A4.legami || {}).fo }));
  T('F21 confermando: ALFA → U1, BETA → U9, GAMMA e DELTA senza; 💾 acceso, archivio non ancora toccato', leg.a1 === 'U1' && leg.a2 === 'U9' && !leg.a3 && !leg.a4 && !(await pb.$eval('#btnSalva', b => b.disabled)) && !((await dump(pb))['anagrafiche/A2'].legami || {}).fo, JSON.stringify(leg));
  await pb.click('#btnSalva'); await pb.waitForTimeout(1200); const d2 = await dump(pb);
  T('F22 col 💾 i due collegamenti arrivano nell\'archivio', d2['anagrafiche/A1'].legami.fo === 'U1' && d2['anagrafiche/A2'].legami.fo === 'U9' && d2['anagrafiche/A2'].legami.dip === 'D2');
  /* lettura negata e ripresa */
  const C = await apri(br, 'anag', 'v16c'); const pc = C.pg;
  await pc.evaluate(() => { __fakefb.deny = [{ coll: 'users', op: 'read' }]; }); await sceglie(pc, 'ALFA'); await pc.waitForTimeout(500); t = await foTesto(pc);
  T('F23 lettura negata: avviso rosso, niente tendina', /Non riesco a leggere gli account di Fogli ore: il database ha negato il permesso/.test(t) && !(await pc.$('#selFo')), t);
  await pc.evaluate(() => { __fakefb.deny = []; }); await pc.click('#btnFoRil'); await pc.waitForTimeout(700); t = await foTesto(pc);
  T('F24 🔄 Rileggi: la tendina torna con la proposta', !!(await pc.$('#selFo')) && /Proposta: ALFA ANNA/.test(t), t);
  const nLetture = await pc.evaluate(() => (__fakefb.log || []).filter(o => /^users/.test(o.path || '')).length);
  await sceglie(pc, 'GAMMA'); await sceglie(pc, 'DELTA');
  T('F25 gli account si leggono una volta sola (cambiando scheda non si rileggono)', (await pc.evaluate(() => (__fakefb.log || []).filter(o => /^users/.test(o.path || '')).length)) === nLetture, nLetture);
  for (const w of [390, 1280]){
    const M = await apri(br, 'anag', 'v16m' + w, { vp: { width: w, height: 900 }, dsf: PNG ? 2 : 1 }); await sceglie(M.pg, 'BETA');
    const sw = await M.pg.evaluate(() => document.documentElement.scrollWidth);
    const pic = await M.pg.evaluate(() => [...document.querySelectorAll('#fobox *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12.5).length);
    T('F26-' + w + ' ' + w + 'px: niente scorrimento laterale, nessuna scritta del riquadro sotto i 12,5px', sw <= w && pic === 0, sw + ' · ' + pic);
    if (PNG && w === 390){ const el = await M.pg.$('#fobox'); await el.screenshot({ path: path.join(PNG, 'anag-rev16-beta-390.png') }); }
    await M.ctx.close();
  }
  const E = A.E.concat(B.E, C.E, V.E);
  T('F27 0 errori di pagina', E.length === 0, E.join(' | '));
  await br.close();
  console.log('== fa-rev16: SUPERATI ' + P + ' · FALLITI ' + F);
})();
