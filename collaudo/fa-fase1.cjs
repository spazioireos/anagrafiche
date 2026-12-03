/* Collaudo Fase 1 del FOGLIO ANAGRAFICHE (dati INVENTATI). Banco comune con finta Firebase:
   bash ../rendicontazione-usoint/collaudo/comune/prepara-comune.sh 8340  +  bash build.sh (copia index.html in .banco/anag/)
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-fase1.cjs [porta] [cartella-png]                                        */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const PNG = process.argv[3] || path.join(__dirname, 'out'); try { fs.mkdirSync(PNG, { recursive: true }); } catch (e) {}
const URL = 'http://127.0.0.1:' + PORTA + '/anag/'; const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const ana = (c, n, x) => Object.assign({ cognome: c, nome: n }, x || {});
const DIP = { version: 4, anni: [2026], dipendenti: [
  { id: 'd1', nome: 'ROSSI MARIO', sigla: 'ROS1', ana: ana('ROSSI', 'MARIO', { cf: 'RSSMRA80A01F205X', email: 'rossi@esempio.it', sesso: 'M', dataNascita: '01/01/1980', luogoNascita: 'MILANO', indRes: 'VIA UNO 1', capRes: '20100', luogoRes: 'MILANO' }) },
  { id: 'd2', nome: 'BIANCHI ANNA', ana: ana('BIANCHI', 'ANNA', { cf: 'BNCNNA85M41F205Y', email: 'anna@esempio.it' }) },
  { id: 'd3', nome: 'VERDI LUCA', ana: {} }   /* anagrafica vuota: il nome si ricava da «COGNOME NOME» */
], dati: {} };
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }, { email: 'rossi@esempio.it', password: PWD, uid: 'W1' }],
  docs: { 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' }, 'users/W1': { role: 'worker', name: 'ROSSI MARIO' }, 'report-ore-mensile/ADMIN0001': DIP } } });
/* backup di Collaboratori inventato: BIANCHI ANNA è anche collaboratrice (stesso CF, email diversa), NERI PIA solo collaboratrice, ROSSI MARIO omonimo con CF diverso */
const COL = { formato: 'opoc-3', versione: 3, creato: '2026-12-01T10:00:00.000Z', operatori: [
  { name: 'BIANCHI ANNA', sheet: 'BIANCHI', years: {}, anag: ana('BIANCHI', 'ANNA', { cf: 'BNCNNA85M41F205Y', email: 'anna.bianchi@altro.it', indDom: 'VIA DUE 2', atti: [{ qualifica: 'EDUCATORE' }] }) },
  { name: 'NERI PIA', sheet: 'NERI', years: {}, anag: ana('NERI', 'PIA', { cf: 'NREPIA90A41F205Z', luogoNascita: 'MILANO' }) },
  { name: 'ROSSI MARIO', sheet: 'ROSSI2', years: {}, anag: ana('ROSSI', 'MARIO', { cf: 'RSSMRA70B02H501K' }) }], belfiore: { 'PROVOPOLI': 'Z999' } };
const fileCol = path.join(PNG, 'backup-collaboratori-inventato.json'); fs.writeFileSync(fileCol, JSON.stringify(COL));
async function apri(br, id, w, sessione){
  const ctx = await br.newContext({ viewport: { width: w || 1400, height: 950 }, acceptDownloads: true });
  const s = seme(id); if (sessione) s[FO].session = { email: sessione, app: '[DEFAULT]' };
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, s);
  const pg = await ctx.newPage(); const E = [], D = []; pg.__risp = [];
  pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.on('dialog', d => { D.push(d.message()); const r = pg.__risp.shift(); if (d.type() === 'prompt') d.accept(r == null ? '' : String(r)); else if (r === false) d.dismiss(); else d.accept(); });
  await pg.goto(URL); return { ctx, pg, E, D };
}
const db = pg => pg.evaluate(p => { const d = __fakefb.dump(p); const o = {}; Object.keys(d).filter(k => /^anagrafiche\//.test(k)).forEach(k => o[k.slice(12)] = d[k]); return o; }, FO);
const perNome = (o, n) => Object.values(o).filter(a => (a.cognome + ' ' + a.nome) === n);
async function entra(pg){ await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); await pg.waitForTimeout(500); }
async function scegli(pg, nome){ await pg.locator('.voce', { hasText: nome }).first().click(); await pg.waitForTimeout(200); }
(async () => {
  const br = await chromium.launch();
  /* 1) accesso: un operatore non entra */
  { const A = await apri(br, 'fa-op', 1400, 'rossi@esempio.it'); await A.pg.waitForTimeout(1500);
    const t = await A.pg.innerText('body'); T('F01 un operatore (non admin) non vede l\'archivio', /Accesso non consentito/.test(t) && (await A.pg.locator('#btnSalva').count()) === 0 && (await A.pg.locator('.voce').count()) === 0, t.slice(0, 100)); await A.ctx.close(); }
  const A = await apri(br, 'fa-1'); const pg = A.pg;
  await entra(pg);
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];   /* si legge dal file: non invecchia */
  T('F02 archivio vuoto letto, targhetta ' + REVF, new RegExp(REVF + ' · ').test(await pg.innerText('.rev')) && (await pg.locator('.voce').count()) === 0);
  /* 2) trasferimento da Dipendenti */
  await pg.click('#btnDaDip'); await pg.waitForSelector('#pianoOk');
  const pianoD = await pg.innerText('#modale-corpo');
  T('F03 piano da Dipendenti: 3 persone, 3 schede nuove', /Ho trovato 3 persone: 3 diventano schede nuove, 0 si uniscono/.test(pianoD), pianoD.slice(0, 200));
  await pg.click('#pianoOk'); await pg.waitForTimeout(300);
  T('F04 prima del 💾 il database è ancora vuoto', Object.keys(await db(pg)).length === 0);
  await pg.click('#btnSalva'); await pg.waitForTimeout(800);
  let d = await db(pg);
  const ro = perNome(d, 'ROSSI MARIO')[0] || {}, ve = perNome(d, 'VERDI LUCA')[0] || {}, bi = perNome(d, 'BIANCHI ANNA')[0] || {};
  T('F05 dopo il 💾: 3 schede nel database, dipendenti, legami e dati', Object.keys(d).length === 3 && ro.dip === true && ro.legami.dip === 'd1' && ro.cf === 'RSSMRA80A01F205X' && ro.email === 'rossi@esempio.it' && ro.indRes === 'VIA UNO 1', JSON.stringify(ro).slice(0, 220));
  T('F06 il codice operatore di Dipendenti (ROS1) è tenuto; gli altri si assegnano (BIA1, VER1)', ro.codice === 'ROS1' && bi.codice === 'BIA1' && ve.codice === 'VER1', [ro.codice, bi.codice, ve.codice].join(','));
  T('F07 nome ricavato da «COGNOME NOME» se l\'anagrafica è vuota', ve.cognome === 'VERDI' && ve.nome === 'LUCA');
  T('F08 identificativo interno = id del documento, ver 1', Object.keys(d).every(k => d[k].id === k && d[k].ver === 1));
  /* ripetere il trasferimento non crea doppioni */
  await pg.click('#btnDaDip'); await pg.waitForSelector('#pianoOk'); const pianoD2 = await pg.innerText('#modale-corpo');
  T('F09 ripetendo il trasferimento: 0 nuove, 3 già trasferite', /0 diventano schede nuove, 3 si uniscono/.test(pianoD2) && /già trasferita/.test(pianoD2)); await pg.click('#pianoNo');
  /* 3) trasferimento da Collaboratori (backup) */
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#btnDaCol')]); await fc.setFiles(fileCol); await pg.waitForSelector('#pianoOk');
  const pianoC = await pg.innerText('#modale-corpo');
  T('F10 piano da Collaboratori: BIANCHI si unisce (stesso CF), NERI nuova, ROSSI omonimo con CF diverso = scheda nuova', /BIANCHI ANNA[\s\S]*si unisce a BIANCHI ANNA[\s\S]*stesso codice fiscale/.test(pianoC) && /NERI PIA[\s\S]*scheda nuova/.test(pianoC) && /RSSMRA70B02H501K[\s\S]*scheda nuova/.test(pianoC), pianoC.slice(0, 400));
  await pg.click('#pianoOk'); await pg.click('#btnSalva'); await pg.waitForTimeout(800); d = await db(pg);
  const bi2 = perNome(d, 'BIANCHI ANNA')[0] || {}, ne = perNome(d, 'NERI PIA')[0] || {}, rossi = perNome(d, 'ROSSI MARIO');
  T('F11 persona in tutte e due le categorie: UNA scheda, D e C, due legami', perNome(d, 'BIANCHI ANNA').length === 1 && bi2.dip && bi2.col && bi2.legami.dip === 'd2' && bi2.legami.col === 'BIANCHI ANNA', JSON.stringify(bi2.legami));
  T('F12 dato diverso NON sostituito: email resta quella di Dipendenti, quella di Collaboratori fra «da controllare»; il campo vuoto (domicilio) si riempie', bi2.email === 'anna@esempio.it' && bi2.indDom === 'VIA DUE 2' && bi2.diff.length === 1 && bi2.diff[0].campo === 'email' && bi2.diff[0].valore === 'anna.bianchi@altro.it', JSON.stringify(bi2.diff));
  T('F13 omonimi con codice fiscale diverso: due schede ROSSI MARIO separate, una D e una C', rossi.length === 2 && rossi.some(a => a.dip && !a.col) && rossi.some(a => a.col && !a.dip), rossi.map(a => a.codice + (a.dip ? 'D' : '') + (a.col ? 'C' : '')).join(','));
  T('F14 solo collaboratrice (NERI): C sì, D no', ne.col === true && ne.dip === false);
  T('F15 i dati gestionali di Collaboratori (atti) NON entrano nell\'archivio', !JSON.stringify(d).includes('EDUCATORE'));
  /* 4) usare il dato da controllare */
  await scegli(pg, 'BIANCHI ANNA'); const box = await pg.innerText('.diff-box');
  T('F16 nella scheda: «Da controllare» con le due email', /anna@esempio\.it[\s\S]*anna\.bianchi@altro\.it/.test(box), box.slice(0, 160));
  await pg.click('[data-diffusa="0"]'); await pg.click('#btnSalva'); await pg.waitForTimeout(700); d = await db(pg);
  T('F17 «Usa quello di Collaboratori» → email nuova salvata, nessun dato da controllare', perNome(d, 'BIANCHI ANNA')[0].email === 'anna.bianchi@altro.it' && perNome(d, 'BIANCHI ANNA')[0].diff.length === 0 && perNome(d, 'BIANCHI ANNA')[0].ver === 3);
  /* 5) nuova persona, CF calcolato, doppione bloccato */
  await pg.click('#btnNuova'); await pg.fill('[data-campo="cognome"]', 'gialli'); await pg.fill('[data-campo="nome"]', 'elena');
  await pg.fill('[data-campo="dataNascita"]', '15/03/1990'); await pg.selectOption('[data-campo="sesso"]', 'F'); await pg.fill('[data-campo="luogoNascita"]', 'milano');
  await pg.locator('[data-campo="luogoNascita"]').dispatchEvent('change'); await pg.waitForTimeout(200);
  await pg.click('#btnCF'); await pg.waitForTimeout(300);
  const cfG = await pg.inputValue('[data-campo="cf"]');
  T('F18 nuova persona: cognome/nome in STAMPATELLO, codice fiscale calcolato e valido', cfG === 'GLLLNE90C55F205' + cfG.slice(15) && cfG.length === 16 && (await pg.inputValue('[data-campo="cognome"]')) === 'GIALLI', cfG);
  await pg.check('[data-cat="col"]'); await pg.click('#btnSalva'); await pg.waitForTimeout(700); d = await db(pg);
  const gi = perNome(d, 'GIALLI ELENA')[0] || {};
  T('F19 salvata: codice GIA1, collaboratrice, nel database', gi.codice === 'GIA1' && gi.col === true && gi.cf === cfG, JSON.stringify({ c: gi.codice, col: gi.col }));
  await pg.click('#btnNuova'); await pg.fill('[data-campo="cognome"]', 'GIALLI'); await pg.fill('[data-campo="nome"]', 'ELENA'); await pg.fill('[data-campo="cf"]', cfG);
  pg.__risp.push(true); await pg.click('#btnSalva'); await pg.waitForTimeout(500); d = await db(pg);
  T('F20 stesso codice fiscale su un\'altra scheda: NON si salva, e lo dice', perNome(d, 'GIALLI ELENA').length === 1 && A.D.some(x => /Non salvo[\s\S]*già di GIALLI ELENA/.test(x)), A.D.length + JSON.stringify(A.D.slice(-2)) + ' n=' + perNome(d, 'GIALLI ELENA').length);
  const av = await pg.innerText('#avvisi');
  T('F21 nella scheda: avviso rosso (CF già di …) e giallo (stesso nome)', /Non si può salvare[\s\S]*già di GIALLI ELENA/.test(av) && /stesso nome/.test(av), av.slice(0, 200));
  pg.__risp.push(true); await pg.click('#btnAnnulla'); await pg.waitForTimeout(300);
  T('F22 annullare una scheda nuova la toglie (mai salvata)', (await pg.locator('.voce', { hasText: 'GIALLI ELENA' }).count()) === 1);
  /* 6) data impossibile */
  await scegli(pg, 'NERI PIA'); await pg.fill('[data-campo="dataNascita"]', '31/02/1990'); await pg.locator('[data-campo="dataNascita"]').dispatchEvent('change'); await pg.waitForTimeout(200);
  pg.__risp.push(true); await pg.click('#btnSalva'); await pg.waitForTimeout(400); d = await db(pg);
  T('F23 data impossibile 31/02/1990: non si salva', perNome(d, 'NERI PIA')[0].dataNascita === '' && /non esiste/.test(A.D[A.D.length - 1]));
  await pg.fill('[data-campo="dataNascita"]', '01/02/1990'); await pg.locator('[data-campo="dataNascita"]').dispatchEvent('change'); await pg.click('#btnSalva'); await pg.waitForTimeout(600); d = await db(pg);
  T('F24 corretta e salvata', perNome(d, 'NERI PIA')[0].dataNascita === '01/02/1990');
  /* 7) archivia: niente cancellato */
  pg.__risp.push(true); await pg.click('#btnArch'); await pg.click('#btnSalva'); await pg.waitForTimeout(600); d = await db(pg);
  T('F25 archiviare non cancella: la scheda resta con archiviata=true', perNome(d, 'NERI PIA').length === 1 && perNome(d, 'NERI PIA')[0].archiviata === true && Object.keys(d).length === 6, Object.keys(d).length);
  await pg.click('[data-filtro="arch"]'); T('F26 filtro «Archiviate» la mostra', (await pg.locator('.voce', { hasText: 'NERI PIA' }).count()) === 1);
  await pg.click('[data-filtro="entr"]'); T('F27 filtro «Tutte e due»: solo BIANCHI ANNA', (await pg.locator('.voce').count()) === 1 && (await pg.locator('.voce').innerText()).includes('BIANCHI'));
  await pg.click('[data-filtro="tutti"]');
  await pg.fill('#cerca', 'bianchi'); await pg.waitForTimeout(150); T('F28 ricerca per cognome (minuscole)', (await pg.locator('.voce').count()) === 1);
  await pg.fill('#cerca', cfG.slice(0, 8)); await pg.waitForTimeout(150); T('F29 ricerca per codice fiscale', (await pg.locator('.voce').count()) === 1); await pg.fill('#cerca', '');
  /* 8) backup e ripristino */
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#btnBackup')]); const fb = path.join(PNG, 'backup.json'); await dl.saveAs(fb);
  const bk = JSON.parse(fs.readFileSync(fb, 'utf8'));
  T('F30 backup: schema 1, 6 schede, nome file secondo la convenzione', bk.__schema === 1 && bk.__app === 'Foglio anagrafiche' && bk.anagrafiche.length === 6 && new RegExp('^Anagrafiche backup - \\d\\d[a-z]{3}\\d\\d - ' + REVF.replace(' ', '') + ' - \\d\\d\\.\\d\\d\\.json$').test(dl.suggestedFilename()), dl.suggestedFilename());
  const fRotto = path.join(PNG, 'rotto.json'); fs.writeFileSync(fRotto, JSON.stringify({ __app: 'Foglio anagrafiche', __schema: 99, anagrafiche: [] }));
  const prima = JSON.stringify(await db(pg));
  const [fr] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#btnRipr')]); await fr.setFiles(fRotto); await pg.waitForTimeout(500);
  T('F31 backup di schema più nuovo rifiutato, archivio intatto', /Backup rifiutato[\s\S]*più nuova/.test(A.D[A.D.length - 1]) && JSON.stringify(await db(pg)) === prima);
  fs.writeFileSync(fRotto, '{non json'); const [fr2] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#btnRipr')]); await fr2.setFiles(fRotto); await pg.waitForTimeout(400);
  T('F32 file non JSON rifiutato', /non è un backup leggibile/.test(A.D[A.D.length - 1]) && JSON.stringify(await db(pg)) === prima);
  /* cambio un dato, poi ripristino il backup: torna com'era */
  await scegli(pg, 'VERDI LUCA'); await pg.fill('[data-campo="email"]', 'nuova@esempio.it'); await pg.click('#btnSalva'); await pg.waitForTimeout(600);
  pg.__risp.push(true, true); const [fr3] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#btnRipr')]); await fr3.setFiles(fb); await pg.waitForTimeout(1500);
  d = await db(pg); T('F33 ripristino di un backup buono: il dato torna quello del backup', perNome(d, 'VERDI LUCA')[0].email === '' && Object.keys(d).length === 6);
  /* 9) Excel */
  const [dx] = await Promise.all([pg.waitForEvent('download'), pg.click('#btnExcel')]);
  T('F34 Excel scaricato col nome giusto', new RegExp('^Anagrafiche - \\d\\d[a-z]{3}\\d\\d - ' + REVF.replace(' ', '') + ' - \\d\\d\\.\\d\\d\\.xlsx$').test(dx.suggestedFilename()), dx.suggestedFilename());
  /* 10) due schede del browser: la seconda che salva lo sa */
  const B = await apri(br, 'fa-1b'); await B.pg.evaluate(() => {});
  /* stessa finta Firebase solo nella stessa pagina: simulo l'altro salvataggio scrivendo direttamente ver+1 */
  await scegli(pg, 'VERDI LUCA'); await pg.fill('[data-campo="email"]', 'mia@esempio.it');
  await pg.evaluate(p => { const k = Object.keys(__fakefb.dump(p)).find(x => /^anagrafiche\//.test(x) && __fakefb.dump(p)[x].cognome === 'VERDI'); const v = __fakefb.dump(p)[k]; __fakefb.seed(p, { [k]: Object.assign({}, v, { email: 'altro@esempio.it', ver: (v.ver || 0) + 1 }) }); }, FO);
  pg.__risp.push(false); await pg.click('#btnSalva'); await pg.waitForTimeout(600); d = await db(pg);
  T('F35 salvata altrove nel frattempo: avvisa; annullando NON sovrascrive', /salvate da un'altra parte/.test(A.D[A.D.length - 1]) && perNome(d, 'VERDI LUCA')[0].email === 'altro@esempio.it');
  pg.__risp.push(true); await pg.click('#btnSalva'); await pg.waitForTimeout(600); d = await db(pg);
  T('F36 confermando, salva la sua', perNome(d, 'VERDI LUCA')[0].email === 'mia@esempio.it'); await B.ctx.close();
  /* 11) linea caduta: niente bugie */
  await pg.fill('[data-campo="email"]', 'caduta@esempio.it'); await pg.evaluate(() => { window.__fakefsFail = true; window.__fakefb.failWrites = true; });
  await pg.click('#btnSalva'); await pg.waitForTimeout(1500);
  const msg = A.D[A.D.length - 1]; await pg.evaluate(() => { window.__fakefsFail = false; window.__fakefb.failWrites = false; });
  T('F37 scrittura caduta: «NIENTE SALVATO», la modifica resta a video', /NIENTE SALVATO/.test(msg) && (await pg.inputValue('[data-campo="email"]')) === 'caduta@esempio.it' && perNome(await db(pg), 'VERDI LUCA')[0].email === 'mia@esempio.it', msg.slice(0, 120));
  /* 12) grafica */
  for (const w of [1400, 390]){
    await pg.setViewportSize({ width: w, height: 900 }); await scegli(pg, 'BIANCHI ANNA'); await pg.waitForTimeout(300);
    const m = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth,
      piccole: [...document.querySelectorAll('body *')].filter(x => x.offsetParent && [...x.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(x).fontSize) < 12.5 && !x.closest('.rev')).length,
      gialle: [...document.querySelectorAll('.grp input,.grp select')].every(i => getComputedStyle(i).backgroundColor === 'rgb(255, 253, 231)') }));
    T('F38-' + w + ' grafica: niente scorrimento laterale, niente sotto 12,5px, caselle gialle', m.sw <= m.iw && m.piccole === 0 && m.gialle, JSON.stringify(m));
    await pg.screenshot({ path: path.join(PNG, 'foglio-' + w + '.png'), fullPage: w < 900 });
  }
  T('F39 nessun errore di pagina', A.E.length === 0, A.E.join(' | '));
  await A.ctx.close(); await br.close();
  console.log('\nFoglio anagrafiche Fase 1: ' + P + ' superati, ' + F + ' falliti');
})().catch(e => { console.error('ERRORE SCRIPT', e); process.exit(1); });
