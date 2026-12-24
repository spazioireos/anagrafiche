/* Collaudo rev 15 di ANAGRAFICHE (dati INVENTATI): incarichi di Titolari P.IVA nel riquadro «📄 Contratti» (sola lettura, collection incarichiPiva).
   Confronto con la rev 14 in /anag14/: per chi non è titolare la pagina è la stessa salvo la sezione nuova. Banco comune 8340.
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev15.cjs [porta] [cartella-png] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const PNG = process.argv[3] || ''; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 300) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, piva: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const inc = (x) => Object.assign({ anaId: '', nome: '', oggetto: '', qualifica: '', ambito: '', struttura: '', luogo: '', dataContratto: '', dataAvvio: '', dataConclusione: '', tipoComp: 'ora', tariffa: null, monteOre: null, importoCorpo: null, regime: 'forf', rivalsa: 'no', cassaNome: '', cassaPct: null, note: '', creato: 1, modificato: 1, ver: 1 }, x);
const DOCS = {
  'anagrafiche/A1': scheda({ codice: 'ALF1', cognome: 'ALFA', nome: 'ANNA', col: true }),
  'anagrafiche/A2': scheda({ codice: 'BET1', cognome: 'BETA', nome: 'BRUNO', piva: true, partitaIva: '01234567890' }),
  'anagrafiche/A3': scheda({ codice: 'GAM1', cognome: 'GAMMA', nome: 'GIULIA', piva: true, partitaIva: '09876543210' }),
  'anagrafiche/A4': scheda({ codice: 'DEL1', cognome: 'DELTA', nome: 'DARIO', piva: true, archiviata: true, partitaIva: '11111111111' }),
  'anagrafiche/A5': scheda({ codice: 'EPS1', cognome: 'EPSILON', nome: 'ELENA', piva: true, partitaIva: '22222222222' }),
  'incarichiPiva/I1': inc({ anaId: 'A2', nome: 'BETA BRUNO', oggetto: 'Supervisione clinica', qualifica: 'SUPERVISORE', ambito: 'SCUOLA', struttura: 'ISTITUTO PROVA', luogo: 'PROVOPOLI - VIA UNO 1', dataContratto: '01/09/2026', dataAvvio: '15/09/2026', dataConclusione: '30/06/2027', tipoComp: 'ora', tariffa: 1234.5, monteOre: 120, rivalsa: 'inps' }),
  'incarichiPiva/I2': inc({ anaId: 'A2', nome: 'BETA BRUNO', oggetto: 'Formazione', dataAvvio: '01/01/2025', dataConclusione: '31/05/2025', tipoComp: 'corpo', importoCorpo: 2500, regime: 'ord', rivalsa: 'cassa', cassaNome: 'ENPAP', cassaPct: 2 }),
  'incarichiPiva/I3': inc({ anaId: 'A3', nome: 'GAMMA GIULIA', oggetto: 'Laboratorio', dataAvvio: '01/01/2024', dataConclusione: '30/06/2024', tariffa: 30 }),
  'incarichiPiva/I4': inc({ anaId: 'A4', nome: 'DELTA DARIO', oggetto: 'Consulenza', dataAvvio: '01/01/2026', dataConclusione: '31/12/2027', tariffa: 40 })
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, opz){
  opz = opz || {};
  const ctx = await br.newContext({ viewport: opz.vp || { width: 1400, height: 950 }, deviceScaleFactor: opz.dsf || 1 });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(700); return { ctx, pg, E };
}
async function sceglie(pg, cognome){
  const vs = await pg.$$('.voce'); for (const v of vs){ if ((await v.innerText()).indexOf(cognome) >= 0){ await v.click(); break; } }
  await pg.waitForTimeout(500);
}
const ctrTesto = pg => pg.evaluate(() => { const b = document.getElementById('contratti'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; });
const piva = pg => pg.evaluate(() => { const s = [...document.querySelectorAll('#contratti .ctr-sez')].find(x => /Titolari P\.IVA/.test(x.querySelector('.ctr-tit') ? x.querySelector('.ctr-tit').innerText : '')); return s ? { t: s.innerText.replace(/\s+/g, ' '), righe: [...s.querySelectorAll('tbody tr')].map(r => [...r.cells].map(c => c.innerText.trim())), avv: [...s.querySelectorAll('.ctr-avv')].map(a => a.innerText) } : null; });
(async () => {
  const br = await chromium.launch();
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  const V = await apri(br, 'anag14', 'v14'); const A = await apri(br, 'anag', 'v15'); const pg = A.pg;
  T('R01 targhetta ' + REVF, (await pg.innerText('.rev')).indexOf(REVF) >= 0, await pg.innerText('.rev'));
  await sceglie(V.pg, 'ALFA'); await sceglie(pg, 'ALFA');
  const t14 = await ctrTesto(V.pg), t15 = await ctrTesto(pg);
  const t15senza = t15.replace(/💼 Da Titolari P\.IVA.*?Nessun incarico in Titolari P\.IVA\./, '').replace(/Titolari P\.IVA letto alle \d\d\.\d\d ?/, '').replace(/\s+/g, ' ');
  T('R02 ALFA (non titolare): riquadro uguale alla rev 14 salvo la sezione nuova', t14.replace(/\s+/g, ' ').trim() === t15senza.trim(), t14.length + ' / ' + t15senza.length);
  T('R03 la rev 14 non ha la sezione, la rev 15 sì con «Nessun incarico»', t14.indexOf('Titolari P.IVA') < 0 && /💼 Da Titolari P\.IVA Nessun incarico in Titolari P\.IVA\./.test(t15), t15.slice(0, 200));
  const pagina14 = await V.pg.evaluate(() => document.body.innerText.replace(/rev 1[45] · \d\d[a-z]{3}\d\d/g, '').replace(/\s+/g, ' '));
  await sceglie(pg, 'BETA'); let x = await piva(pg);
  T('R04 BETA: due incarichi, in ordine di avvio', x && x.righe.length === 2 && x.righe[0][1] === 'Formazione' && x.righe[1][1] === 'Supervisione clinica', x && JSON.stringify(x.righe.map(r => r[1])));
  const r2 = x.righe[1], r1 = x.righe[0];
  T('R05 incarico orario: luogo, date, tariffa € 1.234,50 l\'ora, massimale 120, forfettario, rivalsa INPS 4%', r2[2] === 'SUPERVISORE' && r2[3] === 'SCUOLA · ISTITUTO PROVA · PROVOPOLI - VIA UNO 1' && r2[4] === '01/09/2026' && r2[5] === '15/09/2026' && r2[6] === '30/06/2027' && r2[7] === "€ 1.234,50 l'ora" && r2[8] === '120' && r2[9] === 'forfettario' && r2[10] === 'rivalsa INPS 4%', JSON.stringify(r2));
  T('R06 incarico a corpo: € 2.500,00 a corpo, massimale vuoto, ordinario, cassa ENPAP 2%', r1[7] === '€ 2.500,00 a corpo' && r1[8] === '' && r1[9] === 'ordinario' && r1[10] === 'contributo integrativo ENPAP 2%', JSON.stringify(r1));
  T('R07 BETA ha un incarico in corso: nessun avviso', x.avv.length === 0, x.avv.join(' | '));
  T('R08 nella testata «Titolari P.IVA letto alle»', /Titolari P\.IVA letto alle \d\d\.\d\d/.test(await ctrTesto(pg)));
  await sceglie(pg, 'GAMMA'); x = await piva(pg);
  T('R09 GAMMA: incarico concluso nel 2024 e scheda attiva → avviso', x && x.righe.length === 1 && x.avv.length === 1 && /tutti conclusi \(l'ultimo il 30\/06\/2024\)/.test(x.avv[0]), x && x.avv.join(' | '));
  await pg.click('[data-filtro="arch"]'); await pg.waitForTimeout(300); await sceglie(pg, 'DELTA'); x = await piva(pg);   /* le archiviate si vedono col filtro «Archiviate» */
  await pg.click('[data-filtro="tutti"]'); await pg.waitForTimeout(300);
  T('R10 DELTA archiviata con incarico in corso → avviso', x && x.avv.length === 1 && /archiviata, ma in Titolari P\.IVA c'è un incarico ancora in corso/.test(x.avv[0]), x && x.avv.join(' | '));
  await sceglie(pg, 'EPSILON'); x = await piva(pg);
  T('R11 EPSILON segnata titolare senza incarichi → «non c\'è ancora nessun incarico»', x && /Segnata «Titolare P\.IVA», ma in Titolari P\.IVA non c'è ancora nessun incarico/.test(x.t), x && x.t);
  const letture = await pg.evaluate(() => (window.__fakefb.log || []).filter(o => /incarichiPiva/.test(o.path || '')).map(o => o.op));
  T('R12 incarichiPiva letto una volta sola (cambiando persona non si rilegge) e mai scritto', letture.filter(o => o !== 'get' && !/read|get|query/i.test(o)).length === 0 && letture.length >= 1 && letture.length <= 2, JSON.stringify(letture));
  await pg.evaluate(() => { window.__fakefb.deny = [{ coll: 'incarichiPiva', op: 'read' }]; });
  await pg.click('#btnCtrRil'); await pg.waitForTimeout(700); x = await piva(pg);
  T('R13 lettura negata: «Non riesco a leggere Titolari P.IVA» e registro degli errori', x && /Non riesco a leggere Titolari P\.IVA/.test(x.t) && await pg.evaluate(() => JSON.parse(localStorage.getItem('spazioireos_errori') || '[]').some(e => e.tipo === 'database')), x && x.t);
  await pg.evaluate(() => { window.__fakefb.deny = []; }); await pg.click('#btnCtrRil'); await pg.waitForTimeout(700); x = await piva(pg);
  T('R14 tornata la lettura: 🔄 Rileggi la rifà', x && /non c'è ancora nessun incarico/.test(x.t), x && x.t);
  const pagina15 = await pg.evaluate(() => { const c = document.getElementById('contratti'); const s = document.body.innerText; return s; });
  T('R15 0 errori di pagina (rev 14 e rev 15)', A.E.length === 0 && V.E.length === 0, A.E.concat(V.E).join(' | '));
  for (const w of [390, 1280]){
    const M = await apri(br, 'anag', 'm' + w, { vp: { width: w, height: 900 }, dsf: PNG ? 2 : 1 }); await sceglie(M.pg, 'BETA');
    const sw = await M.pg.evaluate(() => document.documentElement.scrollWidth);
    T('R16-' + w + ' ' + w + 'px: la pagina non scorre di lato (la tabella scorre nel suo riquadro)', sw <= w, sw);
    if (PNG){ fs.mkdirSync(PNG, { recursive: true }); const el = await M.pg.$('#contratti'); await el.screenshot({ path: path.join(PNG, 'anag-rev15-contratti-' + w + '.png') }); }
    await M.ctx.close();
  }
  await br.close(); console.log('\nfa-rev15: ' + P + ' superati, ' + F + ' falliti'); process.exit(F ? 1 : 0);
})();
