/* Collaudo rev 11 (parte b) di ANAGRAFICHE (dati INVENTATI): nel riquadro «📄 Contratti (sola lettura)» le stesse etichette delle app (Qualifica / ruolo,
   Ambito di lavoro, Struttura, Comune e indirizzo, Data conclusione / scadenza, Livello di inquadramento, Monte ore settimanali; per Collaboratori Data contratto,
   Data avvio, Data conclusione, Massimale di ore). Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev11b.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 300) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (id, cod, x) => { const o = { codice: cod, dip: true, col: false, archiviata: false, ver: 1, legami: { dip: 'd' + id }, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DIPDOC = { dipendenti: [
  { id: 'dA1', nome: 'ROSSI ANNA', livello: 'D1', oreSett: 18, tipoContratto: 'determinato', scadenza: '31/08/2026', dataAssunzione: '01/09/2025', dataCessazione: '',
    proroghe: ['31/08/2027'], trasformazioni: [{ data: '01/01/2026', livello: 'D2', oreSett: 20, superminimo: 50 }], ana: { dataContratto: '25/08/2025', qualifica: 'EDUCATORE', partFull: 'PART TIME', luogo: 'UFFICIO/I', specificaStruttura: 'SEDE NORD', ubicazione: 'PROVOPOLI VIA TRE 3' } },
  { id: 'dX9', nome: 'ALTRA PERSONA', livello: 'C1', oreSett: 38, tipoContratto: 'indeterminato', ana: {} }
] };
const DOCS = {
  'anagrafiche/A1': scheda('A1', 'ROS1', { cognome: 'ROSSI', nome: 'ANNA', indRes: 'VIA UNO 1', capRes: '20100', luogoRes: 'PROVOPOLI' }),
  'anagrafiche/A2': scheda('A2', 'VER1', { cognome: 'VERDI', nome: 'LUCA', dip: false, col: true, legami: { col: 'VERDI LUCA' }, indRes: 'VIA DUE 2', capRes: '20200', luogoRes: 'CITTADELLA' }),
  'anagrafiche/A3': scheda('A3', 'NER1', { cognome: 'NERI', nome: 'PIA' }),
  'report-ore-mensile/ADMIN0001': DIPDOC
};
const OPOC = [{ name: 'VERDI LUCA', sheet: 'VERDI', anag: { atti: [
  { tipoAtto: 'INCARICO INIZIALE', qualifica: 'EDUCATORE', tipoAmbito: 'SCUOLA', struttura: 'CAG', comuneIndirizzo: 'PROVOPOLI', dataContratto: '01/09/2026', dataAvvio: '15/09/2026', dataConclusione: '30/06/2027', importoOC: '20,50', corpoOrario: 'ORARIO', monteOreTot: '120' },
  { tipoAtto: 'VARIAZIONE', qualifica: 'EDUCATORE', dataAvvio: '01/01/2027', dataConclusione: '30/06/2027', dataProrogaTacita: '31/08/2027', importoOC: '22', corpoOrario: 'ORARIO' }] } }];
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id, o){
  o = o || {};
  const ctx = await br.newContext({ viewport: o.vp || { width: 1400, height: 950 } });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  if (o.opoc) await ctx.addInitScript(v => { try { if (!sessionStorage.getItem('__opocMesso')){ localStorage.setItem('spazioireos_opoc', v); sessionStorage.setItem('__opocMesso', '1'); } } catch (e){} }, JSON.stringify(o.opoc));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.__risp = true; pg.__dial = []; pg.on('dialog', d => { pg.__dial.push(d.message()); (pg.__risp ? d.accept() : d.dismiss()).catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E };
}
const dump = pg => pg.evaluate(p => __fakefb.dump(p), FO);
const db = async pg => { const d = await dump(pg); const o = {}; Object.keys(d).filter(k => /^anagrafiche\//.test(k)).forEach(k => o[k.slice(12)] = d[k]); return o; };
const perNome = (o, cog, nom) => Object.keys(o).map(k => o[k]).filter(a => a.cognome === cog && a.nome === nom);
async function scegli(pg, nome){ await pg.locator('.voce', { hasText: nome }).first().click(); await pg.waitForTimeout(400); }
async function salva(pg){ await pg.click('#btnSalva'); await pg.waitForTimeout(900); }
async function carica(pg, btn, nome, buf, mime){
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click(btn)]);
  await fc.setFiles({ name: nome, mimeType: mime || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: buf }); await pg.waitForTimeout(700);
}
/* gli Excel di prova si fanno con la stessa libreria del banco, dentro la pagina */
const xlsx = (pg, fogli) => pg.evaluate(f => { const wb = XLSX.utils.book_new(); f.forEach(s => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.righe), s.nome));
  return Array.from(new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }))); }, fogli).then(a => Buffer.from(a));
