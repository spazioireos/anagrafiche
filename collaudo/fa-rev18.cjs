/* Collaudo rev 18 di ANAGRAFICHE (dati INVENTATI): unica modifica, libreria comune v3 al posto della v2 (riprova delle righe del registro
   in attesa senza doppioni, collaudo del 27/12, B14-C7). Confronto con la rev 17 in /anag17/ (libreria v2). Banco comune 8340.
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev18.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 300) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, piva: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda({ codice: 'ALF1', cognome: 'ALFA', nome: 'ANNA', col: true, luogoRes: 'MILANO', capRes: '20100', legami: { col: 'ALFA ANNA' } }),
  'anagrafiche/A2': scheda({ codice: 'BET1', cognome: 'BETA', nome: 'BRUNO', dip: true, legami: { dip: 'A2' } }),
  'anagrafiche/A3': scheda({ codice: 'GAM1', cognome: 'GAMMA', nome: 'GIULIA', col: true, legami: { col: 'GAMMA GIULIA' } }),
  'users/U1': { role: 'worker', cognome: 'ALFA', nome: 'ANNA', name: 'ALFA ANNA', email: 'alfa@prova.it' }
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, opz){
  opz = opz || {};
  const ctx = await br.newContext({ viewport: opz.vp || { width: 1400, height: 950 } });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  if (opz.senzaLib) await ctx.route('**/lib/gestionale-v*.js', r => r.abort());
  const pg = await ctx.newPage(); const E = [], D = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.on('dialog', d => { D.push(d.message()); (pg._no ? d.dismiss() : d.accept()).catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(700); return { ctx, pg, E, D };
}
async function sceglie(pg, cognome){ const vs = await pg.$$('.voce'); for (const v of vs){ const t = (await v.innerText()).trim(); if (t.indexOf(cognome + ' ') === 0){ await v.click(); break; } } await pg.waitForTimeout(500); }
async function scrivi(pg, k, v){ const el = pg.locator('[data-campo="' + k + '"]'); await el.fill(''); await el.type(v); await el.press('Tab'); await pg.waitForTimeout(200); }
async function salva(pg){ await pg.click('#btnSalva'); await pg.waitForTimeout(1300); }
const reg = async pg => { const d = await pg.evaluate(p => __fakefb.dump(p), FO); return Object.keys(d).filter(k => k.indexOf('registro/') === 0).map(k => d[k]).sort((a, b) => ((a.quando && a.quando.__ts) || 0) - ((b.quando && b.quando.__ts) || 0)); };
const doc = async (pg, k) => (await pg.evaluate(p => __fakefb.dump(p), FO))[k];
const attesa = pg => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('spazioireos_registro_attesa') || '[]').length; } catch (e) { return -1; } });
const schTesto = pg => pg.evaluate(() => document.getElementById('scheda').innerText.replace(/rev 1[78] · \d\d[a-z]{3}\d\d/g, '').replace(/[A-Za-z]+ letto alle \d\d\.\d\d/g, '').replace(/\s+/g, ' '));

