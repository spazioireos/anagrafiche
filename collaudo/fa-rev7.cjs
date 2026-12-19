/* Collaudo rev 7 di ANAGRAFICHE (dati INVENTATI): «⬅ Importa da Excel» e riquadro «Contratti» in sola lettura
   (Christian, 13/12/2026: «Se allego excel con le anagrafiche riesci a compilare la webapp Anagrafiche?», «In Anagrafiche vediamo i contratti
   collegati alla persona?» → «Nu* per tutto»). Confronto con la rev 6 in /anag6/.
   Banco comune 8340 (prepara-comune.sh + bash build.sh). Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev7.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 300) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (id, cod, x) => { const o = { codice: cod, dip: true, col: false, archiviata: false, ver: 1, legami: { dip: 'd' + id }, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DIPDOC = { dipendenti: [
  { id: 'dA1', nome: 'ROSSI ANNA', livello: 'D1', oreSett: 18, tipoContratto: 'determinato', scadenza: '31/08/2026', dataAssunzione: '01/09/2025', dataCessazione: '',
    proroghe: ['31/08/2027'], trasformazioni: [{ data: '01/01/2026', livello: 'D2', oreSett: 20, superminimo: 50 }], ana: { dataContratto: '25/08/2025', qualifica: 'EDUCATORE', partFull: 'PART TIME' } },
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
  { const V = await apri(br, 'anag6', 'r7-v6'); await V.pg.locator('.voce', { hasText: 'ROSSI' }).first().click(); await V.pg.waitForTimeout(300);
    T('X00 rev 6 (confronto): nessun «⬅ Importa da Excel» e nessun riquadro «Contratti»', (await V.pg.locator('#btnDaXls').count()) === 0 && (await V.pg.locator('#contratti').count()) === 0); await V.ctx.close(); }

  const A = await apri(br, 'anag', 'r7', { opoc: OPOC }); const pg = A.pg;
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  T('X01 targhetta ' + REVF + ' (letta dal file, rev 7 o successiva)', +String(REVF).replace('rev ', '') >= 7 && new RegExp(REVF + ' · ').test(await pg.innerText('.rev')));
  T('X02 pulsante «⬅ Importa da Excel» nella testata', /⬅\uFE0F? Importa da Excel/.test(  /* rev 13: ⬅️ */ await pg.innerText('#btnDaXls')));
  const prima = await dump(pg);
  /* file non Excel e Excel senza colonne riconosciute */
  pg.__dial = []; await carica(pg, '#btnDaXls', 'rotto.xlsx', Buffer.from('non sono un excel'));
  T('X03 file che non è Excel: avviso e niente cambia', pg.__dial.length === 1 && /(non si legge come Excel|non trovo le colonne)/.test(pg.__dial[0]) && (await pg.locator('#modale.on').count()) === 0, pg.__dial[0]);
  pg.__dial = []; await carica(pg, '#btnDaXls', 'altro.xlsx', await xlsx(pg, [{ nome: 'Spese', righe: [['Data', 'Importo', 'Fornitore'], ['01/01/2026', 10, 'X']] }]));
  T('X04 Excel senza le colonne delle anagrafiche: avviso e niente cambia', /non trovo le colonne/.test(pg.__dial[0] || '') && (await pg.locator('#modale.on').count()) === 0, pg.__dial[0]);
  /* Excel buono */
  const buf = await xlsx(pg, [{ nome: 'Note', righe: [['appunti'], ['niente']] }, { nome: 'Personale', righe: FOGLIO1 }]);
  pg.__dial = []; await carica(pg, '#btnDaXls', 'Anagrafiche prova.xlsx', buf);
  const mod = await pg.innerText('#modale-corpo').catch(() => '');
  T('X05 piano: foglio «Personale», titoli riga 3, colonne riconosciute', /Foglio «Personale», titoli nella riga 3/.test(mod) && /Cognome, Nome, Sesso, Data di nascita, Luogo di nascita, Codice fiscale, Email, Indirizzo residenza, CAP residenza, Comune residenza, Dipendente, Collaboratore/.test(mod), mod.slice(0, 400));
  T('X06 piano: 4 persone (BIANCHI su due righe unita), 2 nuove, 2 unite', /Ho trovato 4 persone: 2 diventano schede nuove, 2 si uniscono/.test(mod) && /1 persone erano su più righe/.test(mod));
  T('X07 piano: ROSSI e VERDI si uniscono per nome; VERDI ha l\'indirizzo da controllare', /si unisce a ROSSI ANNA[^\n]*stesso nome/.test(mod) && /si unisce a VERDI LUCA[^\n]*da controllare: Indirizzo residenza/.test(mod));
  T('X08 data impossibile segnalata (riga 8: «31/02/1985») e lasciata vuota', /Date di nascita non riconosciute[\s\S]*riga 8: «31\/02\/1985»/.test(mod));
  T('X09 pulsante «✔ Importa nell\'archivio» e nessuna scrittura prima della conferma', /✔ Importa nell'archivio/.test(mod) && JSON.stringify(await dump(pg)) === JSON.stringify(prima));
  await pg.click('#pianoOk'); await pg.waitForTimeout(500);
  T('X10 dopo la conferma: archivio ancora intatto, 💾 acceso', JSON.stringify(await dump(pg)) === JSON.stringify(prima) && !(await pg.locator('#btnSalva').isDisabled()));
  await salva(pg); let d = await db(pg);
  const r = d.A1, v = d.A2, b = perNome(d, 'BIANCHI', 'MARIA'), g = perNome(d, 'GIALLI', 'TEO');
  T('X11 ROSSI: campi vuoti riempiti (sesso, data da numero Excel, luogo, email), il resto intatto', r.sesso === 'F' && r.dataNascita === '01/01/1990' && r.luogoNascita === 'PROVOPOLI' && r.email === 'anna@prova.it' && r.indRes === 'VIA UNO 1' && r.capRes === '20100' && r.dip === true, JSON.stringify(r));
  T('X12 VERDI: indirizzo diverso NON sostituito, finisce fra «da controllare» (fonte Excel); data e sesso riempiti; Collaboratore resta', v.indRes === 'VIA DUE 2' && v.diff.some(x => x.campo === 'indRes' && x.valore === 'VIA NUOVA 5' && x.fonte === 'Excel') && v.dataNascita === '12/05/1988' && v.sesso === 'M' && v.col === true, JSON.stringify(v));
  T('X13 BIANCHI: scheda nuova, due righe unite, maiuscole, CF senza spazi, CAP a 5 cifre, sesso da «Femmina», segnata Dipendente', b.length === 1 && b[0].cf === 'BNCMRA90D43Z999X' && b[0].email === 'maria@prova.it' && b[0].capRes === '08100' && b[0].luogoRes === 'BORGO' && b[0].indRes === 'via tre 3' && b[0].sesso === 'F' && b[0].dataNascita === '03/04/1990' && b[0].dip === true && b[0].col === false, JSON.stringify(b[0] || {}));
  T('X14 GIALLI: scheda nuova Collaboratore, data impossibile lasciata vuota', g.length === 1 && g[0].col === true && g[0].dataNascita === '' && g[0].luogoNascita === 'PROVOPOLI');
  T('X15 l\'import non mette legami alle app; il 💾 (rev 6) li mette da solo alle schede nuove', !b[0].legami.col && b[0].legami.dip === b[0].id && g[0].legami.col === 'GIALLI TEO' && r.legami.dip === 'dA1' && v.legami.col === 'VERDI LUCA', JSON.stringify([b[0].legami, g[0].legami]));
  T('X16 riga vuota e riga senza nome ignorate (nessuna scheda in più)', Object.keys(d).length === 5, Object.keys(d).length);
  T('X17 codici assegnati alle schede nuove', /^BIA\d$/.test(b[0].codice) && /^GIA\d$/.test(g[0].codice));
  /* secondo giro: stesso file, niente doppioni */
  await carica(pg, '#btnDaXls', 'Anagrafiche prova.xlsx', buf); const mod2 = await pg.innerText('#modale-corpo');
  T('X18 stesso file una seconda volta: 0 schede nuove (BIANCHI trovata per codice fiscale)', /0 diventano schede nuove, 4 si uniscono/.test(mod2) && /si unisce a BIANCHI MARIA[^\n]*stesso codice fiscale/.test(mod2), mod2.slice(0, 300));
  await pg.click('#pianoNo'); await pg.waitForTimeout(200);
  /* formato «Nominativo» + tipo rapporto + data ISO */
  await carica(pg, '#btnDaXls', 'altro formato.xlsx', await xlsx(pg, [{ nome: 'Foglio1', righe: [['Nominativo', 'C.F.', 'Nato il', 'Nato a', 'Tipo rapporto', 'Residenza', 'CAP res.', 'Città'],
    ['NERI PIA', '', '1975-07-21', 'BORGO', 'Dipendente', 'VIA QUATTRO 4', '20400', 'BORGO'], ['DE LUCA ALBA', '', '21/07/80', '', 'Collaboratore occasionale', '', '', '']] }]));
  const mod3 = await pg.innerText('#modale-corpo');
  T('X19 formato «Nominativo / Nato il / Nato a / Tipo rapporto»: riconosciuto', /Nominativo \(cognome e nome\)/.test(mod3) && /Data di nascita/.test(mod3) && /Luogo di nascita/.test(mod3) && /Tipo \(dipendente\/collaboratore\)/.test(mod3) && /si unisce a NERI PIA/.test(mod3), mod3.slice(0, 400));
  await pg.click('#pianoOk'); await pg.waitForTimeout(300); await salva(pg); d = await db(pg);
  const n = d.A3, dl = perNome(d, 'DE', 'LUCA ALBA');
  T('X20 NERI: data ISO → gg/mm/aaaa, residenza riempita; DE LUCA: cognome = prima parola (da controllare a mano), data a due cifre, Collaboratore', n.dataNascita === '21/07/1975' && n.indRes === 'VIA QUATTRO 4' && n.luogoRes === 'BORGO' && dl.length === 1 && dl[0].dataNascita === '21/07/1980' && dl[0].col === true, JSON.stringify([n.dataNascita, dl[0] && dl[0].dataNascita]));
  /* ===== riquadro Contratti ===== */
  const dipPrima = JSON.stringify((await dump(pg))['report-ore-mensile/ADMIN0001']); const opPrima = await pg.evaluate(() => localStorage.getItem('spazioireos_opoc'));
  await scegli(pg, 'ROSSI'); await pg.waitForTimeout(400); let c = await pg.innerText('#contratti');
  T('X21 ROSSI: riquadro «📄 Contratti (sola lettura)» con il contratto di Dipendenti', /Contratti \(sola lettura\)/.test(c) && /Da Dipendenti/.test(c) && /tempo determinato/.test(c) && /25\/08\/2025/.test(c) && /01\/09\/2025/.test(c) && /31\/08\/2026/.test(c) && /31\/08\/2027/.test(c) && /D1/.test(c) && /18/.test(c) && /EDUCATORE/.test(c) && /PART TIME/.test(c), c.slice(0, 500));
  T('X22 ROSSI: trasformazione «dal 01/01/2026: livello D2, 20 h/sett., superminimo € 50»; «Dipendenti letto alle»', /dal 01\/01\/2026: livello D2, 20 h\/sett\., superminimo € 50/.test(c) && /Dipendenti letto alle \d\d\.\d\d/.test(c));
  T('X23 ROSSI: Collaboratori «Nessuna scheda» (dati di questo browser)', /Da Collaboratori[\s\S]*Nessuna scheda nei dati di Collaboratori di questo browser/.test(c));
  await scegli(pg, 'VERDI'); c = await pg.innerText('#contratti');
  T('X24 VERDI: due atti di Collaboratori (tipo, qualifica, luogo, date, importo, monte ore, proroga tacita)', /INCARICO INIZIALE/.test(c) && /SCUOLA · CAG · PROVOPOLI/.test(c) && /15\/09\/2026/.test(c) && /€ 20,50 orario/.test(c) && /120/.test(c) && /VARIAZIONE/.test(c) && /proroga tacita fino al 31\/08\/2027/.test(c) && /non determinato/.test(c), c.slice(0, 700));
  T('X25 VERDI: Dipendenti «Nessuna scheda in Dipendenti»', /Nessuna scheda in Dipendenti/.test(c));
  await scegli(pg, 'NERI'); c = await pg.innerText('#contratti');
  T('X26 NERI (segnata Dipendente, scheda non ancora creata in Dipendenti): lo dice', /Segnata «Dipendente», ma in Dipendenti non c'è ancora la sua scheda/.test(c));
  /* ↻ Rileggi: cambia il documento di Dipendenti e rilegge */
  await scegli(pg, 'ROSSI');
  await pg.evaluate(p => __fakefb.seed(p, { 'report-ore-mensile/ADMIN0001': { dipendenti: [{ id: 'dA1', nome: 'ROSSI ANNA', livello: 'D3', oreSett: 25, tipoContratto: 'indeterminato', ana: {} }] } }), FO).catch(e => console.log('   (update fake:', e.message, ')'));
  await pg.click('#btnCtrRil'); await pg.waitForTimeout(700); c = await pg.innerText('#contratti');
  T('X27 «↻ Rileggi» rilegge Dipendenti (livello D3, tempo indeterminato)', /D3/.test(c) && /tempo indeterminato/.test(c), c.slice(0, 300));
  /* scrivere nella scheda non perde il riquadro e non scrive in Dipendenti/Collaboratori */
  await pg.locator('[data-campo="email"]').fill('anna2@prova.it'); await pg.locator('[data-campo="email"]').dispatchEvent('change'); await salva(pg);
  const dopo = await dump(pg);
  T('X28 il riquadro non scrive niente: documento di Dipendenti cambiato solo dalla prova, dati di Collaboratori identici', (await pg.evaluate(() => localStorage.getItem('spazioireos_opoc'))) === opPrima && /D3/.test(JSON.stringify(dopo['report-ore-mensile/ADMIN0001'])) && dopo['anagrafiche/A1'].email === 'anna2@prova.it' && dipPrima !== JSON.stringify(dopo['report-ore-mensile/ADMIN0001']));
  T('X29 nessun errore di pagina', A.E.length === 0, A.E.join(' | '));
  const SWD = await pg.evaluate(() => document.documentElement.scrollWidth);
  if (process.env.FA_PNG) { await scegli(pg, 'VERDI'); await pg.locator('#contratti').scrollIntoViewIfNeeded(); await pg.screenshot({ path: process.env.FA_PNG + '/fa-rev7-contratti-1400.png' });
    await scegli(pg, 'ROSSI'); await pg.locator('#contratti').scrollIntoViewIfNeeded(); await pg.screenshot({ path: process.env.FA_PNG + '/fa-rev7-rossi-1400.png' }); }
  T('X30 a 1400px la pagina non scorre di lato', SWD <= 1400, SWD);
  await A.ctx.close();
  /* senza dati di Collaboratori in questo browser: carica un backup (solo in memoria) */
  { const B = await apri(br, 'anag', 'r7-bk'); await scegli(B.pg, 'VERDI'); let cc = await B.pg.innerText('#contratti');
    T('X31 senza dati di Collaboratori nel browser: lo dice e offre «📂 Carica backup di Collaboratori»', /non sono in questo browser/.test(cc) && (await B.pg.locator('#btnCtrBk').count()) === 1);
    await carica(B.pg, '#btnCtrBk', 'Backup Collaboratori.json', Buffer.from(JSON.stringify({ formato: 'opoc-3', operatori: OPOC })), 'application/json');
    cc = await B.pg.innerText('#contratti');
    T('X32 dal backup: atti mostrati, «backup «…» caricato qui», niente salvato nel browser', /INCARICO INIZIALE/.test(cc) && /backup «Backup Collaboratori\.json» caricato qui/.test(cc) && (await B.pg.evaluate(() => localStorage.getItem('spazioireos_opoc'))) === null && (await B.pg.locator('#btnSalva').isDisabled()));
    B.pg.__dial = []; await carica(B.pg, '#btnCtrBk', 'rotto.json', Buffer.from('{rotto'), 'application/json');
    T('X33 backup rotto: avviso, il riquadro resta quello di prima', /non è un backup di Collaboratori leggibile/.test(B.pg.__dial[0] || '') && /INCARICO INIZIALE/.test(await B.pg.innerText('#contratti')));
    T('X34 nessun errore di pagina', B.E.length === 0, B.E.join(' | ')); await B.ctx.close(); }
  /* telefono */
  { const M = await apri(br, 'anag', 'r7-390', { vp: { width: 390, height: 844 }, opoc: OPOC }); await scegli(M.pg, 'VERDI');
    const sw = await M.pg.evaluate(() => document.documentElement.scrollWidth);
    const piccole = await M.pg.evaluate(() => Array.from(document.querySelectorAll('#contratti *')).filter(e => e.childNodes.length && Array.from(e.childNodes).some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12.5).length);
    T('X35 a 390px: la pagina non scorre di lato (la tabella degli atti scorre nel suo riquadro), niente sotto i 12,5px', sw <= 390 && piccole === 0, sw + ' · piccole ' + piccole);
    if (process.env.FA_PNG) { await M.pg.locator('#contratti').scrollIntoViewIfNeeded(); await M.pg.screenshot({ path: process.env.FA_PNG + '/fa-rev7-390.png' }); }
    T('X36 nessun errore di pagina (390px)', M.E.length === 0, M.E.join(' | ')); await M.ctx.close(); }
  console.log(`\nfa-rev7: ${P} superati, ${F} falliti`);
  await br.close(); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