const FOGLIO1 = [['ELENCO PERSONALE (prova)'], [],
  ['N.', 'Cognome', 'Nome', 'Sesso', 'Data di nascita', 'Luogo di nascita', 'Codice Fiscale', 'E-mail', 'Indirizzo residenza', 'CAP', 'Comune', 'Dipendente', 'Collaboratore', 'Note'],
  [1, 'Rossi', 'Anna', 'F', 32874, 'provopoli', '', 'anna@prova.it', 'VIA UNO 1', 20100, 'Provopoli', 'SI', '', 'nota qualunque'],
  [2, 'VERDI', 'LUCA', 'M', '12/05/1988', 'CITTADELLA', '', '', 'VIA NUOVA 5', '20200', 'CITTADELLA', '', 'X', ''],
  [3, ' bianchi ', 'maria', 'Femmina', '03/04/1990', 'borgo', 'bnc mra 90d43 z999x', '', 'via tre 3', 8100, 'BORGO', 'sì', '', ''],
  [4, 'BIANCHI', 'MARIA', '', '', '', 'BNCMRA90D43Z999X', 'maria@prova.it', '', '', '', '', '', ''],
  [5, 'GIALLI', 'TEO', 'M', '31/02/1985', 'PROVOPOLI', '', '', '', '', '', '', 'x', ''],
  [], ['', '', '', '', '', '', '', '', '', '', '', '', '', 'riga senza nome']];
(async () => {
  const br = await chromium.launch();
  const { ctx, pg, E } = await apri(br, 'anag', 'fa11b', { opoc: OPOC });
  await scegli(pg, 'ROSSI'); await pg.waitForTimeout(400); let c = await pg.innerText('#contratti');
  T('C01 Dipendenti: etichette nuove', ['Qualifica / ruolo', 'Ambito di lavoro', 'Struttura (nome istituto / centro)', 'Comune e indirizzo', 'Data conclusione / scadenza', 'Livello di inquadramento', 'Monte ore settimanali', 'Data contratto', 'Data avvio / assunzione'].every(l => c.indexOf(l) >= 0) && /UFFICIO\/I/.test(c) && /SEDE NORD/.test(c) && /PROVOPOLI VIA TRE 3/.test(c), c.slice(0, 600));
  T('C02 Dipendenti: etichette vecchie sparite', !/Ruolo \/ qualifica|\bScadenza\b|Ore settimanali/.test(c.replace(/Monte ore settimanali/g, '')));
  await scegli(pg, 'VERDI'); c = await pg.innerText('#contratti');
  T('C03 Collaboratori: intestazioni della tabella degli atti come nelle app', ['Qualifica / ruolo', 'Luogo di lavoro (ambito · struttura · comune e indirizzo)', 'Data contratto', 'Data avvio', 'Data conclusione', 'Importo · compenso: orario o a corpo', 'Massimale di ore'].every(l => c.indexOf(l) >= 0) && /INCARICO INIZIALE/.test(c) && /SCUOLA · CAG · PROVOPOLI/.test(c), c.slice(0, 500));
  const sc = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));
  T('C04 nessuno scorrimento laterale della pagina', sc.sw <= sc.w, JSON.stringify(sc));
  T('C05 nessun errore di pagina', !E.length, E.join(' | '));
  await br.close(); console.log('\n=== fa-rev11b: ' + P + ' superati, ' + F + ' falliti ==='); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
