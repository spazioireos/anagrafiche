/* V Formule App 04/12/2026. Uso: node collaudo/cf-indip.cjs  (casi inventati);  BACKUPS=<cartella con collaboratori-*.json e dipendenti-*.json> per i dati veri (COLB, DIPB, ANAB = nomi dei file; ANAB facoltativo: archivio di Anagrafiche) (solo conteggi; DETT=1 elenca le anomalie). */
/* CF: ricalcolo INDIPENDENTE (dalla regola del DM 23/12/1976) contro cfCalcola di Anagrafiche e di Collaboratori. Solo dati inventati + dati veri letti in sola lettura. */
const fs=require('fs');
function estrai(src,nomi){const L=src.split('\n');let out='';const fatte={};
  nomi.forEach(n=>{let i=L.findIndex(l=>new RegExp('^\\s*(function '+n+'\\(|var '+n+' *=)').test(l));if(i<0)throw new Error('manca '+n);let s='',d=0,j=i,par=0;
    if(/^\s*var /.test(L[i])&&!/function/.test(L[i])){out+=L[i]+'\n';return}
    do{s+=L[j]+'\n';for(const c of L[j]){if(c==='{')d++;else if(c==='}')d--}j++}while(d>0&&j<L.length);out+=s});return out}
const AN=fs.readFileSync('/home/user/anagrafiche/corpo.js','utf8');
const CO=fs.readFileSync('/home/user/ore-e-importi-collaboratori/index.html','utf8');
function caccia(SRC,start){const L=SRC.split('\n');const need=[start];const seen={};let code='';
  while(need.length){const n=need.pop();if(seen[n])continue;seen[n]=1;let i=L.findIndex(l=>new RegExp('^\\s*(function '+n+'\\(|var '+n+'\\b|const '+n+'\\b)').test(l));if(i<0)continue;let s='',d=0,j=i;do{s+=L[j]+'\n';for(const c of L[j]){if(c==='{'||c==='[')d++;else if(c==='}'||c===']')d--}j++}while(d>0&&j<L.length);code+=s;
    (s.match(/\b[a-zA-Z_][a-zA-Z0-9_]*(?=\()/g)||[]).concat(s.match(/\b[A-Z_]{3,}\b/g)||[]).forEach(x=>{if(!seen[x])need.push(x)})}
  return new Function(code+'\nreturn {cfCalcola:'+start+'};')()}
const appA=caccia(AN,'cfCalcola'), appC=caccia(CO,'cfCalcola');
/* --- indipendente --- */
const VOC='AEIOU';
function pul(s){return String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z]/g,'')}
function cons(s){return [...pul(s)].filter(c=>!VOC.includes(c)).join('')} function voc(s){return [...pul(s)].filter(c=>VOC.includes(c)).join('')}
function cog(s){return (cons(s)+voc(s)+'XXX').slice(0,3)}
function nom(s){const c=cons(s);if(c.length>=4)return c[0]+c[2]+c[3];return (c+voc(s)+'XXX').slice(0,3)}
const MESI='ABCDEHLMPRST';
const DISP=[1,0,5,7,9,13,15,17,19,21,2,4,18,20,11,3,6,8,12,14,16,10,22,25,24,23];
function val(ch,disp){const n=/\d/.test(ch)?+ch:ch.charCodeAt(0)-65;return disp?DISP[n]:n}
function ctrl(p){let t=0;for(let i=0;i<15;i++)t+=val(p[i],i%2===0);return String.fromCharCode(65+t%26)}
function ind(c,n,g,m,a,sx,bel){const p=cog(c)+nom(n)+String(a).slice(2)+MESI[m-1]+String(sx==='F'?g+40:g).padStart(2,'0')+bel;return p+ctrl(p)}
/* casi casuali */
const COG=['ROSSI','BIANCHI','DE LUCA',"D'AMICO",'FÒ','LI','OU','AI','NERI','LO RUSSO','ZÀ','MARTINELLI','XU','EO','BÈ'];
const NOM=['MARIO','ANNA','GIANFRANCO','LUCA','ALBERTO','IO','EA','FRANCESCA','NICOLÒ','ELISA MARIA','KY','BRUNO','DANIELE','ALDO','UGO'];
const BEL=['F205','D286','H501','A001','Z112'];
let n=0,dA=0,dC=0,es=[];
for(let k=0;k<4000;k++){const c=COG[k%COG.length],nm=NOM[(k*7)%NOM.length],a=1930+(k*13)%90,m=1+(k*5)%12,g=1+(k*11)%28,sx=k%2?'F':'M',b=BEL[k%5];
  const dob=String(g).padStart(2,'0')+'/'+String(m).padStart(2,'0')+'/'+a;const e=ind(c,nm,g,m,a,sx,b);n++;
  const ra=appA.cfCalcola(c,nm,dob,sx,b),rc=appC.cfCalcola(c,nm,dob,sx,b);
  if(ra!==e){dA++;if(es.length<6)es.push('A '+c+'|'+nm+'|'+dob+'|'+sx+' atteso '+e+' app '+ra)} if(rc!==e){dC++;if(es.length<12)es.push('C '+c+'|'+nm+'|'+dob+'|'+sx+' atteso '+e+' app '+rc)}}
