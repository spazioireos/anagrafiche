/* Collaudo rev 17 di ANAGRAFICHE (dati INVENTATI): registro delle modifiche (Fase 2, P1) con la libreria comune v2.
   Confronto con la rev 16 in /anag16/. Banco comune 8340.
   Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev17.cjs [porta] */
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
  if (opz.senzaLib) await ctx.route('**/lib/gestionale-v*.js', r => r.abort());   /* dalla rev 18 la libreria è la v3 */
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
const schTesto = pg => pg.evaluate(() => document.getElementById('scheda').innerText.replace(/rev 1[6-9] · \d\d[a-z]{3}\d\d/g, '').replace(/[A-Za-z]+ letto alle \d\d\.\d\d/g, '').replace(/\s+/g, ' '));
(async () => {
  const br = await chromium.launch();
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  const V = await apri(br, 'anag16', 'v16'); const A = await apri(br, 'anag', 'v17'); const pg = A.pg;
  T('G01 targhetta ' + REVF + ' e libreria comune v2 o più nuova', (await pg.innerText('.rev')).indexOf(REVF) >= 0 && /^v[2-9]$/.test(await pg.evaluate(() => window.GSI && GSI.versione)), await pg.innerText('.rev'));   /* dalla rev 18: v3 */
  for (const cg of ['ALFA', 'BETA']){ await sceglie(V.pg, cg); await sceglie(pg, cg); const a = await schTesto(V.pg), b = await schTesto(pg); T('G02 ' + cg + ': scheda uguale alla rev 16', a === b, a.length + ' / ' + b.length); }
  const bot = async p => p.$$eval('button', bs => bs.map(b => b.textContent.trim()).filter(t => t).join('|'));
  T('G03 stessi pulsanti della rev 16', await bot(V.pg) === await bot(pg));
  // 1) modifica e salva
  await sceglie(pg, 'ALFA'); await scrivi(pg, 'luogoRes', 'DESIO'); await scrivi(pg, 'capRes', '20832'); await salva(pg);
  let r = await reg(pg), d1 = await doc(pg, 'anagrafiche/A1');
  T('R01 scheda salvata come prima (DESIO, ver 2)', d1.luogoRes === 'DESIO' && d1.ver === 2, d1.luogoRes + ' ' + d1.ver);
  T('R02 una riga nel registro', r.length === 1, r.length);
  const x = r[0] || {};
  T('R03 riga: app, revisione, azione, persona e codice', x.app === 'Anagrafiche' && x.rev === REVF && x.azione === 'salvataggio scheda' && x.oggetto && x.oggetto.nome === 'ALFA ANNA' && x.oggetto.codice === 'ALF1' && x.oggetto.id === 'A1', JSON.stringify(x.oggetto) + ' ' + x.azione);
  T('R04 chi e quando: amministratore, ora del server', x.uid === 'ADMIN0001' && x.chi === ADMIN && x.quando && typeof x.quando.__ts === 'number', JSON.stringify(x.quando));
  T('R05 campi cambiati per intero, prima → dopo, con le etichette dell\'app', JSON.stringify(x.campi) === JSON.stringify([{ c: 'CAP residenza', p: '20100', d: '20832' }, { c: 'Comune residenza', p: 'MILANO', d: 'DESIO' }]) && x.nCampi === 2, JSON.stringify(x.campi));
  T('R06 niente versione, ore di modifica o campi interni', !JSON.stringify(x.campi).match(/"ver"|modificata|creata/));
  // 2) salvare senza modifiche: niente
  await sceglie(pg, 'ALFA'); await scrivi(pg, 'luogoRes', 'DESIO'); await salva(pg); T('R07 salvare la scheda con gli stessi valori non scrive righe nel registro', (await reg(pg)).length === 1, (await reg(pg)).length);
  // 3) archiviazione
  await sceglie(pg, 'GAMMA'); await pg.click('#btnArch'); await pg.waitForTimeout(300); await salva(pg);
  r = await reg(pg); let y = r[r.length - 1];
  T('R08 archiviazione: azione «archiviazione», campo Archiviata no → sì', r.length === 2 && y.azione === 'archiviazione' && JSON.stringify(y.campi) === JSON.stringify([{ c: 'Archiviata', p: 'no', d: 'sì' }]), y && (y.azione + ' ' + JSON.stringify(y.campi)));
  // 4) nuova scheda
  await pg.click('#btnNuova'); await pg.waitForTimeout(300); await scrivi(pg, 'cognome', 'DELTA'); await scrivi(pg, 'nome', 'DARIO'); await salva(pg);
  r = await reg(pg); y = r[r.length - 1];
  T('R09 nuova persona: azione «nuova scheda», campi scritti da vuoto, codice nuovo', y.azione === 'nuova scheda' && y.campi.some(c => c.c === 'Cognome' && c.p === '' && c.d === 'DELTA') && y.campi.some(c => c.c === 'Codice' && c.d === 'DEL1') && y.oggetto.nome === 'DELTA DARIO' && !y.campi.some(c => c.d === 'no' || c.d === ''), y && JSON.stringify(y.campi).slice(0, 200));
  // 5) account di Fogli ore col nome
  await sceglie(pg, 'ALFA'); await pg.waitForTimeout(800); const pr = await pg.$('#btnFoProp'); if (pr) { await pr.click(); await pg.waitForTimeout(300); } await salva(pg);
  r = await reg(pg); y = r[r.length - 1];
  T('R10 collegamento all\'account di Fogli ore scritto col nome dell\'account', !!pr && y.campi.some(c => c.c === 'Account di Fogli ore' && /ALFA ANNA · alfa@prova\.it \(U1\)/.test(c.d)), y && JSON.stringify(y.campi));
  // 6) registro negato (regole non pubblicate): salvataggio riuscito, riga in attesa, avviso
  const n0 = (await reg(pg)).length;
  await pg.evaluate(() => { __fakefb.deny = [{ coll: 'registro', op: 'write' }]; });
  await sceglie(pg, 'BETA'); await scrivi(pg, 'email', 'beta@prova.it'); await pg.click('#btnSalva');
  const avv = await pg.waitForSelector('text=Registro delle modifiche non scritto', { timeout: 15000 }).then(() => true, () => false);
  T('A01 registro rifiutato: la scheda è salvata lo stesso', (await doc(pg, 'anagrafiche/A2')).email === 'beta@prova.it');
  T('A02 nessuna riga scritta, una in attesa nel browser, e l\'avviso lo dice', (await reg(pg)).length === n0 && await attesa(pg) === 1 && avv, await attesa(pg));
  T('A03 il 💾 non resta acceso e non c\'è il messaggio «NIENTE SALVATO»', await pg.$eval('#btnSalva', b => b.disabled) && !A.D.some(m => /NIENTE SALVATO/.test(m)));
  await pg.evaluate(() => { __fakefb.deny = null; });
  await scrivi(pg, 'indRes', 'VIA ROMA 1'); await salva(pg);
  r = await reg(pg);
  T('A04 al salvataggio dopo: parte anche la riga rimasta in attesa (con la nota) e quella nuova', r.length === n0 + 2 && await attesa(pg) === 0 && r.some(z => /scritta in ritardo/.test(z.nota || '') && z.campi.some(c => c.c === 'Email')), r.length + ' ' + await attesa(pg));
  // 7) salvataggio fallito: nessuna riga
  const n1 = (await reg(pg)).length;
  await pg.evaluate(() => { __fakefb.failWrites = true; }); await scrivi(pg, 'indRes', 'VIA ROMA 2'); await salva(pg);
  T('A05 salvataggio non riuscito: nessuna riga nel registro e nessuna in attesa', (await reg(pg)).length === n1 && await attesa(pg) === 0 && A.D.some(m => /NIENTE SALVATO/.test(m)));
  await pg.evaluate(() => { __fakefb.failWrites = false; }); await salva(pg);
  T('A06 tornata la linea: salvataggio e riga', (await reg(pg)).length === n1 + 1);
  // 8) ripristino da backup
  const bk = { __app: 'Foglio anagrafiche', __schema: 1, __rev: 'rev 16', __creato: '2026-12-20T10:00:00.000Z', anagrafiche: [Object.assign({ id: 'A3' }, DOCS['anagrafiche/A3'])] };
  const fbk = path.join(os.tmpdir(), 'anag-bk-prova.json'); fs.writeFileSync(fbk, JSON.stringify(bk));
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#btnRipr')]); await fc.setFiles(fbk); await pg.waitForTimeout(2500);
  r = await reg(pg); y = r[r.length - 1];
  T('R11 ripristino: riga «ripristino da backup» con la data del backup e quante schede', y && y.azione === 'ripristino da backup' && y.nCampi === 1 && /backup del /.test(y.oggetto.nome) && /1 scheda riscritta/.test(y.nota || ''), y && JSON.stringify(y));
  // 9) senza la libreria: salva come prima, niente registro
  const Z = await apri(br, 'anag', 'v17b', { senzaLib: true });
  await sceglie(Z.pg, 'ALFA'); await scrivi(Z.pg, 'luogoRes', 'MONZA'); await salva(Z.pg);
  T('S01 senza la libreria comune: salva come prima, nessuna riga, nessun errore', (await doc(Z.pg, 'anagrafiche/A1')).luogoRes === 'MONZA' && (await reg(Z.pg)).length === 0 && Z.E.length === 0, Z.E.join(' | '));
  // 10) telefono
  const M = await apri(br, 'anag', 'v17c', { vp: { width: 390, height: 844 } });
  T('S02 390px: nessuno scorrimento laterale', await M.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  T('S03 nessun errore di pagina', A.E.length === 0 && V.E.length === 0 && M.E.length === 0, A.E.join(' | '));
  await br.close();
  console.log('\nAnagrafiche ' + REVF + ': ' + P + ' superati, ' + F + ' falliti'); process.exit(F ? 1 : 0);
})();
