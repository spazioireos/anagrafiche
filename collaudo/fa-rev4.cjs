/* Collaudo rev 4 di ANAGRAFICHE (dati INVENTATI): al 💾, al ripristino e ai trasferimenti i 13 campi si scrivono senza spazi
   all'inizio e in fondo (Christian, 04/12/2026: «I3 ok»). Confronto con la rev 3 in /anag3/.
   Banco comune 8340 (prepara-comune.sh + bash build.sh). Uso: NODE_PATH=/opt/node-tools/node_modules node fa-rev4.cjs [porta] */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const PORTA = process.argv[2] || '8340'; const BASE = 'http://127.0.0.1:' + PORTA + '/';
const FO = 'spazio-ireos-foglio-ore', ADMIN = 'spazioireos@gmail.com', PWD = 'prova123';
const OUT = path.join(__dirname, 'out'); try { fs.mkdirSync(OUT, { recursive: true }); } catch (e) {}
let P = 0, F = 0; const T = (id, ok, d) => { ok ? P++ : F++; console.log((ok ? '  OK  ' : '  NO  ') + id + (d !== undefined ? '  -> ' + String(d).slice(0, 260) : '')); return ok; };
const C13 = ['cognome', 'nome', 'sesso', 'dataNascita', 'luogoNascita', 'cf', 'email', 'indRes', 'capRes', 'luogoRes', 'indDom', 'capDom', 'luogoDom'];
/* rev 6: una scheda «Dipendente» senza legame si collega da sola all'apertura (e si salva al 💾): qui le schede hanno il legame, come nei dati veri */
const scheda = (id, cod, x) => { const o = { codice: cod, dip: true, col: false, archiviata: false, ver: 1, legami: { dip: 'd' + id }, diff: [], creata: 1, modificata: 1 }; C13.forEach(c => o[c] = ''); return Object.assign(o, x); };
const DOCS = {
  'anagrafiche/A1': scheda('A1', 'PEI1', { cognome: 'PEIRANO', nome: 'GRETA ' }),
  'anagrafiche/A2': scheda('A2', 'MAR1', { cognome: 'MARCONETTI', nome: 'ANGELA', indDom: 'V. GAREGNANO N. 11 ' }),
  'anagrafiche/A3': scheda('A3', 'DEL1', { cognome: 'DEL MASTRO', nome: 'MARIA', indRes: 'V. G. CAROZZI N. 5' })
};
const seme = id => ({ id, [FO]: { reset: true, users: [{ email: ADMIN, password: PWD, uid: 'ADMIN0001' }], docs: Object.assign({ 'users/ADMIN0001': { role: 'admin', name: 'AMMINISTRAZIONE' } }, DOCS) } });
async function apri(br, cart, id){
  const ctx = await br.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.addInitScript(x => { window.__FAKEFB_SEED__ = x; }, seme(id));
  const pg = await ctx.newPage(); const E = []; pg.on('pageerror', e => E.push(e.message.slice(0, 160))); pg.on('dialog', d => d.accept());
  await pg.goto(BASE + cart + '/'); await pg.waitForSelector('#lgMail, #btnSalva', { timeout: 15000 });
  if (await pg.$('#lgMail')) { await pg.fill('#lgMail', ADMIN); await pg.fill('#lgPwd', PWD); await pg.click('#lgOk'); await pg.waitForSelector('#btnSalva', { timeout: 15000 }); }
  await pg.waitForTimeout(500); return { ctx, pg, E };
}
const db = pg => pg.evaluate(p => { const d = __fakefb.dump(p); const o = {}; Object.keys(d).filter(k => /^anagrafiche\//.test(k)).forEach(k => o[k.slice(12)] = d[k]); return o; }, FO);
async function scegli(pg, nome){ await pg.locator('.voce', { hasText: nome }).first().click(); await pg.waitForTimeout(200); }
async function scrivi(pg, campo, v){ const l = pg.locator('[data-campo="' + campo + '"]'); await l.fill(v); await l.dispatchEvent('change'); await pg.waitForTimeout(100); }
async function salva(pg){ await pg.click('#btnSalva'); await pg.waitForTimeout(800); }
(async () => {
  const br = await chromium.launch();
  /* confronto: la rev 3 salva lo spazio */
  { const A = await apri(br, 'anag3', 'r4-v3'); await scegli(A.pg, 'PEIRANO'); await scrivi(A.pg, 'indRes', '  VIA DUE 2  '); await salva(A.pg);
    const d = await db(A.pg); T('R00 rev 3 (confronto): gli spazi all\'inizio e in fondo finiscono nell\'archivio', d.A1.indRes === '  VIA DUE 2  ' && d.A1.nome === 'GRETA ', JSON.stringify([d.A1.nome, d.A1.indRes])); await A.ctx.close(); }
  const A = await apri(br, 'anag', 'r4'); const pg = A.pg;
  const REVF = (fs.readFileSync(path.join(__dirname, '..', 'corpo.js'), 'utf8').match(/var REV = "(rev \d+)"/) || [])[1];
  T('R01 targhetta ' + REVF + ' (letta dal file, rev 4 o successiva)', +String(REVF).replace('rev ', '') >= 4 && new RegExp(REVF + ' · ').test(await pg.innerText('.rev')));
  /* tre giri: modifica con spazi → 💾 → archivio e video senza spazi */
  const giri = [['email', 'greta@esempio.it ', 'greta@esempio.it'], ['indRes', '  VIA DUE 2  ', 'VIA DUE 2'], ['luogoRes', ' MILANO', 'MILANO']];
  for (let i = 0; i < 3; i++) {
    await scegli(pg, 'PEIRANO'); await scrivi(pg, giri[i][0], giri[i][1]); await salva(pg);
    const d = await db(pg); const video = await pg.locator('[data-campo="' + giri[i][0] + '"]').inputValue();
    T('R02.' + (i + 1) + ' «' + giri[i][1] + '» → «' + giri[i][2] + '» nell\'archivio e a video', d.A1[giri[i][0]] === giri[i][2] && video === giri[i][2] && d.A1.nome === 'GRETA', JSON.stringify([d.A1[giri[i][0]], video, d.A1.nome, d.A1.ver]));
  }
  let d = await db(pg);
  T('R03 scheda non toccata: resta com\'era (lo spazio va via al suo prossimo 💾)', d.A2.indDom === 'V. GAREGNANO N. 11 ' && d.A2.ver === 1, JSON.stringify(d.A2.indDom));
  await scegli(pg, 'DEL MASTRO'); await scrivi(pg, 'email', ' maria@esempio.it'); await salva(pg); d = await db(pg);
  T('R04 gli spazi DENTRO restano («DEL MASTRO», «V. G. CAROZZI N. 5»)', d.A3.cognome === 'DEL MASTRO' && d.A3.indRes === 'V. G. CAROZZI N. 5' && d.A3.email === 'maria@esempio.it', JSON.stringify([d.A3.cognome, d.A3.indRes, d.A3.email]));
  await pg.click('#btnNuova'); await scrivi(pg, 'cognome', ' ROSSI '); await scrivi(pg, 'nome', 'MARIO  '); await salva(pg); d = await db(pg);
  const nuova = Object.values(d).filter(a => /ROSSI/.test(a.cognome))[0] || {};
  T('R05 scheda nuova «␣ROSSI␣» «MARIO␣␣» → «ROSSI» «MARIO», codice ROS1', nuova.cognome === 'ROSSI' && nuova.nome === 'MARIO' && nuova.codice === 'ROS1', JSON.stringify([nuova.cognome, nuova.nome, nuova.codice]));
  /* ripristino di un backup con gli spazi */
  const bk = { __app: 'Foglio anagrafiche', __schema: 1, __rev: 'rev 3', __creato: '2026-12-04T19:46:18.177Z', anagrafiche: [Object.assign(scheda('B1', 'VER1', { cognome: 'VERDI ', nome: ' LUCA', email: 'luca@esempio.it ' }), { id: 'B1' })] };
  const fb = path.join(OUT, 'backup-anagrafiche-inventato-r4.json'); fs.writeFileSync(fb, JSON.stringify(bk));
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#btnRipr')]); await fc.setFiles(fb); await pg.waitForTimeout(1500);
  d = await db(pg);
  T('R06 ripristino di un backup con spazi: si scrivono senza', d.B1 && d.B1.cognome === 'VERDI' && d.B1.nome === 'LUCA' && d.B1.email === 'luca@esempio.it', JSON.stringify(d.B1 ? [d.B1.cognome, d.B1.nome, d.B1.email] : null));
  T('R07 zero errori di pagina', A.E.length === 0, A.E.join(' | '));
  await br.close();
  console.log('Anagrafiche rev 4: ' + P + ' superati, ' + F + ' falliti');
})();