console.log('casi',n,'differenze Anagrafiche',dA,'differenze Collaboratori',dC);es.forEach(x=>console.log('  ',x));
/* casi noti (calcolati a mano dalla regola) */
console.log('caso noto ROSSI MARIO 01/01/1980 M F205:',appA.cfCalcola('ROSSI','MARIO','01/01/1980','M','F205'),'atteso RSSMRA80A01F205X');
/* dati veri: CF scritto contro CF ricalcolato (solo conteggi, nessun nome) */
function verifica(tit,lista){let tot=0,ok=0,ctrlKo=0,diverso=0,incomp=0;lista.forEach(x=>{const cf=String(x.cf||'').toUpperCase().replace(/\s/g,'');if(!cf){return}tot++;
  if(!/^[A-Z0-9]{16}$/.test(cf)||ctrl(cf.slice(0,15))!==cf[15]){ctrlKo++;return}
  const d=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(x.dob||'').trim());let sx=x.sx;if(!sx&&/^\d\d$/.test(cf.slice(9,11)))sx=(+cf.slice(9,11)>40)?'F':'M';if(!x.cog||!x.nom||!d||!sx){incomp++;return}
  const e=ind(x.cog,x.nom,+d[1],+d[2],+d[3],String(sx).toUpperCase()[0],cf.slice(11,15));if(e===cf)ok++;else diverso++});
  console.log(tit,': CF presenti',tot,'· coincidono col ricalcolo',ok,'· carattere di controllo sbagliato',ctrlKo,'· diversi dal ricalcolo',diverso,'· dati per ricalcolare incompleti',incomp)}
const R=(process.env.BACKUPS||'.')+'/';if(!process.env.BACKUPS){process.exitCode=0}
if(process.env.BACKUPS){const Cdat=JSON.parse(fs.readFileSync(R+(process.env.COLB||'collaboratori-rev26.json'),'utf8'));const ops=Array.isArray(Cdat)?Cdat:(Cdat.operatori||[]);
verifica('Collaboratori (backup)',ops.map(o=>{const a=o.anag||{};return {cf:a.CODICE_FISCALE||a.cf||a.CF,cog:a.COGNOME||a.cognome,nom:a.NOME||a.nome,dob:a.DATA_NASCITA||a.dataNascita||a.nascita,sx:a.SESSO||a.sesso}}));
const D=JSON.parse(fs.readFileSync(R+(process.env.DIPB||'dipendenti-ver210.json'),'utf8'));const st=D.state||D;
if(process.env.ANAB){const An=JSON.parse(fs.readFileSync(R+process.env.ANAB,'utf8'));verifica('Anagrafiche (archivio)',(An.anagrafiche||[]).map(a=>({cf:a.cf,cog:a.cognome,nom:a.nome,dob:a.dataNascita,sx:a.sesso})));}
verifica('Dipendenti (backup)',(st.dipendenti||[]).map(d=>{const a=d.ana||{};return {cf:a.cf||a.codFisc||a.codiceFiscale,cog:a.cognome,nom:a.nome,dob:a.nascitaData||a.dataNascita||a.nascita,sx:a.sesso}}));
if(process.env.DETT){ops.forEach(o=>{const a=o.anag||{};const cf=String(a.cf||'').toUpperCase().replace(/\s/g,'');if(!cf)return;
 if(!/^[A-Z0-9]{16}$/.test(cf)||ctrl(cf.slice(0,15))!==cf[15]){console.log('CONTROLLO',o.name,'· ultima lettera',cf[15],'attesa',/^[A-Z0-9]{15}/.test(cf)?ctrl(cf.slice(0,15)):'?');return}
 const d=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(a.dataNascita||'').trim());const sx=(+cf.slice(9,11)>40)?'F':'M';
 const e=ind(a.cognome,a.nome,+d[1],+d[2],+d[3],sx,cf.slice(11,15));if(e!==cf){const parti=['cognome',0,3,'nome',3,6,'anno',6,8,'mese',8,9,'giorno/sesso',9,11];const qui=[];for(let i=0;i<parti.length;i+=3)if(e.slice(parti[i+1],parti[i+2])!==cf.slice(parti[i+1],parti[i+2]))qui.push(parti[i]+' ('+cf.slice(parti[i+1],parti[i+2])+' scritto, '+e.slice(parti[i+1],parti[i+2])+' dai dati)');console.log('DIVERSO',o.name,'·',qui.join(', ')||'controllo')}})}
}
