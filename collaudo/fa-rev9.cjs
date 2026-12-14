/* Collaudo rev 9 di ANAGRAFICHE (dati INVENTATI): l'Excel «📊 Excel» nello standard A4 del §10.9 (ExcelJS).
   Confronto con la rev 8 in /anag8/: stesse colonne e stessi valori, A4 orizzontale, una pagina in larghezza, intestazione ripetuta,
   «Pagina N di M», autore Christian, data di nascita vera; il file si rilegge con «⬅ Importa da Excel» senza cambiare niente.
   Banco comune 8340. Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev9.cjs [porta] [cartella-png] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process');
const XLSX = require('/home/user/ore-mensili-dipendenti/collaudo/.strumenti/node_modules/xlsx'); const EJ = require('/home/user/rendicontazione-usoint/collaudo/comune/.strumenti/node_modules/exceljs');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/'; const PNG = process.argv[3] || '';
const OUT = path.join(__dirname, 'out', 'rev9'); fs.mkdirSync(OUT, { recursive: true });
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
const scheda = (x) => { const o = { codice: '', dip: false, col: false, archiviata: false, ver: 1, legami: {}, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda({ codice: 'ROS1', cognome: 'ROSSI', nome: 'ANNA', sesso: 'F', dataNascita: '01/01/1990', luogoNascita: 'PROVOPOLI', email: 'anna@prova.it', indRes: 'VIA UNO 1', capRes: '20100', luogoRes: 'PROVOPOLI', dip: true }),
  'anagrafiche/A2': scheda({ codice: 'VER1', cognome: 'VERDI', nome: 'LUCA', sesso: 'M', dataNascita: '12/05/1988', luogoNascita: 'CITTADELLA', indRes: 'VIA DUE 2', capRes: '20200', luogoRes: 'CITTADELLA', indDom: 'VIA TRE 3', capDom: '20300', luogoDom: 'BORGO', col: true }),
  'anagrafiche/A3': scheda({ cognome: 'NERI', nome: 'PIA', dip: true, col: true, archiviata: true, dataNascita: '29/02/1996' })
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id){
  const ctx = await br.newContext({ viewport: { width: 1400, height: 950 }, acceptDownloads: true });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160)));
  pg.__dial = []; pg.on('dialog', d => { pg.__dial.push(d.message()); d.accept().catch(() => {}); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E };
}
async function scarica(pg, nome){ const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 20000 }).catch(() => null), pg.click('#btnExcel')]); if (!dl) return null; const f = path.join(OUT, nome + ' ' + dl.suggestedFilename()); await dl.saveAs(f); return { f, nome: dl.suggestedFilename() }; }
const gma = d => String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
function valori(f){ const wb = XLSX.readFile(f, { cellDates: true }); const s = [];
  wb.SheetNames.forEach(sn => XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true }).forEach(r => r.forEach(v => { if (v == null || v === '') return; s.push(v instanceof Date ? gma(new Date(Math.floor(v.getTime() / 86400000 + 0.01) * 86400000)) : String(v).trim()); })));
  return s; }
const contiene = (A, B) => { const m = {}; B.forEach(x => m[x] = (m[x] || 0) + 1); const k = []; A.forEach(x => { if (m[x]) m[x]--; else k.push(x); }); return k; };
const dump = pg => pg.evaluate(p => __fakefb.dump(p), FO);
(async () => {
  const br = await chromium.launch();
  const V = await apri(br, 'anag8', 'r9-v8'); const a = await scarica(V.pg, 'anag8'); await V.ctx.close();
  const A = await apri(br, 'anag', 'r9'); const pg = A.pg;
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  T('Z01 targhetta ' + REVF + ' (letta dal file, rev 9 o successiva)', (await pg.innerText('.rev')).indexOf(REVF + ' · ') >= 0 && +REVF.slice(4) >= 9, REVF);
  const b = await scarica(pg, 'anag');
  T('Z02 Excel scaricato con le due versioni, stesso nome salvo la revisione', a && b && a.nome.replace(/rev\d+/, 'r').replace(/\d\d\.\d\d\.xlsx/, '') === b.nome.replace(/rev\d+/, 'r').replace(/\d\d\.\d\d\.xlsx/, ''), (a && a.nome) + ' → ' + (b && b.nome));
  const vA = valori(a.f), vB = valori(b.f), manca = contiene(vA, vB);
  T('Z03 tutte le scritte della rev 8 (titoli delle colonne, valori di ogni scheda) ci sono ancora', manca.length === 0, vA.length + ' scritte; mancano: ' + manca.join(' | '));
  const wb = new EJ.Workbook(); await wb.xlsx.readFile(b.f); const ws = wb.worksheets[0];
  T('Z04 A4 orizzontale, una pagina in larghezza, intestazione ripetuta, «Pagina N di M», autore Christian', wb.worksheets.length === 1 && ws.pageSetup.paperSize === 9 && ws.pageSetup.orientation === 'landscape' && ws.pageSetup.fitToWidth === 1 && !!ws.pageSetup.printTitlesRow && /Pagina &P di &N/.test(ws.headerFooter.oddFooter) && wb.creator === 'Christian', ws.pageSetup.orientation + ' ' + ws.pageSetup.printTitlesRow + ' ' + wb.creator);
  let data = null; ws.eachRow(r => r.eachCell(c => { if (c.value instanceof Date) data = c; }));
  T('Z05 data di nascita = data vera in gg/mm/aa', !!data && data.numFmt === 'dd/mm/yy', data && (data.value.toISOString() + ' ' + data.numFmt));
  let tot = ''; ws.eachRow(r => { const v = r.getCell(1).value; if (typeof v === 'string' && /^TOTALE/.test(v)) tot = v; });
  T('Z06 riga TOTALE con i conteggi', /TOTALE: 3 schede · 2 dipendenti · 2 collaboratori · (0 titolari P.IVA · )?1 archiviate/.test(tot), tot);
  const d = path.join(OUT, 'pdf'); fs.mkdirSync(d, { recursive: true });
  try { cp.execSync('cd ' + JSON.stringify(d) + ' && timeout 120 soffice --headless --convert-to pdf ' + JSON.stringify(b.f) + ' >/dev/null 2>&1'); } catch (e) {}
  const pdf = path.join(d, path.basename(b.f).replace(/\.xlsx$/, '.pdf')); const inf = fs.existsSync(pdf) ? cp.execSync('pdfinfo ' + JSON.stringify(pdf)).toString() : '';
  T('Z07 LibreOffice → PDF in A4, una pagina', /\(A4\)/.test(inf) && /Pages:\s+1\b/.test(inf), (/Pages:\s+\d+/.exec(inf) || [''])[0]);
  if (PNG && fs.existsSync(pdf)) cp.execSync('pdftoppm -png -r 70 -f 1 -l 1 ' + JSON.stringify(pdf) + ' ' + JSON.stringify(path.join(PNG, 'anag9-excel')));
  /* il file si rilegge con «⬅ Importa da Excel»: le persone si riconoscono e niente cambia */
  const prima = JSON.stringify(await dump(pg));
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#btnDaXls')]); await fc.setFiles(b.f); await pg.waitForTimeout(900);
  const mod = await pg.innerText('#modale-corpo').catch(() => '');
  T('Z08 «⬅ Importa da Excel» rilegge il file: foglio «Anagrafiche», 3 persone, nessuna scheda nuova, nessun «da controllare»', /Foglio «Anagrafiche»/.test(mod) && /Ho trovato 3 persone: 0 diventano schede nuove, 3 si uniscono/.test(mod) && !/da controllare:/.test(mod) && !/non riconosciute/.test(mod), mod.slice(0, 500));
  await pg.click('#pianoOk').catch(() => {}); await pg.waitForTimeout(400); await pg.click('#btnSalva').catch(() => {}); await pg.waitForTimeout(900);
  const dopo = await dump(pg); const camp = o => Object.keys(o).filter(k => /^anagrafiche\//.test(k)).sort().map(k => C13.map(c => o[k][c]).join('|') + o[k].dip + o[k].col + o[k].archiviata).join('\n');
  T('Z09 dopo la rilettura (e il 💾) i dati delle schede sono identici', camp(JSON.parse(prima)) === camp(dopo));
  T('Z10 zero errori di pagina', A.E.length === 0, A.E.join(' | '));
  await br.close(); console.log('\n=== fa-rev9: ' + P + ' superati, ' + F + ' falliti ==='); process.exit(F ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
