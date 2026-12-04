/* Collaudo rev 3 di ANAGRAFICHE (dati INVENTATI): «⬅ Trasferisci da Collaboratori (questo browser)» legge in sola lettura i dati
   di Collaboratori salvati nello stesso browser (Christian, 04/12/2026: «M2 ok»). Confronto con la rev 2 in /anag2/.
   Banco comune 8340 (prepara-comune.sh + bash build.sh). Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev3.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const ana = (c, n, x) => Object.assign({ cognome: c, nome: n }, x || {});
const OPS = [{ name: 'BIANCHI ANNA', sheet: 'BIANCHI', years: {}, anag: ana('BIANCHI', 'ANNA', { cf: 'BNCNNA85M41F205Y', email: 'anna.bianchi@altro.it', atti: [{ qualifica: 'EDUCATORE' }] }) },
  { name: 'NERI PIA', sheet: 'NERI', years: {}, anag: ana('NERI', 'PIA', { cf: 'NREPIA90A41F205Z', luogoNascita: 'PROVOPOLI' }) }];
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: { 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } } } });
async function apri(br, cart, id, ls){
  const ctx = await br.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  await ctx.addInitScript(o => { try { localStorage.removeItem('spazioireos_opoc'); localStorage.removeItem('spazioireos_opoc_belfiore'); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, ls || {});
  const pg = await ctx.newPage(); const E = [], D = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160))); pg.on('dialog', d => { D.push(d.message()); d.accept(); });
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E, D };
}
const db = pg => pg.evaluate(p => { const d = __fakefb.dump(p); const o = {}; Object.keys(d).filter(k => /^anagrafiche\//.test(k)).forEach(k => o[k.slice(12)] = d[k]); return o; }, FO);
const lsOpoc = pg => pg.evaluate(() => localStorage.getItem('spazioireos_opoc') + '|' + localStorage.getItem('spazioireos_opoc_belfiore'));
(async () => {
  const br = await chromium.launch();
  const LS = { spazioireos_opoc: JSON.stringify(OPS), spazioireos_opoc_belfiore: JSON.stringify({ PROVOPOLI: 'Z999' }) };
  { const A = await apri(br, 'anag2', 'r3-v2', LS); T('R00 rev 2: il pulsante «questo browser» non c\'è', (await A.pg.locator('#btnDaColQui').count()) === 0); await A.ctx.close(); }
  const A = await apri(br, 'anag', 'r3', LS); const pg = A.pg;
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  T('R01 targhetta ' + REVF, new RegExp(REVF + ' · ').test(await pg.innerText('.rev')));
  T('R02 pulsante «⬅ Trasferisci da Collaboratori (questo browser)» accanto a quello del backup', /questo browser/.test(await pg.innerText('#btnDaColQui')) && (await pg.locator('#btnDaCol').count()) === 1);
  const prima = await lsOpoc(pg);
  await pg.click('#btnDaColQui'); await pg.waitForSelector('#pianoOk', { timeout: 10000 });
  const piano = await pg.innerText('#modale-corpo');
  T('R03 piano letto da questo browser: 2 persone, 2 schede nuove', /dati di questo browser/.test(piano) && /Ho trovato 2 persone: 2 diventano schede nuove/.test(piano), piano.replace(/\s+/g, ' ').slice(0, 160));
  await pg.click('#pianoOk'); await pg.waitForTimeout(300);
  T('R04 prima del 💾 il database è ancora vuoto', Object.keys(await db(pg)).length === 0);
  await pg.click('#btnSalva'); await pg.waitForTimeout(900);
  const d = await db(pg); const v = Object.values(d); const bi = v.find(a => a.cognome === 'BIANCHI') || {}, ne = v.find(a => a.cognome === 'NERI') || {};
  T('R05 dopo il 💾: 2 schede collaboratori con il legame «col», dati dell\'anagrafica', v.length === 2 && bi.col && bi.legami.col === 'BIANCHI ANNA' && bi.email === 'anna.bianchi@altro.it' && ne.col && ne.luogoNascita === 'PROVOPOLI', JSON.stringify(bi).slice(0, 200));
  T('R06 gli atti restano in Collaboratori', !JSON.stringify(d).includes('EDUCATORE'));
  T('R07 i dati di Collaboratori in questo browser non sono toccati', (await lsOpoc(pg)) === prima);
  T('R08 il codice del comune inventato (Z999) arriva dai dati di Collaboratori', await pg.evaluate(() => belTrova('PROVOPOLI') === 'Z999'));
  await pg.click('#btnDaColQui'); await pg.waitForSelector('#pianoOk', { timeout: 10000 });
  T('R09 ripetendo: 0 nuove, 2 già trasferite', /0 diventano schede nuove, 2 si uniscono/.test(await pg.innerText('#modale-corpo'))); await pg.click('#pianoNo');
  await A.ctx.close();
  /* nessun dato di Collaboratori in questo browser */
  { const B = await apri(br, 'anag', 'r3-vuoto', {}); await B.pg.click('#btnDaColQui'); await B.pg.waitForTimeout(400);
    T('R10 senza dati di Collaboratori: lo dice e rimanda al backup, niente cambia', /non ci sono dati di Collaboratori/.test(B.D[B.D.length - 1] || '') && (await B.pg.locator('#pianoOk').count()) === 0 && Object.keys(await db(B.pg)).length === 0, (B.D[B.D.length - 1] || '').slice(0, 120));
    await B.ctx.close(); }
  /* dati rotti */
  { const B = await apri(br, 'anag', 'r3-rotto', { spazioireos_opoc: '{non json' }); await B.pg.click('#btnDaColQui'); await B.pg.waitForTimeout(400);
    T('R11 dati illeggibili: avviso, niente toccato', /non si leggono/.test(B.D[B.D.length - 1] || '') && (await B.pg.locator('#pianoOk').count()) === 0, (B.D[B.D.length - 1] || '').slice(0, 120));
    const B2 = await apri(br, 'anag', 'r3-strano', { spazioireos_opoc: '[1,2,3]' }); await B2.pg.click('#btnDaColQui'); await B2.pg.waitForTimeout(400);
    T('R12 elenco senza collaboratori ([1,2,3]): avviso, niente toccato', /non contengono l'elenco/.test(B2.D[B2.D.length - 1] || '') && (await B2.pg.locator('#pianoOk').count()) === 0, (B2.D[B2.D.length - 1] || '').slice(0, 120));
    await B.ctx.close(); await B2.ctx.close(); }
  T('R13 nessun errore di pagina', A.E.length === 0, A.E.join(' | '));
  console.log('\nAnagrafiche rev 3: ' + P + ' superati, ' + F + ' falliti');
  await br.close();
})().catch(e => { console.error(e); process.exit(2); });