const dueRiprova = pg => pg.evaluate(async () => {
  const u = S.utente;
  const riga = i => ({ dest: 'esterni', il: new Date().toISOString(), riga: { uid: u.uid, chi: u.email, app: 'Anagrafiche', rev: REV, azione: 'prova coda ' + i, nCampi: 0 } });
  localStorage.setItem('spazioireos_registro_attesa', JSON.stringify([riga(1), riga(2)]));
  const coll = db.collection('registro');
  const r = await Promise.all([GSI.registro.riprova(coll, 'esterni', u), GSI.registro.riprova(coll, 'esterni', u)]);
  const s = await coll.get(); let n = 0; s.forEach(d => { if (/^prova coda/.test(d.data().azione)) n++; });
  return { lib: GSI.versione, scritte: r.map(x => x.scritte), cloud: n, coda: JSON.parse(localStorage.getItem('spazioireos_registro_attesa') || '[]').length };
});
(async () => {
  const br = await chromium.launch(); const ERR = [];
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  const DATAF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV_DATA = "(\w+)"/) || [])[1];
  // 0) rev 17 (v2): il difetto
  { const V = await apri(br, 'anag17', 'v17x'); const e = await dueRiprova(V.pg); ERR.push(...V.E);
    T('V00 rev 17 (libreria v2): due riprova insieme sulla stessa coda di 2 righe → righe doppie (il difetto)', e.lib === 'v2' && e.cloud > 2, JSON.stringify(e)); await V.ctx.close(); }
  // 1) targhetta e tre cicli
  for (let n = 1; n <= 3; n++){
    const A = await apri(br, 'anag', 'v18a' + n);
    if (n === 1) T('V01 targhetta «' + REVF + ' · ' + DATAF + '» e libreria comune v3', REVF === 'rev 18' && (await A.pg.innerText('.rev')).indexOf(REVF + ' · ' + DATAF) >= 0 && await A.pg.evaluate(() => window.GSI && GSI.versione) === 'v3', await A.pg.innerText('.rev'));
    const e = await dueRiprova(A.pg); ERR.push(...A.E);
    T('V1' + n + ' ciclo ' + n + ': due riprova insieme → ogni riga arriva una volta, coda vuota', e.cloud === 2 && e.coda === 0 && e.scritte[0] + e.scritte[1] === 2, JSON.stringify(e)); await A.ctx.close();
  }
  // 2) salvataggio: una riga con rev 18
  { const A = await apri(br, 'anag', 'v18b'); const pg = A.pg;
    await sceglie(pg, 'ALFA'); await scrivi(pg, 'luogoRes', 'DESIO'); await salva(pg);
    const r = await reg(pg), d = await doc(pg, 'anagrafiche/A1');
    T('V20 salvataggio: scheda salvata e UNA riga «salvataggio scheda» con ' + REVF, d.luogoRes === 'DESIO' && r.length === 1 && r[0].rev === REVF && r[0].azione === 'salvataggio scheda', r.length + ' · ' + (r[0] && r[0].rev));
    // 3) registro rifiutato → in attesa → al salvataggio dopo una volta sola; una riprova in più non la rimanda
    await pg.evaluate(() => { __fakefb.deny = [{ coll: 'registro', op: 'write' }]; });
    await sceglie(pg, 'BETA'); await scrivi(pg, 'email', 'beta@prova.it'); await salva(pg); await pg.waitForTimeout(1500);
    T('V30 registro rifiutato: scheda salvata, nessuna riga nuova, una in attesa', (await doc(pg, 'anagrafiche/A2')).email === 'beta@prova.it' && (await reg(pg)).length === 1 && await attesa(pg) === 1, await attesa(pg));
    await pg.evaluate(() => { __fakefb.deny = null; });
    await scrivi(pg, 'indRes', 'VIA ROMA 1'); await salva(pg); await pg.waitForTimeout(800);
    await pg.evaluate(() => GSI.registro.riprova(db.collection('registro'), 'esterni', S.utente)); await pg.waitForTimeout(800);
    const r2 = await reg(pg);
    T('V31 al salvataggio dopo: la riga in attesa una volta (nota «scritta in ritardo») + quella nuova; una riprova in più non la rimanda', r2.length === 3 && r2.filter(z => /scritta in ritardo/.test(z.nota || '')).length === 1 && await attesa(pg) === 0, r2.length + ' · ' + await attesa(pg));
    ERR.push(...A.E); await A.ctx.close(); }
  // 4) riga lasciata in attesa dalla v2 (senza segno «k»)
  { const A = await apri(br, 'anag', 'v18d'); const pg = A.pg;
    await pg.evaluate(() => localStorage.setItem('spazioireos_registro_attesa', JSON.stringify([{ dest: 'esterni', il: new Date().toISOString(), riga: { uid: 'ADMIN0001', app: 'Anagrafiche', rev: 'rev 17', azione: 'riga della v2', nCampi: 0 } }])));
    await sceglie(pg, 'ALFA'); await scrivi(pg, 'luogoRes', 'MONZA'); await salva(pg); await pg.waitForTimeout(800);
    await pg.evaluate(() => GSI.registro.riprova(db.collection('registro'), 'esterni', S.utente)); await pg.waitForTimeout(800);
    const r = (await reg(pg)).filter(x => x.azione === 'riga della v2');
    T('V40 una riga in attesa scritta dalla rev 17 (v2, senza segno) si manda una volta sola', r.length === 1 && await attesa(pg) === 0, r.length + ' · ' + await attesa(pg));
    ERR.push(...A.E); await A.ctx.close(); }
  // 5) senza libreria
  { const Z = await apri(br, 'anag', 'v18e', { senzaLib: true });
    await sceglie(Z.pg, 'ALFA'); await scrivi(Z.pg, 'luogoRes', 'MONZA'); await salva(Z.pg);
    T('V50 senza la libreria comune: salva come prima, nessuna riga', (await doc(Z.pg, 'anagrafiche/A1')).luogoRes === 'MONZA' && (await reg(Z.pg)).length === 0 && await Z.pg.evaluate(() => !window.GSI), Z.E.join(' | '));
    ERR.push(...Z.E); await Z.ctx.close(); }
  // 6) grafica identica alla rev 17
  for (const W of [1400, 390]){
    const vp = { width: W, height: 900 };
    const V = await apri(br, 'anag17', 'g17' + W, { vp }), A = await apri(br, 'anag', 'g18' + W, { vp });
    let ok = true, det = [];
    for (const cg of ['ALFA', 'BETA']){ await sceglie(V.pg, cg); await sceglie(A.pg, cg); const a = await schTesto(V.pg), b = await schTesto(A.pg); if (a !== b) ok = false; det.push(cg + ' ' + a.length + '/' + b.length); }
    const bot = async p => p.$$eval('button', bs => bs.map(b => b.textContent.trim()).filter(t => t).join('|'));
    const sw = async p => p.evaluate(() => document.documentElement.scrollWidth);
    const b1 = await bot(V.pg), b2 = await bot(A.pg), w1 = await sw(V.pg), w2 = await sw(A.pg);
    T('G' + W + ' ' + W + 'px: schede, pulsanti e larghezza identici alla rev 17', ok && b1 === b2 && w1 === w2 && w2 <= W + 1, det.join(' · ') + ' · ' + w1 + '→' + w2);
    ERR.push(...V.E, ...A.E); await V.ctx.close(); await A.ctx.close();
  }
  T('E00 nessun errore di pagina', ERR.length === 0, ERR.slice(0, 3).join(' | '));
  await br.close();
  console.log('\nAnagrafiche ' + REVF + ': ' + P + ' superati, ' + F + ' falliti'); process.exit(F ? 1 : 0);
})();
