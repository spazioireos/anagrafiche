/* ============================================================================================
   FOGLIO ANAGRAFICHE — archivio unico delle anagrafiche di dipendenti e collaboratori.
   Christian, 03/12/2026: «un unico archivio anagrafico centrale … fonte primaria e unica dei dati
   anagrafici» → «1b, 2a, 3 Nu* per la Fase 1».
   Dati: Firebase progetto spazio-ireos-foglio-ore, collection «anagrafiche», un documento per
   persona, doc-id = identificativo interno che non cambia mai. Legge e scrive SOLO l'amministrazione
   (regole: regole-firestore/regole-03dic26.rules nel repository di Fogli ore).
   ⚠️ Nel file NON c'è nessun dato personale: tutto arriva da Firebase dopo l'accesso.
   ⚠️ Mai salvataggio automatico: si scrive solo col 💾.
   ============================================================================================ */
var REV = "rev 17";
var REV_DATA = "25dic26";
/* rev 14 (23/12/2026, Fase 0, F1; Christian: «Nu*» sul piano): con la libreria comune v1 gli errori di pagina e del database finiscono nel registro
   degli errori del browser («spazioireos_errori», ultimi 50, senza dati delle persone). Senza la libreria tutto funziona come prima. */
if (window.GSI && GSI.errori) { GSI.errori.avvia("Anagrafiche", REV); }
var SCHEMA = 1;
var COLL = "anagrafiche";
var ADMIN_MAIL = "spazioireos@gmail.com";
var LS_BEL = "spazioireos_anag_belfiore";   /* codici catastali aggiunti a mano (fuori dai dati) */

/* i 13 campi anagrafici: stessi nomi interni nelle app Dipendenti e Collaboratori */
var CAMPI = [
  ["cognome", "Cognome", "nome"], ["nome", "Nome", "nome"], ["sesso", "Sesso", "sesso"],
  ["dataNascita", "Data di nascita (gg/mm/aaaa)", "data"], ["luogoNascita", "Luogo di nascita", "maiu"],
  ["cf", "Codice fiscale", "cf"], ["email", "Email", "email"],
  ["indRes", "Indirizzo residenza", "testo"], ["capRes", "CAP residenza", "cap"], ["luogoRes", "Comune residenza", "maiu"],
  ["indDom", "Indirizzo domicilio", "testo"], ["capDom", "CAP domicilio", "cap"], ["luogoDom", "Comune domicilio", "maiu"]
];
var GRUPPI = [["Dati anagrafici", ["cognome", "nome", "sesso", "dataNascita", "luogoNascita", "cf", "email"]],
              ["Residenza", ["indRes", "capRes", "luogoRes"]], ["Domicilio", ["indDom", "capDom", "luogoDom"]]];
/* rev 10 (14/12/2026, Christian: sezione «Titolari di partita IVA» → «Da Anagrafiche», «Nu*»): spunta «Titolare P.IVA» (campo piva)
   e tre campi in più, letti dalla webapp Titolari P.IVA. NON stanno in CAMPI: i 13 campi restano quelli che leggono Dipendenti e Collaboratori. */
var CAMPI_PIVA = [["partitaIva", "Partita IVA", "piva"], ["ragSoc", "Ragione sociale (se c'è)", "maiu"], ["pec", "PEC", "email"]];
function etichetta(k){ var L = CAMPI.concat(CAMPI_PIVA); for (var i = 0; i < L.length; i++) if (L[i][0] === k) return L[i][1]; return k; }
function tipoDi(k){ var L = CAMPI.concat(CAMPI_PIVA); for (var i = 0; i < L.length; i++) if (L[i][0] === k) return L[i][2]; return "testo"; }
/* partita IVA italiana: 11 cifre, l'ultima di controllo */
function pivaValida(s){
  s = String(s == null ? "" : s); if (!/^\d{11}$/.test(s)) return false;
  var t = 0; for (var i = 0; i < 10; i++){ var d = +s.charAt(i); if (i % 2){ d *= 2; if (d > 9) d -= 9; } t += d; }
  return (10 - t % 10) % 10 === +s.charAt(10);
}

/* ===== stato ===== */
var S = {
  utente: null, schede: {}, orig: {}, sporche: {}, sel: null, cerca: "", filtro: "tutti",
  caricato: false, errore: "", salvando: false,
  contr: { dip: null, dipErr: "", dipStato: "", dipLetto: 0, colBk: null, colBkNome: "" },   /* rev 7: contratti, solo in memoria */
  fo: { utenti: null, stato: "", err: "", errAt: 0, letto: 0 }   /* rev 16: account di Fogli ore, solo in memoria */
};

/* ===== utilità ===== */
function esc(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
function senzaAccenti(s){ var t = String(s == null ? "" : s); try { t = t.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e){} return t; }
/* chiave del nome: maiuscole, niente accenti, l'apostrofo in fine di parola non conta (come Dipendenti ver149) */
function chiaveNome(cognome, nome){
  return senzaAccenti(String(cognome || "") + " " + String(nome || "")).toUpperCase().replace(/'(\s|$)/g, "$1").replace(/[^A-Z' ]/g, " ").replace(/\s+/g, " ").trim();
}
function normCF(s){ return String(s == null ? "" : s).toUpperCase().replace(/\s/g, ""); }
function nomeIntero(a){ return (String(a.cognome || "") + " " + String(a.nome || "")).trim(); }
function pad2(n){ return (n < 10 ? "0" : "") + n; }
function oraRoma(){
  var d = new Date(), o = {};
  try { new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(d).forEach(function(p){ o[p.type] = p.value; }); }
  catch (e){ o = { day: pad2(d.getDate()), month: pad2(d.getMonth() + 1), year: String(d.getFullYear()).slice(2), hour: pad2(d.getHours()), minute: pad2(d.getMinutes()) }; }
  return o;
}
var MESI_FILE = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
function nomeFile(desc, ext){ var o = oraRoma(); return desc + " - " + o.day + MESI_FILE[parseInt(o.month, 10) - 1] + o.year + " - " + REV.replace(" ", "") + " - " + o.hour + "." + o.minute + "." + ext; }
function quando(ms){ if (!ms) return ""; var d = new Date(ms); return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear() + " alle " + pad2(d.getHours()) + "." + pad2(d.getMinutes()); }
function dataParti(s){
  var m = String(s == null ? "" : s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return { g: parseInt(m[1], 10), m: parseInt(m[2], 10), a: parseInt(m[3], 10) };
}
function dataValida(s){
  var p = dataParti(s); if (!p) return false;
  if (p.m < 1 || p.m > 12 || p.g < 1) return false;
  var ult = new Date(p.a, p.m, 0).getDate();
  return p.g <= ult && p.a >= 1900 && p.a <= 2100;
}
function nuovoId(){ return "A" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(); }
function toast(msg, colore){
  var t = document.getElementById("toast"); t.textContent = msg; t.style.background = colore || "#1f4e82";
  t.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(function(){ t.classList.remove("on"); }, 4200);
}
function scheda(id){ return S.schede[id]; }
function elenco(){ return Object.keys(S.schede).map(function(k){ return S.schede[k]; }); }

/* ===== codice fiscale (stesse funzioni dell'app Collaboratori) ===== */
/*@@BELFIORE@@*/
function cfPulisci(s){
  s = String(s === null || s === undefined ? "" : s).toUpperCase();
  var map = { "À": "A", "Á": "A", "È": "E", "É": "E", "Ì": "I", "Í": "I", "Ò": "O", "Ó": "O", "Ù": "U", "Ú": "U" };
  var out = ""; for (var i = 0; i < s.length; i++){ var c = s.charAt(i); if (map[c]) c = map[c]; if (c >= "A" && c <= "Z") out += c; }
  return out;
}
function cfCons(s){ return s.replace(/[AEIOU]/g, ""); }
function cfVoc(s){ return s.replace(/[^AEIOU]/g, ""); }
function cfCognome(s){ var c = cfPulisci(s); return (cfCons(c) + cfVoc(c) + "XXX").substr(0, 3); }
function cfNome(s){ var c = cfPulisci(s); var k = cfCons(c); if (k.length >= 4) return k.charAt(0) + k.charAt(2) + k.charAt(3); return (k + cfVoc(c) + "XXX").substr(0, 3); }
var CF_MESI = ["A", "B", "C", "D", "E", "H", "L", "M", "P", "R", "S", "T"];
function cfData(dob, sesso){
  var p = dataParti(dob); if (!p || !dataValida(dob)) return null;
  var gg = p.g; if (String(sesso).toUpperCase() === "F") gg += 40;
  return String(p.a).substr(2) + CF_MESI[p.m - 1] + (gg < 10 ? "0" + gg : "" + gg);
}
var CF_PARI = { "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "A": 0, "B": 1, "C": 2, "D": 3, "E": 4, "F": 5, "G": 6, "H": 7, "I": 8, "J": 9, "K": 10, "L": 11, "M": 12, "N": 13, "O": 14, "P": 15, "Q": 16, "R": 17, "S": 18, "T": 19, "U": 20, "V": 21, "W": 22, "X": 23, "Y": 24, "Z": 25 };
var CF_DISP = { "0": 1, "1": 0, "2": 5, "3": 7, "4": 9, "5": 13, "6": 15, "7": 17, "8": 19, "9": 21, "A": 1, "B": 0, "C": 5, "D": 7, "E": 9, "F": 13, "G": 15, "H": 17, "I": 19, "J": 21, "K": 2, "L": 4, "M": 18, "N": 20, "O": 11, "P": 3, "Q": 6, "R": 8, "S": 12, "T": 14, "U": 16, "V": 10, "W": 22, "X": 25, "Y": 24, "Z": 23 };
function cfControllo(p15){ if (!p15 || p15.length !== 15) return ""; var t = 0; for (var i = 0; i < 15; i++){ var ch = p15.charAt(i); t += ((i + 1) % 2 === 1) ? CF_DISP[ch] : CF_PARI[ch]; } return "ABCDEFGHIJKLMNOPQRSTUVWXYZ".charAt(t % 26); }
function cfValido(cf){ cf = normCF(cf); if (!/^[A-Z0-9]{16}$/.test(cf)) return false; return cfControllo(cf.substr(0, 15)) === cf.charAt(15); }
function cfNormComune(s){ var c = String(s == null ? "" : s).toUpperCase(); c = c.split("/")[0]; c = c.replace(/[^A-Z' ]/g, " ").replace(/\s+/g, " "); return c.replace(/^\s+|\s+$/g, ""); }
function belExtra(){ try { var s = localStorage.getItem(LS_BEL); return s ? JSON.parse(s) : {}; } catch (e){ return {}; } }
function belSalva(k, v){ try { var o = belExtra(); o[k] = v; localStorage.setItem(LS_BEL, JSON.stringify(o)); return true; } catch (e){ return false; } }
function belTrova(luogo){ var k = cfNormComune(luogo); if (!k) return null; if (BELFIORE[k]) return BELFIORE[k]; var ex = belExtra(); return ex[k] || null; }
function cfCalcola(cognome, nome, dob, sesso, bel){
  var a = cfCognome(cognome), b = cfNome(nome), d = cfData(dob, sesso);
  if (!a || !b || !d || !bel) return null;
  var p = a + b + d + String(bel).toUpperCase(); if (p.length !== 15) return null;
  return p + cfControllo(p);
}

/* ===== codice operatore: 3 lettere del cognome + una cifra (come Dipendenti ver157), mai ricalcolato ===== */
function codiceBase(cognome){ return senzaAccenti(cognome).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3); }
function codiceNuovo(cognome, escludiId){
  var b = codiceBase(cognome); if (!b) return "";
  var usati = {}; elenco().forEach(function(a){ if (a.id !== escludiId && a.codice) usati[a.codice] = 1; });
  var n = 1; while (usati[b + n] && n < 999) n++;
  return b + n;
}

/* ===== controlli sulla scheda ===== */
function doppioniCF(a){
  var cf = normCF(a.cf); if (!cf) return [];
  return elenco().filter(function(x){ return x.id !== a.id && normCF(x.cf) === cf; });
}
function omonimi(a){
  var k = chiaveNome(a.cognome, a.nome); if (!k) return [];
  return elenco().filter(function(x){ return x.id !== a.id && chiaveNome(x.cognome, x.nome) === k; });
}
function problemi(a){
  var p = [];
  if (!String(a.cognome || "").trim()) p.push("manca il cognome");
  if (!String(a.nome || "").trim()) p.push("manca il nome");
  if (a.dataNascita && !dataValida(a.dataNascita)) p.push("la data di nascita «" + a.dataNascita + "» non esiste o non è nel formato gg/mm/aaaa");
  var dop = doppioniCF(a);
  if (dop.length) p.push("il codice fiscale " + normCF(a.cf) + " è già di " + dop.map(nomeIntero).join(", "));
  var foDop = foDoppi(a);   /* rev 16 */
  if (foDop.length) p.push("l'account di Fogli ore scelto è già collegato a " + foDop.map(function(x){ return nomeIntero(x) || x.id; }).join(", "));
  return p;
}
function avvisi(a){
  var w = [];
  if (a.cf && !cfValido(a.cf)) w.push("il codice fiscale non torna (lettera di controllo o lunghezza)");
  if (!a.dip && !a.col && !a.piva) w.push("non è segnata né come dipendente, né come collaboratore, né come titolare di partita IVA: nessuna app la vedrà");
  if (a.piva && !a.partitaIva) w.push("è segnata «Titolare P.IVA» ma manca la partita IVA");
  if (a.partitaIva && !pivaValida(a.partitaIva)) w.push("la partita IVA non torna (servono 11 cifre e l'ultima di controllo deve tornare)");
  if (a.partitaIva){ var dpv = elenco().filter(function(x){ return x.id !== a.id && x.partitaIva === a.partitaIva; }); if (dpv.length) w.push("la partita IVA " + a.partitaIva + " è anche di " + dpv.map(nomeIntero).join(", ")); }
  var om = omonimi(a);
  if (om.length) w.push("c'è già un'altra persona con lo stesso nome (" + om.map(function(x){ return x.codice || x.id; }).join(", ") + "): controlla che non sia la stessa");
  if (a.capRes && !/^\d{5}$/.test(String(a.capRes).trim())) w.push("il CAP di residenza non è di 5 cifre");
  if (a.capDom && !/^\d{5}$/.test(String(a.capDom).trim())) w.push("il CAP di domicilio non è di 5 cifre");
  if (a.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(a.email).trim())) w.push("l'email non sembra scritta bene");
  return w;
}

/* ===== Firebase ===== */
/*@@FIREBASE@@*/
var fbOk = typeof firebase !== "undefined" && firebaseConfig.projectId && firebaseConfig.apiKey;
var auth = null, db = null;
if (fbOk){ firebase.initializeApp(firebaseConfig); auth = firebase.auth(); db = firebase.firestore(); }

function erroreTesto(e){
  if (window.GSI && GSI.errori) { GSI.errori.registra("database", ((e && e.code) ? e.code + ": " : "") + ((e && e.message) || ""), ""); }
  var c = (e && e.code) || "", m = String((e && e.message) || "");
  if (/permission/i.test(c) || /permission/i.test(m)) return "il database ha negato il permesso (le regole nuove sono pubblicate in console?)";
  if (/unavailable|deadline|offline/i.test(c + " " + m)) return "non c'è collegamento: riprova quando torna la linea";
  return "errore: " + (m || c || "sconosciuto");
}
/* rev 4 (04/12/2026, Christian: «I3 ok»): i 13 campi si scrivono senza spazi all'inizio e in fondo («GRETA » → «GRETA»),
   così gli abbinamenti per nome nelle altre app non falliscono per uno spazio. Vale per il 💾, il ripristino e i trasferimenti. */
function senzaSpazi(v){ return String(v == null ? "" : v).trim(); }
function pulisciPerSalvare(a){
  var o = { id: a.id, codice: a.codice || "", dip: !!a.dip, col: !!a.col, piva: !!a.piva, archiviata: !!a.archiviata, ver: a.ver || 0, legami: a.legami || {}, diff: a.diff || [] };
  CAMPI.forEach(function(c){ o[c[0]] = senzaSpazi(a[c[0]]); });
  CAMPI_PIVA.forEach(function(c){ o[c[0]] = senzaSpazi(a[c[0]]); });   /* rev 10 */
  o.creata = a.creata || Date.now(); o.modificata = a.modificata || Date.now();
  return JSON.parse(JSON.stringify(o));
}
function carica(){
  S.errore = ""; render();
  return db.collection(COLL).get().then(function(qs){
    var sch = {};
    qs.forEach(function(d){ var x = d.data() || {}; x.id = d.id; sch[d.id] = x; });
    S.schede = sch; S.orig = JSON.parse(JSON.stringify(sch)); S.sporche = {}; S.caricato = true;
    if (S.sel && !S.schede[S.sel]) S.sel = null;
    /* rev 6: le schede segnate Collaboratore/Dipendente rimaste senza legame lo ricevono adesso (si scrive col 💾) */
    var nLeg = 0; elenco().forEach(function(a){ if (legaDaSola(a, null)){ S.sporche[a.id] = 1; nLeg++; } });
    render();
    if (nLeg) toast(nLeg + (nLeg === 1 ? " scheda segnata Collaboratore o Dipendente è stata collegata" : " schede segnate Collaboratore o Dipendente sono state collegate") + " alla sua app: premi 💾 Salva, poi creala in Collaboratori o in Dipendenti con «+ Crea scheda».", "#b45309");
  }).catch(function(e){ S.errore = "Non sono riuscito a leggere l'archivio: " + erroreTesto(e) + "."; S.caricato = false; render(); });
}

/* rev 6 (05/12/2026, Christian: «preparA le due modifiche del punto 3 per Collaboratori» e «la stessa cosa anche per Dipendenti»):
   una scheda segnata «Collaboratore» o «Dipendente» senza legame con l'app riceve il legame da sola, cosi' l'app puo' proporla
   «da creare» e, creata, la ritrova: Collaboratori col nome («COGNOME NOME», la chiave che usa), Dipendenti con l'identificativo
   interno della scheda (Dipendenti crea il dipendente con quell'id). Il legame non si toglie piu' da solo (neanche togliendo la spunta).
   Due schede col legame-nome uguale non si possono collegare a Collaboratori: la seconda resta senza e lo si dice. */
function legaDaSola(a, avvisi){
  if (!a || a.archiviata) return false;
  var cambia = false; a.legami = a.legami || {};
  if (a.dip && !a.legami.dip){ a.legami.dip = a.id; cambia = true; }
  if (a.col && !a.legami.col){
    var k = nomeIntero(a);
    if (k){
      var gia = elenco().filter(function(x){ return x.id !== a.id && x.legami && x.legami.col === k; })[0];
      if (gia){ if (avvisi) avvisi.push("«" + k + "»: c'è già un'altra scheda collegata a Collaboratori con questo nome; questa resta senza collegamento (distingui i nomi)."); }
      else { a.legami.col = k; cambia = true; }
    }
  }
  return cambia;
}
/* 💾 Salva: scrive SOLO le schede cambiate. Prima di scrivere rilegge ognuna: se nel frattempo un altro
   computer o un'altra scheda del browser l'ha salvata (ver diverso), lo dice e chiede. */
function salva(){
  if (S.salvando) return;
  var ids = Object.keys(S.sporche); if (!ids.length){ toast("Niente da salvare."); return; }
  ids.forEach(function(id){ var a = S.schede[id]; CAMPI.forEach(function(c){ if (a[c[0]] != null) a[c[0]] = senzaSpazi(a[c[0]]); }); });   /* rev 4: anche a video */
  var avvLeg = []; ids.forEach(function(id){ legaDaSola(S.schede[id], avvLeg); });   /* rev 6 */
  if (avvLeg.length) window.alert("⚠️ " + avvLeg.join("\n⚠️ "));
  var bloccanti = [];
  ids.forEach(function(id){ var a = S.schede[id]; var p = problemi(a); if (p.length) bloccanti.push((nomeIntero(a) || "(senza nome)") + ": " + p.join("; ")); });
  if (bloccanti.length){ window.alert("⚠️ Non salvo: prima sistema queste schede.\n\n• " + bloccanti.join("\n• ")); return; }
  S.salvando = true; render();
  Promise.all(ids.map(function(id){ return db.collection(COLL).doc(id).get().then(function(d){ return { id: id, ver: d.exists ? ((d.data() || {}).ver || 0) : null }; }); }))
  .then(function(letti){
    var cambiate = letti.filter(function(l){
      var mio = S.orig[l.id] ? (S.orig[l.id].ver || 0) : null;
      return l.ver !== mio;
    });
    if (cambiate.length && !window.confirm("⚠️ Queste schede sono state salvate da un'altra parte (un altro computer o un'altra scheda del browser) dopo che le hai aperte:\n\n• "
        + cambiate.map(function(l){ return nomeIntero(S.schede[l.id]) || l.id; }).join("\n• ")
        + "\n\nSe salvi adesso, le tue versioni sostituiscono quelle. Per tenerle: annulla, fai un 📥 Backup, poi ricarica la pagina.\n\nSalvo lo stesso?")){
      throw { annullato: true };
    }
    var b = db.batch(), ora = Date.now();
    ids.forEach(function(id){
      var a = S.schede[id];
      a.ver = (letti.filter(function(l){ return l.id === id; })[0].ver || 0) + 1;
      a.modificata = ora; if (!a.creata) a.creata = ora;
      if (!a.codice && a.cognome) a.codice = codiceNuovo(a.cognome, a.id);
      b.set(db.collection(COLL).doc(id), pulisciPerSalvare(a));
    });
    return attesaMax(b.commit(), 10000).then(function(){
      var righeReg = regOn() ? ids.map(function(id){ return regRiga(S.orig[id] || null, S.schede[id]); }) : [];   /* rev 17 */
      ids.forEach(function(id){ S.orig[id] = JSON.parse(JSON.stringify(S.schede[id])); });
      S.sporche = {}; S.salvando = false; render();
      toast("✓ Salvate nell'archivio " + ids.length + (ids.length === 1 ? " scheda." : " schede."), "#15803d");
      regScrivi(righeReg);   /* rev 17: dopo il salvataggio, mai prima */
    });
  }).catch(function(e){
    S.salvando = false;
    if (e && e.annullato){ render(); return; }
    ids.forEach(function(id){ if (S.orig[id]) S.schede[id].ver = S.orig[id].ver; });
    render();
    if (e && e.scaduto && window.GSI && GSI.errori) { GSI.errori.registra("salvataggio", "il database non ha risposto entro 10 secondi", ""); }
    window.alert("⚠️ NIENTE SALVATO: " + (e && e.scaduto ? "il database non ha risposto entro 10 secondi (linea caduta?)" : erroreTesto(e)) + ".\n\nLe modifiche sono ancora qui a video: non chiudere la pagina e riprova col 💾.");
  });
}
/* rev 17 (25/12/2026, Fase 2, P1; Christian: «Si. Si. Browser. Per intero. Si»): REGISTRO DELLE MODIFICHE.
   Dopo ogni 💾 riuscito, una riga per scheda cambiata nella collection «registro» (solo aggiunta, ora del server; libreria comune v2):
   chi, quando, che cosa (persona e codice), i campi cambiati col valore di prima e di dopo, per intero. Il registro si scrive DOPO il
   salvataggio e non lo blocca mai: se non si scrive, la riga resta in attesa in questo browser e parte al salvataggio dopo.
   Senza la libreria v2 l'app salva come prima. */
var COLL_REG = "registro", DEST_REG = "esterni";
var REG_ETICH = (function(){ var o = { codice: "Codice", dip: "Dipendente", col: "Collaboratore", piva: "Titolare P.IVA", archiviata: "Archiviata",
  "legami.dip": "Collegamento a Dipendenti", "legami.col": "Collegamento a Collaboratori", "legami.fo": "Account di Fogli ore" };
  CAMPI.concat(CAMPI_PIVA).forEach(function(c){ o[c[0]] = c[1]; }); return o; })();
function regOn(){ return !!(window.GSI && GSI.registro && db && S.utente); }
function regDati(a){   /* la scheda come si salva, con l'account di Fogli ore scritto col suo nome quando si conosce */
  if (!a) return null;
  var o = pulisciPerSalvare(a), u = o.legami && o.legami.fo;
  if (u && foEtich(u)) o.legami.fo = foEtich(u) + " (" + u + ")";
  return o;
}
function regRiga(prima, dopo){
  var campi = GSI.registro.differenze(prima ? regDati(prima) : null, regDati(dopo), { etichette: REG_ETICH, ignora: ["id", "ver", "creata", "modificata", "diff"] });
  if (!prima) campi = campi.filter(function(c){ return c.d !== "" && c.d !== "no"; });   /* scheda nuova: solo ciò che è stato scritto */
  if (!campi.length) return null;
  var az = !prima ? "nuova scheda" : (!!prima.archiviata !== !!dopo.archiviata ? (dopo.archiviata ? "archiviazione" : "riattivazione") : "salvataggio scheda");
  return { app: "Anagrafiche", rev: REV, azione: az, oggetto: { tipo: "persona", id: dopo.id, nome: nomeIntero(dopo) || "(senza nome)", codice: dopo.codice || "" }, campi: campi };
}
function regScrivi(righe){
  if (!regOn()) return;
  var coll = db.collection(COLL_REG), ut = S.utente;
  GSI.registro.riprova(coll, DEST_REG, ut).then(function(){
    return Promise.all(righe.filter(Boolean).map(function(r){ return GSI.registro.scrivi(coll, DEST_REG, r, ut); }));
  }).then(function(es){
    var n = GSI.registro.inAttesa(DEST_REG);
    if (n) toast("✓ Salvato. ⚠️ Registro delle modifiche non scritto: " + n + (n === 1 ? " riga resta" : " righe restano") + " in attesa in questo browser, le rimando al prossimo salvataggio.", "#b45309");
  }).catch(function(){});
}
function attesaMax(p, ms){ return new Promise(function(ok, ko){ var t = setTimeout(function(){ ko({ scaduto: true }); }, ms); p.then(function(v){ clearTimeout(t); ok(v); }, function(e){ clearTimeout(t); ko(e); }); }); }
function segnaSporca(id){ S.sporche[id] = 1; aggiornaBarra(); }
window.addEventListener("beforeunload", function(e){ if (Object.keys(S.sporche).length){ e.preventDefault(); e.returnValue = ""; } });

/* ===== azioni sulla scheda ===== */
function nuova(){
  var id = nuovoId();
  S.schede[id] = { id: id, codice: "", dip: false, col: false, piva: false, archiviata: false, ver: 0, legami: {}, diff: [] };
  CAMPI.forEach(function(c){ S.schede[id][c[0]] = ""; });
  CAMPI_PIVA.forEach(function(c){ S.schede[id][c[0]] = ""; });
  if (S.filtro === "dip") S.schede[id].dip = true;
  if (S.filtro === "col") S.schede[id].col = true;
  if (S.filtro === "piva") S.schede[id].piva = true;
  S.sel = id; segnaSporca(id); render();
  var el = document.querySelector('[data-campo="cognome"]'); if (el) el.focus();
}
function normValore(k, v){
  var t = tipoDi(k), s = String(v == null ? "" : v);
  if (t === "nome" || t === "maiu") return s.toUpperCase().replace(/\s+/g, " ").replace(/^\s+/, "");
  if (t === "cf") return normCF(s);
  if (t === "sesso") return s.toUpperCase().replace(/[^MF]/g, "").slice(0, 1);
  if (t === "cap") return s.replace(/\D/g, "").slice(0, 5);
  if (t === "piva") return s.replace(/\D/g, "").slice(0, 11);
  if (t === "email") return s.trim();
  return s;
}
function cambiaCampo(k, v){
  var a = scheda(S.sel); if (!a) return;
  var n = normValore(k, v);
  if (a[k] === n) return;
  a[k] = n; segnaSporca(a.id);
  aggiornaAvvisi(); aggiornaRigaElenco(a.id);
}
function cambiaCategoria(k, on){ var a = scheda(S.sel); if (!a) return; a[k] = !!on; segnaSporca(a.id); render(); }
function archivia(){
  var a = scheda(S.sel); if (!a) return;
  if (!a.archiviata){
    if (!window.confirm("Archiviare «" + (nomeIntero(a) || a.id) + "»?\n\nNon si cancella niente: la scheda resta nell'archivio (filtro «Archiviate») e si può riattivare. Le due app la leggeranno come archiviata e i loro dati storici restano.\n\nPoi premi 💾 Salva.")) return;
    a.archiviata = true;
  } else {
    if (!window.confirm("Riattivare «" + (nomeIntero(a) || a.id) + "»? Poi premi 💾 Salva.")) return;
    a.archiviata = false;
  }
  segnaSporca(a.id); render();
}
function annullaModifiche(){
  var a = scheda(S.sel); if (!a || !S.sporche[a.id]) return;
  if (!window.confirm("Rimettere la scheda di «" + (nomeIntero(a) || "(senza nome)") + "» com'era all'ultimo salvataggio?")) return;
  if (S.orig[a.id]) S.schede[a.id] = JSON.parse(JSON.stringify(S.orig[a.id]));
  else { delete S.schede[a.id]; S.sel = null; }
  delete S.sporche[a.id]; render();
}
function calcolaCF(){
  var a = scheda(S.sel); if (!a) return;
  var manca = [];
  if (!a.cognome) manca.push("Cognome"); if (!a.nome) manca.push("Nome"); if (!a.dataNascita) manca.push("Data di nascita");
  if (!a.sesso) manca.push("Sesso"); if (!a.luogoNascita) manca.push("Luogo di nascita");
  if (manca.length){ window.alert("Per calcolare il codice fiscale mancano:\n\n" + manca.join("\n")); return; }
  var bel = belTrova(a.luogoNascita);
  if (!bel){
    var k = cfNormComune(a.luogoNascita);
    var r = window.prompt("Non conosco il codice catastale (Belfiore) di:\n\n" + k + "\n\nScrivilo qui (4 caratteri, es. F205 per Milano). Lo ricorderò per le prossime volte.", "");
    if (!r) return;
    r = String(r).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!/^[A-Z][0-9]{3}$/.test(r)){ window.alert("Il codice catastale deve essere una lettera seguita da tre cifre (es. F205)."); return; }
    belSalva(k, r); bel = r;
  }
  var cf = cfCalcola(a.cognome, a.nome, a.dataNascita, a.sesso, bel);
  if (!cf){ window.alert("Non riesco a calcolare il codice fiscale: controlla che la data di nascita sia nel formato gg/mm/aaaa."); return; }
  if (a.cf && a.cf !== cf && !window.confirm("In scheda c'è già un codice fiscale diverso:\n\nattuale:    " + a.cf + "\ncalcolato:  " + cf + "\n\nLo sostituisco?\n\n(In caso di omocodia il codice vero può differire: verifica sulla tessera sanitaria.)")) return;
  a.cf = cf; segnaSporca(a.id); render(); toast("Codice fiscale calcolato.", "#15803d");
}
/* rev 5 (05/12/2026, Christian: «In anagrafiche serve pulsante per riempire il domicilio uguale alla residenza»):
   copia indirizzo, CAP e comune dalla residenza al domicilio, come «⇩ Domicilio = residenza» di Collaboratori. Se il domicilio
   e' gia' scritto ed e' diverso, chiede prima di sostituirlo. Si scrive solo col 💾. */
function domComeRes(){
  var a = scheda(S.sel); if (!a) return;
  var ir = a.indRes || "", cr = a.capRes || "", lr = a.luogoRes || "";
  if (!ir && !cr && !lr){ window.alert("La residenza è vuota: non c'è nulla da copiare nel domicilio."); return; }
  var pieno = !!(a.indDom || a.capDom || a.luogoDom);
  var diverso = (String(a.indDom || "") !== ir) || (String(a.capDom || "") !== cr) || (String(a.luogoDom || "") !== lr);
  if (!diverso){ toast("Il domicilio è già uguale alla residenza", "#64748b"); return; }
  if (pieno){
    var msg = "DOMICILIO ATTUALE\n  " + (a.indDom || "—") + "   " + (a.capDom || "") + "   " + (a.luogoDom || "");
    msg += "\n\nLO SOSTITUISCO CON LA RESIDENZA\n  " + (ir || "—") + "   " + cr + "   " + lr + "\n\nProcedo?";
    if (!window.confirm(msg)) return;
  }
  a.indDom = ir; a.capDom = cr; a.luogoDom = lr;
  segnaSporca(a.id); render(); toast("Domicilio = residenza. Ora premi 💾 Salva.", "#15803d");
}
/* differenze trovate nel trasferimento: usa il valore dell'altra app oppure ignora */
function diffUsa(i){ var a = scheda(S.sel); if (!a || !a.diff || !a.diff[i]) return; var d = a.diff[i]; a[d.campo] = normValore(d.campo, d.valore); a.diff.splice(i, 1); segnaSporca(a.id); render(); }
function diffIgnora(i){ var a = scheda(S.sel); if (!a || !a.diff || !a.diff[i]) return; a.diff.splice(i, 1); segnaSporca(a.id); render(); }

/* ===== Backup e ripristino ===== */
function scarica(nome, testo, tipo){
  var blob = new Blob([testo], { type: tipo || "application/json" }); var u = URL.createObjectURL(blob);
  var a = document.createElement("a"); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 2000);
}
function backup(){
  if (!S.caricato){ window.alert("L'archivio non è ancora stato letto: niente da salvare nel backup."); return; }
  if (Object.keys(S.sporche).length && !window.confirm("Ci sono modifiche non ancora salvate col 💾: il backup contiene l'archivio COM'È NEL DATABASE, senza quelle modifiche. Continuo?")) return;
  var dati = Object.keys(S.orig).sort().map(function(k){ return pulisciPerSalvare(S.orig[k]); });
  var o = { __app: "Foglio anagrafiche", __schema: SCHEMA, __rev: REV, __creato: new Date().toISOString(), anagrafiche: dati };
  scarica(nomeFile("Anagrafiche backup", "json"), JSON.stringify(o, null, 1));
  toast("📥 Backup scaricato: " + dati.length + " schede.", "#15803d");
}
function controllaBackup(o){
  var mot = [];
  if (!o || typeof o !== "object" || Array.isArray(o)) return ["non è un backup di Anagrafiche"];
  if (o.__app !== "Foglio anagrafiche") mot.push("non è un backup di Anagrafiche (è di «" + (o.__app || o.formato || "?") + "»)");
  if (typeof o.__schema !== "number") mot.push("manca il numero di versione dei dati");
  else if (o.__schema > SCHEMA) mot.push("è di una versione più nuova dell'app (" + o.__schema + "): non so leggerlo");
  if (!Array.isArray(o.anagrafiche)) mot.push("non contiene l'elenco delle schede");
  else o.anagrafiche.forEach(function(a, i){
    if (mot.length > 6) return;
    if (!a || typeof a !== "object") { mot.push("la scheda n. " + (i + 1) + " non è valida"); return; }
    if (typeof a.id !== "string" || !a.id || a.id.indexOf("/") >= 0) mot.push("la scheda n. " + (i + 1) + " non ha un identificativo valido");
    CAMPI.forEach(function(c){ if (a[c[0]] != null && typeof a[c[0]] !== "string") mot.push("la scheda n. " + (i + 1) + " ha «" + c[1] + "» non di testo"); });
  });
  return mot;
}
function ripristina(file){
  var r = new FileReader();
  r.onload = function(){
    var o; try { o = JSON.parse(r.result); } catch (e){ window.alert("⚠️ Il file non è un backup leggibile (non è JSON). NON ho toccato niente."); return; }
    var mot = controllaBackup(o);
    if (mot.length){ window.alert("⚠️ Backup rifiutato:\n\n• " + mot.join("\n• ") + "\n\nNON ho toccato niente: l'archivio è rimasto com'era."); return; }
    var n = o.anagrafiche.length;
    if (!window.confirm("Ripristino del backup del " + (o.__creato ? quando(Date.parse(o.__creato)) : "?") + ": " + n + " schede.\n\nLe schede del file RISCRIVONO quelle con lo stesso identificativo; quelle che nel file non ci sono restano dove sono (il ripristino non cancella niente).\n\nContinuo?")) return;
    if (!window.confirm("Ultimo controllo: hai fatto un 📥 Backup di ADESSO? È l'unico modo per tornare indietro.\n\nRipristino?")) return;
    var b = db.batch(); o.anagrafiche.forEach(function(a){ b.set(db.collection(COLL).doc(a.id), pulisciPerSalvare(a)); });
    attesaMax(b.commit(), 15000).then(function(){
      regScrivi([{ app: "Anagrafiche", rev: REV, azione: "ripristino da backup", oggetto: { tipo: "archivio", nome: "backup del " + (o.__creato ? quando(Date.parse(o.__creato)) : "?") }, nCampi: n, nota: n + (n === 1 ? " scheda riscritta" : " schede riscritte") + " dal file" }]);   /* rev 17 */
      window.alert("✓ Ripristinate " + n + " schede. Rileggo l'archivio."); carica(); })
      .catch(function(e){ window.alert("⚠️ Ripristino NON riuscito: " + (e && e.scaduto ? "il database non ha risposto" : erroreTesto(e)) + ". L'archivio può essere rimasto com'era: rileggilo e controlla."); carica(); });
  };
  r.readAsText(file);
}

/* ===== Report Excel A4 (standard di Christian del 12/12/2026, §10.9) — rev 9: stesso modulo di Fogli ore rev 38 / Dipendenti ver238, ES5, ExcelJS caricata solo al clic ===== */
var XA4_URL="https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
var _xa4P=null;
function xa4Carica(){
  if(window.ExcelJS)return Promise.resolve(window.ExcelJS);
  if(_xa4P)return _xa4P;
  _xa4P=new Promise(function(ok,ko){var s=document.createElement("script");s.src=XA4_URL;s.onload=function(){window.ExcelJS?ok(window.ExcelJS):ko(new Error("ExcelJS non caricata"))};s.onerror=function(){_xa4P=null;ko(new Error("Non riesco a scaricare la libreria Excel: controlla la linea e riprova."))};document.head.appendChild(s)});
  return _xa4P;
}
var XA4_FMT={testo:"@",ore:"#,##0.00",euro:"€ #,##0.00",perc:"0.00%",intero:"#,##0",data:"dd/mm/yy",dec3:"#,##0.000"};
var XA4_COL={blu:"FF1F4E82",bluChiaro:"FFEAF1F9",alt:"FFF5F8FC",gruppo:"FFDCE7F5",subtot:"FFEEF3FA",tot:"FFFFF2C2",bordo:"FFB5C9E3",bordoTot:"FF1F4E82",tit:"FF0E3460",grigio:"FF475569"};
function xa4Report(opz){
  return xa4Carica().then(function(EJ){
    var wb=new EJ.Workbook();wb.creator="Christian";wb.lastModifiedBy="Christian";wb.company="Spazio Ireos Soc. Coop. Sociale";wb.title=opz.titolo||"";wb.subject=opz.soggetto||"";wb.created=new Date();wb.modified=new Date();
    (opz.fogli||[]).forEach(function(F){xa4Foglio(wb,opz,F)});
    return wb.xlsx.writeBuffer();
  }).then(function(buf){
    var blob=new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=opz.file;document.body.appendChild(a);a.click();
    setTimeout(function(){try{URL.revokeObjectURL(a.href);a.remove()}catch(e){}},1500);
    return true;
  });
}
function xa4Nome(n){n=String(n||"Foglio").replace(/[\\\/\?\*\[\]:]/g," ").trim();return n.slice(0,31)||"Foglio"}
function xa4Foglio(wb,opz,F){
  var cols=F.colonne||[];var nc=Math.max(1,cols.length);
  var largTot=0;cols.forEach(function(c){largTot+=(c.larg||12)});
  var orient=F.orient&&F.orient!=="auto"?F.orient:(largTot>110?"landscape":"portrait");
  var ws=wb.addWorksheet(xa4Nome(F.nome),{properties:{defaultRowHeight:16},views:[{state:"frozen",ySplit:0,showGridLines:false}]});
  ws.pageSetup={paperSize:9,orientation:orient,fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,margins:{left:0.4,right:0.4,top:0.55,bottom:0.6,header:0.25,footer:0.3}};
  ws.headerFooter={oddFooter:"&L&8Spazio Ireos Soc. Coop. Sociale — "+String(opz.titolo||"").replace(/&/g,"&&")+"&R&8Pagina &P di &N",evenFooter:"&L&8Spazio Ireos Soc. Coop. Sociale&R&8Pagina &P di &N"};
  cols.forEach(function(c,i){ws.getColumn(i+1).width=c.larg||12});
  var r=1;
  var tit=ws.getRow(r);tit.getCell(1).value=F.titolo||opz.titolo||"";tit.getCell(1).font={name:"Calibri",size:15,bold:true,color:{argb:XA4_COL.tit}};tit.height=22;ws.mergeCells(r,1,r,nc);r++;
  if(F.sottotitolo||opz.sottotitolo){var st=ws.getRow(r);st.getCell(1).value=F.sottotitolo||opz.sottotitolo;st.getCell(1).font={name:"Calibri",size:11,bold:true,color:{argb:XA4_COL.blu}};st.getCell(1).alignment={wrapText:true,vertical:"top"};st.height=Math.max(16,15*Math.ceil(String(F.sottotitolo||opz.sottotitolo).length/Math.max(40,largTot*1.05)));ws.mergeCells(r,1,r,nc);r++}
  var info=ws.getRow(r);info.getCell(1).value=(opz.rif?opz.rif+" · ":"")+"Spazio Ireos Soc. Coop. Sociale · creato il "+xa4Oggi();info.getCell(1).font={name:"Calibri",size:9,italic:true,color:{argb:XA4_COL.grigio}};ws.mergeCells(r,1,r,nc);r++;
  r++;
  var hr=r;var hrow=ws.getRow(r);
  cols.forEach(function(c,i){var cell=hrow.getCell(i+1);cell.value=c.tit;cell.font={name:"Calibri",size:10,bold:true,color:{argb:"FFFFFFFF"}};cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:XA4_COL.blu}};cell.alignment={horizontal:"center",vertical:"middle",wrapText:true};cell.border=xa4Bordi(XA4_COL.blu)});
  hrow.height=Math.max(20,14*xa4Righe(cols));
  ws.views=[{state:"frozen",ySplit:hr,showGridLines:false}];
  ws.pageSetup.printTitlesRow=hr+":"+hr;
  r++;var alt=0;
  (F.righe||[]).forEach(function(R){
    var row=ws.getRow(r);var t=R.t||"dato";
    if(R.salto&&r>hr+1){try{ws.getRow(r-1).addPageBreak()}catch(e){}}
    var fill=null;if(t==="dato"){fill=R.fondo||((alt%2)?XA4_COL.alt:null);alt++}else if(t==="gruppo")fill=XA4_COL.gruppo;else if(t==="subtot")fill=XA4_COL.subtot;else if(t==="totale")fill=XA4_COL.tot;else alt=0;
    if(t==="gruppo"||t==="totale"||t==="subtot")alt=0;
    for(var i=0;i<nc;i++){var c=cols[i]||{};var v=R.c[i];var cell=row.getCell(i+1);
      if(v===undefined||v===null||v==="")cell.value=null;else cell.value=v;
      var tipo=c.tipo||"testo";
      if(v instanceof Date)cell.numFmt=XA4_FMT.data;else if(typeof v==="number")cell.numFmt=(tipo==="data"||tipo==="testo")?"General":XA4_FMT[tipo];   
      var sc=(R.stili&&R.stili[i])||null;
      cell.font={name:"Calibri",size:(F.compatta?9:10),bold:(t!=="dato"&&t!=="nota")||!!(sc&&sc.grassetto),italic:(t==="nota"),color:{argb:(sc&&sc.colore)||(t==="totale"?"FF3A2E00":(t==="nota"?XA4_COL.grigio:"FF111111"))}};
      cell.alignment=(t!=="dato"&&!R.unisciDa&&typeof v==="string")?{vertical:"middle",wrapText:false,horizontal:"left"}:{vertical:"top",wrapText:(tipo==="testo"),horizontal:c.al||((tipo==="testo")?"left":"right")};
      var fz=(sc&&sc.fondo)||fill;
      if(fz)cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:fz}};
      cell.border=(t==="totale")?{top:{style:"medium",color:{argb:XA4_COL.bordoTot}},bottom:{style:"medium",color:{argb:XA4_COL.bordoTot}},left:{style:"thin",color:{argb:XA4_COL.bordo}},right:{style:"thin",color:{argb:XA4_COL.bordo}}}:xa4Bordi(XA4_COL.bordo);
      if(R.note&&R.note[i])cell.note={texts:[{text:String(R.note[i])}],editAs:"oneCells"};
    }
    if((t==="gruppo"||t==="subtot")&&R.unisci){ws.mergeCells(r,1,r,nc)}
    if(F.compatta&&t==="dato")row.height=13;
    if(R.unisciDa&&R.unisciDa<nc){var lw=0;for(var u=R.unisciDa-1;u<nc;u++)lw+=(cols[u]&&cols[u].larg)||12;ws.mergeCells(r,R.unisciDa,r,nc);row.getCell(R.unisciDa).alignment={vertical:"top",wrapText:true,horizontal:"left"};row.height=Math.max(15,13.5*Math.ceil(String(R.c[R.unisciDa-1]||"").length/Math.max(20,lw*1.05)))}
    r++;
  });
  if(F.note&&F.note.length){r++;F.note.forEach(function(n){var nr=ws.getRow(r);nr.getCell(1).value=n;nr.getCell(1).font={name:"Calibri",size:9,italic:true,color:{argb:XA4_COL.grigio}};nr.getCell(1).alignment={wrapText:true,vertical:"top"};ws.mergeCells(r,1,r,nc);nr.height=Math.max(14,13*Math.ceil(String(n).length/Math.max(40,largTot*1.1)));r++})}
  ws.pageSetup.printArea="A1:"+xa4Lettera(nc)+(r-1);
  return ws;
}
function xa4Righe(cols){var m=1;cols.forEach(function(c){var w=Math.max(4,(c.larg||12)-1);var n=String(c.tit||"").split("\n").reduce(function(a,p){return a+Math.max(1,Math.ceil(p.length/w))},0);if(n>m)m=n});return Math.min(m,5)}
function xa4Bordi(col){var b={style:"thin",color:{argb:col}};return {top:b,left:b,bottom:b,right:b}}
function xa4Lettera(n){var s="";while(n>0){var m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s}
function xa4Oggi(){var d=new Date();function p(n){return (n<10?"0":"")+n}return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+String(d.getFullYear()).slice(-2)}
/* ===== fine modulo Report Excel A4 ===== */

/* ver238: aiuti per gli Excel di Dipendenti. Numeri veri (ore a tre decimali come nell'app, euro con due), date gg/mm/aa. */
var XD_RIF = "C.F./P.IVA 06314390961";

/* ===== Excel ===== */
/* rev 9: stesso foglio di prima (stesse colonne e stessi titoli, così «⬅ Importa da Excel» lo rilegge), in A4 orizzontale; data di nascita = data vera (gg/mm/aa). */
function anaDataVera(s){ var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || "")); return (m && dataValida(s)) ? new Date(+m[3], +m[2] - 1, +m[1], 12) : (s || ""); }
function excel(){
  var testa = ["Codice", "Identificativo", "Dipendente", "Collaboratore", "Stato"].concat(CAMPI.map(function(c){ return c[1].toUpperCase(); })).concat(["TITOLARE P.IVA", "PARTITA IVA", "RAGIONE SOCIALE", "PEC"]);   /* rev 10: in fondo, così «Importa da Excel» rilegge il file come prima */
  var larg = { Codice: 6, Identificativo: 13, Dipendente: 10, Collaboratore: 12, Stato: 11, cognome: 12, nome: 11, sesso: 7, dataNascita: 14, luogoNascita: 11, cf: 17, email: 16, indRes: 15, capRes: 11, luogoRes: 11, indDom: 15, capDom: 11, luogoDom: 11, "TITOLARE P.IVA": 9, "PARTITA IVA": 13, "RAGIONE SOCIALE": 15, PEC: 16 };
  var colonne = testa.map(function(h, i){
    var k = (i < 5 || i >= 5 + CAMPI.length) ? h : CAMPI[i - 5][0];
    return { tit: h, larg: larg[k] || 12, tipo: k === "dataNascita" ? "data" : "testo", al: (k === "Dipendente" || k === "Collaboratore" || k === "TITOLARE P.IVA" || k === "sesso" || k === "capRes" || k === "capDom") ? "center" : null };
  });
  var lista = elenco().sort(ordina);
  var righe = lista.map(function(a){
    return { c: [a.codice || "", a.id, a.dip ? "SÌ" : "", a.col ? "SÌ" : "", a.archiviata ? "ARCHIVIATA" : "ATTIVA"].concat(CAMPI.map(function(c){ return c[0] === "dataNascita" ? anaDataVera(a[c[0]]) : (a[c[0]] || ""); })).concat([a.piva ? "SÌ" : "", a.partitaIva || "", a.ragSoc || "", a.pec || ""]),
      stili: a.archiviata ? { 4: { colore: "FF8A6100", grassetto: true } } : null };
  });
  var nd = lista.filter(function(a){ return a.dip; }).length, nc = lista.filter(function(a){ return a.col; }).length, na = lista.filter(function(a){ return a.archiviata; }).length, np = lista.filter(function(a){ return a.piva; }).length;
  righe.push({ t: "totale", c: ["TOTALE: " + lista.length + " schede · " + nd + " dipendenti · " + nc + " collaboratori · " + np + " titolari P.IVA · " + na + " archiviate"], unisciDa: 1 });
  xa4Report({ file: nomeFile("Anagrafiche", "xlsx"), titolo: "FOGLIO ANAGRAFICHE — Spazio Ireos", soggetto: "Anagrafiche", rif: "C.F./P.IVA 06314390961",
    fogli: [{ nome: "Anagrafiche", titolo: "FOGLIO ANAGRAFICHE — Spazio Ireos", sottotitolo: "Dati al " + xa4Oggi() + " · in ordine di cognome", orient: "landscape", compatta: true, colonne: colonne, righe: righe,
      note: ["Le date di nascita sono date vere (gg/mm/aa). Il file si può rileggere col pulsante «Importa da Excel»."] }] })
    .catch(function(e){ window.alert("⚠️ Excel non creato: " + (e && e.message ? e.message : "errore") + "."); });
}

/* ===== Trasferimento dalle due app (Fase 1) ===== */
/* Ogni persona trovata nell'app di origine si abbina a una scheda dell'archivio, in quest'ordine:
   1) legame già registrato (stessa persona già trasferita); 2) stesso codice fiscale; 3) stesso nome (con conferma).
   Se trova la scheda: segna la categoria, riempie i campi VUOTI e mette le differenze fra «da controllare».
   Se non la trova: scheda nuova. Niente si scrive finché non premi 💾. */
function datiDa(ana, nomeApp){
  var o = {}; CAMPI.forEach(function(c){ o[c[0]] = normValore(c[0], ana && ana[c[0]] != null ? ana[c[0]] : ""); });
  if (!o.cognome && !o.nome && nomeApp){ var p = String(nomeApp).trim().toUpperCase().split(/\s+/); o.cognome = p.shift() || ""; o.nome = p.join(" "); }
  return o;
}
function piano(persone, cat){   /* persone: [{chiave, nome, dati, codice}] cat: "dip"|"col" */
  var righe = [];
  persone.forEach(function(p){
    var leg = elenco().filter(function(a){ return a.legami && a.legami[cat] === p.chiave; })[0];
    var perCF = !leg && p.dati.cf ? elenco().filter(function(a){ return normCF(a.cf) === p.dati.cf; }) : [];
    var perNome = (!leg && !perCF.length) ? elenco().filter(function(a){ return chiaveNome(a.cognome, a.nome) === chiaveNome(p.dati.cognome, p.dati.nome) && (!a.cf || !p.dati.cf); }) : [];
    var r = { p: p, azione: "nuova", con: null, perche: "" };
    if (leg){ r.azione = "unisci"; r.con = leg; r.perche = "già trasferita"; }
    else if (perCF.length === 1){ r.azione = "unisci"; r.con = perCF[0]; r.perche = "stesso codice fiscale"; }
    else if (perCF.length > 1){ r.azione = "salta"; r.perche = "il codice fiscale è già su " + perCF.length + " schede: sistemale prima"; }
    else if (perNome.length === 1){ r.azione = "unisci"; r.con = perNome[0]; r.perche = "stesso nome (senza codice fiscale per confrontare)"; }
    else if (perNome.length > 1){ r.azione = "salta"; r.perche = "ci sono " + perNome.length + " schede con lo stesso nome: sistemale prima"; }
    if (!p.dati.cognome && !p.dati.nome){ r.azione = "salta"; r.perche = "senza nome"; }
    if (r.con){ r.diff = CAMPI.map(function(c){ return c[0]; }).filter(function(k){ return p.dati[k] && r.con[k] && String(p.dati[k]) !== String(r.con[k]); }); }
    righe.push(r);
  });
  /* due persone dell'origine sulla stessa scheda: la seconda si salta */
  var usate = {};
  righe.forEach(function(r){ if (r.con){ if (usate[r.con.id]){ r.azione = "salta"; r.perche = "un'altra persona di questa app è già abbinata a " + nomeIntero(r.con); r.con = null; } else usate[r.con.id] = 1; } });
  return righe;
}
function applicaPiano(righe, cat, fonte){
  var n = { nuove: 0, unite: 0, saltate: 0 };
  righe.forEach(function(r){
    if (r.azione === "salta"){ n.saltate++; return; }
    var a;
    if (r.azione === "nuova"){
      var id = nuovoId(); a = { id: id, codice: "", dip: false, col: false, archiviata: false, ver: 0, legami: {}, diff: [] };
      CAMPI.forEach(function(c){ a[c[0]] = r.p.dati[c[0]] || ""; });
      if (r.p.codice && !elenco().some(function(x){ return x.codice === r.p.codice; })) a.codice = r.p.codice;
      S.schede[id] = a; n.nuove++;
    } else {
      a = S.schede[r.con.id]; n.unite++;
      CAMPI.forEach(function(c){
        var k = c[0], v = r.p.dati[k];
        if (!v) return;
        if (!a[k]) a[k] = v;
        else if (String(a[k]) !== String(v)){
          a.diff = a.diff || [];
          if (!a.diff.some(function(d){ return d.campo === k && d.valore === v; })) a.diff.push({ campo: k, valore: v, fonte: fonte });
        }
      });
      if (!a.codice && r.p.codice && !elenco().some(function(x){ return x.codice === r.p.codice; })) a.codice = r.p.codice;
    }
    if (cat === "xls"){ if (r.p.dip) a.dip = true; if (r.p.col) a.col = true; }   /* rev 7: l'Excel non è un'app, niente legame */
    else { a[cat] = true; a.legami = a.legami || {}; a.legami[cat] = r.p.chiave; }
    segnaSporca(a.id);
  });
  return n;
}
function mostraPiano(righe, cat, fonte, titolo, nota){
  var conta = { nuova: 0, unisci: 0, salta: 0 }; righe.forEach(function(r){ conta[r.azione]++; });
  var h = '<div class="mod-testa"><div class="mod-tit">' + esc(titolo) + '</div><button class="btn btn-salva-main" id="pianoOk">' + (cat === "xls" ? "✔ Importa nell\'archivio" : "✔ Trasferisci nell\'archivio") + '</button></div>';   /* rev 12: in alto a destra */
  h += '<p class="mod-txt">Ho trovato <b>' + righe.length + '</b> persone: <b>' + conta.nuova + '</b> diventano schede nuove, <b>' + conta.unisci + '</b> si uniscono a una scheda che c\'è già, <b>' + conta.salta + '</b> si saltano. ' +
       'Dove una scheda ha già un dato diverso, quel dato <b>non</b> viene sostituito: finisce fra «da controllare» nella scheda. Niente si scrive finché non premi 💾 Salva.</p>' + (nota || "");
  h += '<div class="mod-scroll"><table class="tab-piano"><thead><tr><th>Persona (' + esc(fonte) + ')</th><th>Codice fiscale</th><th>Che cosa succede</th></tr></thead><tbody>';
  righe.forEach(function(r){
    var az = r.azione === "nuova" ? '<span class="ok">scheda nuova</span>' : r.azione === "unisci" ? '<span class="uni">si unisce a ' + esc(nomeIntero(r.con)) + (r.con.codice ? ' (' + esc(r.con.codice) + ')' : '') + '</span> · ' + esc(r.perche) + (r.diff && r.diff.length ? ' · <span class="att">da controllare: ' + esc(r.diff.map(etichetta).join(", ")) + '</span>' : '') : '<span class="no">si salta</span> · ' + esc(r.perche);
    h += '<tr><td>' + esc(nomeIntero(r.p.dati) || r.p.nome) + '</td><td>' + esc(r.p.dati.cf || "—") + '</td><td>' + az + '</td></tr>';
  });
  h += '</tbody></table></div><div class="mod-azioni"><button class="btn btn-annulla-main" id="pianoNo">Annulla</button></div>';   /* rev 12: in fondo, morello */
  apriModale(h);
  document.getElementById("pianoNo").onclick = chiudiModale;
  document.getElementById("pianoOk").onclick = function(){
    var n = applicaPiano(righe, cat, fonte); chiudiModale(); render();
    toast((cat === "xls" ? "Importate: " : "Trasferite: ") + n.nuove + " nuove, " + n.unite + " unite, " + n.saltate + " saltate. Ora premi 💾 Salva.", "#b45309");
  };
}
/* Dipendenti: legge il documento dell'app Dipendenti (stesso progetto Firebase), in sola lettura */
function daDipendenti(){
  db.collection("report-ore-mensile").doc(S.utente.uid).get().then(function(d){
    if (!d.exists){ window.alert("Non trovo i dati di Dipendenti per questo account: niente da trasferire."); return; }
    var dips = (d.data() || {}).dipendenti || [];
    if (!dips.length){ window.alert("In Dipendenti non c'è nessun dipendente."); return; }
    var persone = dips.map(function(dp){ return { chiave: String(dp.id), nome: dp.nome || "", dati: datiDa(dp.ana || {}, dp.nome), codice: String(dp.sigla || "").trim().toUpperCase() }; });
    mostraPiano(piano(persone, "dip"), "dip", "Dipendenti", "Trasferimento da Dipendenti");
  }).catch(function(e){ window.alert("Non sono riuscito a leggere Dipendenti: " + erroreTesto(e) + "."); });
}
/* Collaboratori: i dati stanno solo nel browser di chi usa l'app. Si trasferiscono da un suo backup (file JSON) oppure,
   dalla rev 3 (Christian, 04/12/2026: «M2 ok»), direttamente da QUESTO browser, se è lo stesso in cui si usa Collaboratori
   (stessa origine spazioireos.github.io: si LEGGONO le chiavi spazioireos_opoc e spazioireos_opoc_belfiore, non si scrive niente). */
function collaboratoriDa(o, titolo){
  var ops = Array.isArray(o) ? o : (o && Array.isArray(o.operatori) ? o.operatori : null);
  if (!ops || !ops.length || !ops.every(function(x){ return x && typeof x === "object"; }) || !ops.some(function(x){ return typeof x.name === "string" || x.anag; })) return false;
  if (o && o.belfiore && typeof o.belfiore === "object") Object.keys(o.belfiore).forEach(function(k){ if (/^[A-Z][0-9]{3}$/.test(String(o.belfiore[k])) && !belTrova(k)) belSalva(k, String(o.belfiore[k])); });
  var persone = ops.map(function(op){ var an = op.anag || {}; return { chiave: String(op.name || op.sheet || ""), nome: String(op.name || ""), dati: datiDa(an, op.name), codice: "" }; })
    .filter(function(p){ return p.chiave; });
  mostraPiano(piano(persone, "col"), "col", "Collaboratori", titolo);
  return true;
}
function daCollaboratori(file){
  var r = new FileReader();
  r.onload = function(){
    var o; try { o = JSON.parse(r.result); } catch (e){ window.alert("⚠️ Il file non è un backup di Collaboratori leggibile (non è JSON)."); return; }
    if (!collaboratoriDa(o, "Trasferimento da Collaboratori (backup del " + (o && o.creato ? quando(Date.parse(o.creato)) : "?") + ")"))
      window.alert("⚠️ Questo file non è un backup di Collaboratori (manca l'elenco dei collaboratori). Non ho toccato niente.");
  };
  r.readAsText(file);
}
/* rev 3: dai dati di Collaboratori salvati in questo browser. ⚠ Diciture nuove, scritte da Claude. */
function daCollaboratoriQui(){
  var v = null, bel = null;
  try { v = localStorage.getItem("spazioireos_opoc"); bel = localStorage.getItem("spazioireos_opoc_belfiore"); } catch (e){}
  if (!v){ window.alert("In questo browser non ci sono dati di Collaboratori (l'app si usa su un altro computer o in un altro browser). Usa «⬅️ Trasferisci da Collaboratori (backup)» con un backup di quell'app."); return; }
  var o; try { o = { operatori: JSON.parse(v) }; } catch (e){ window.alert("⚠️ I dati di Collaboratori in questo browser non si leggono. Usa un backup di quell'app. Non ho toccato niente."); return; }
  try { var b = bel ? JSON.parse(bel) : null; if (b && typeof b === "object") o.belfiore = b; } catch (e){}
  if (!collaboratoriDa(o, "Trasferimento da Collaboratori (dati di questo browser)"))
    window.alert("⚠️ I dati di Collaboratori in questo browser non contengono l'elenco dei collaboratori. Non ho toccato niente.");
}

/* ===== rev 7 (13/12/2026, Christian: «Se allego excel con le anagrafiche riesci a compilare la webapp Anagrafiche?» → «Nu* per tutto»):
   «⬅ Importa da Excel». Legge un file Excel (.xlsx/.xls/.csv) nel browser, riconosce da solo le colonne dai titoli
   (cognome, nome, nominativo, sesso, data e luogo di nascita, codice fiscale, email, residenza, domicilio, dipendente/collaboratore)
   e fa lo stesso piano dei trasferimenti: abbina per codice fiscale e poi per nome, riempie SOLO i campi vuoti, i valori diversi
   vanno fra «da controllare» (fonte «Excel»). Non mette legami con le app (lo fa da sé il 💾, rev 6). Niente si scrive finché non premi 💾.
   ⚠ Diciture nuove, scritte da Claude. ===== */
function xlsRaw(h){ return senzaAccenti(String(h == null ? "" : h)).toUpperCase().replace(/\([^)]*\)/g, " ").replace(/[^A-Z0-9]+/g, " ").replace(/\s+/g, " ").trim(); }
var XLS_STOP = { DI: 1, DEL: 1, DELLA: 1, DELLO: 1, DEI: 1, E: 1, IL: 1, LA: 1, LO: 1, A: 1, DA: 1, IN: 1 };
function xlsCampo(h){
  var r = xlsRaw(h); if (!r) return "";
  var t = r.split(" ").filter(function(w){ return !XLS_STOP[w]; }).join(" ");
  var ha = function(re){ return re.test(t); };
  if (/^NAT[OA]( O NATA| A| NATA)? IL\b/.test(r) || /^DATA NASCITA$|^DATA NASC$|^DT NASCITA$|^NASCITA DATA$/.test(t)) return "dataNascita";
  if (/^NAT[OA]( O NATA| NATA)? A\b/.test(r) || /^(LUOGO|COMUNE|CITTA) NASCITA$|^NASCITA (LUOGO|COMUNE)$|^LUOGO NASC$/.test(t)) return "luogoNascita";
  if (ha(/\bFISCALE\b/) || t === "CF" || t === "C F" || t === "COD FISC") return "cf";
  if (ha(/MAIL/)) return "email";
  if (t === "SESSO" || t === "GENERE" || t === "M F") return "sesso";
  if (t === "COGNOME") return "cognome";
  if (t === "NOME") return "nome";
  if (t === "NOMINATIVO" || t === "COGNOME NOME" || t === "OPERATORE" || t === "DIPENDENTE COLLABORATORE NOMINATIVO") return "__nominativo";
  if (t === "NOME COGNOME") return "__nomecognome";
  if (ha(/\bDOM(ICILIO)?\b/)){
    if (ha(/\bCAP\b/)) return "capDom";
    if (ha(/\b(COMUNE|LUOGO|CITTA|LOCALITA)\b/)) return "luogoDom";
    if (!ha(/\bPROV(INCIA)?\b/)) return "indDom";
    return "";
  }
  if (ha(/\bRES(IDENZA|IDENTE)?\b/)){
    if (ha(/\bCAP\b/)) return "capRes";
    if (ha(/\b(COMUNE|LUOGO|CITTA|LOCALITA)\b/)) return "luogoRes";
    if (!ha(/\bPROV(INCIA)?\b/)) return "indRes";
    return "";
  }
  if (t === "INDIRIZZO" || t === "VIA") return "indRes";
  if (t === "CAP") return "capRes";
  if (t === "COMUNE" || t === "CITTA" || t === "LOCALITA") return "luogoRes";
  if (t === "DIPENDENTE") return "__dip";
  if (t === "COLLABORATORE" || t === "COLLABORATORE OCCASIONALE") return "__col";
  if (/^(TIPO|CATEGORIA|RAPPORTO|TIPO RAPPORTO|TIPOLOGIA|CONTRATTO|TIPO CONTRATTO)$/.test(t)) return "__tipo";
  return "";
}
function xlsSi(v){ var s = xlsRaw(v); return /^(SI|S|X|1|TRUE|VERO|OK)$/.test(s) || String(v).indexOf("✓") >= 0 || String(v).indexOf("✔") >= 0; }
function xlsData(v){
  if (v == null || v === "") return { v: "" };
  if (typeof v === "number" && isFinite(v)){
    var p = (typeof XLSX !== "undefined" && XLSX.SSF && XLSX.SSF.parse_date_code) ? XLSX.SSF.parse_date_code(v) : null;
    if (p && p.y) return { v: pad2(p.d) + "/" + pad2(p.m) + "/" + p.y };
    return { v: "", err: String(v) };
  }
  if (v instanceof Date && !isNaN(v)) return { v: pad2(v.getDate()) + "/" + pad2(v.getMonth() + 1) + "/" + v.getFullYear() };
  var s = String(v).trim(), m, out = "";
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) out = pad2(+m[3]) + "/" + pad2(+m[2]) + "/" + m[1];
  else if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/))){
    var a = m[3]; if (a.length === 2){ var oggi = new Date().getFullYear() % 100; a = (+a > oggi ? "19" : "20") + a; }
    out = pad2(+m[1]) + "/" + pad2(+m[2]) + "/" + a;
  }
  return dataValida(out) ? { v: out } : { v: "", err: s };
}
function xlsValore(k, v){
  if (k === "dataNascita") return xlsData(v);
  if (v == null) return { v: "" };
  var s = typeof v === "number" ? String(v) : senzaSpazi(String(v));
  if (k === "capRes" || k === "capDom"){ s = s.replace(/\D/g, ""); if (s && s.length < 5) s = ("00000" + s).slice(-5); }
  if (k === "sesso"){ var u = xlsRaw(s); s = /^(M|MASCHIO|MASCHILE|UOMO)$/.test(u) ? "M" : /^(F|FEMMINA|FEMMINILE|DONNA)$/.test(u) ? "F" : ""; }
  return { v: senzaSpazi(normValore(k, s)) };
}
/* sceglie foglio e riga dei titoli con più colonne riconosciute (nelle prime 10 righe) */
function xlsLeggi(wb){
  var meglio = null;
  wb.SheetNames.forEach(function(nm){
    var righe = XLSX.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: true, defval: "" });
    for (var r = 0; r < Math.min(10, righe.length); r++){
      var mappa = {}, visti = {};
      (righe[r] || []).forEach(function(h, c){ var k = xlsCampo(h); if (k && !visti[k]){ visti[k] = 1; mappa[c] = k; } });
      var n = Object.keys(visti).length, conNome = visti.cognome || visti.__nominativo || visti.__nomecognome;
      if (conNome && n >= 2 && (!meglio || n > meglio.n)) meglio = { foglio: nm, riga: r, mappa: mappa, n: n, righe: righe };
    }
  });
  return meglio;
}
function xlsPersone(m){
  var persone = [], date = [], perChiave = {};
  for (var r = m.riga + 1; r < m.righe.length; r++){
    var riga = m.righe[r] || [], d = {}, dip = false, col = false;
    CAMPI.forEach(function(c){ d[c[0]] = ""; });
    Object.keys(m.mappa).forEach(function(ci){
      var k = m.mappa[ci], v = riga[ci];
      if (v == null || v === "") return;
      if (k === "__dip"){ if (xlsSi(v)) dip = true; return; }
      if (k === "__col"){ if (xlsSi(v)) col = true; return; }
      if (k === "__tipo"){ var tt = xlsRaw(v); if (/DIPEND/.test(tt)) dip = true; if (/COLLAB|OCCASION/.test(tt)) col = true; return; }
      if (k === "__nominativo" || k === "__nomecognome"){
        var p = senzaSpazi(String(v)).toUpperCase().split(/\s+/);
        if (k === "__nominativo"){ if (!d.cognome) d.cognome = normValore("cognome", p.shift() || ""); if (!d.nome) d.nome = normValore("nome", p.join(" ")); }
        else { if (!d.nome) d.nome = normValore("nome", p.shift() || ""); if (!d.cognome) d.cognome = normValore("cognome", p.join(" ")); }
        return;
      }
      var x = xlsValore(k, v); if (x.err) date.push("riga " + (r + 1) + ": «" + x.err + "»");
      if (x.v) d[k] = x.v;
    });
    d.cognome = senzaSpazi(d.cognome); d.nome = senzaSpazi(d.nome);
    if (!d.cognome && !d.nome) continue;
    var ch = d.cf ? "CF:" + d.cf : "N:" + chiaveNome(d.cognome, d.nome);
    var esiste = perChiave[ch];
    if (esiste){   /* la stessa persona su più righe: si uniscono i dati non vuoti */
      CAMPI.forEach(function(c){ if (!esiste.dati[c[0]] && d[c[0]]) esiste.dati[c[0]] = d[c[0]]; });
      esiste.dip = esiste.dip || dip; esiste.col = esiste.col || col; esiste.righe++;
      continue;
    }
    var pr = { chiave: "", nome: nomeIntero(d), dati: d, codice: "", dip: dip, col: col, righe: 1 };
    perChiave[ch] = pr; persone.push(pr);
  }
  return { persone: persone, date: date };
}
function importaExcel(file){
  if (typeof XLSX === "undefined"){ window.alert("La libreria Excel non si è caricata: riprova quando torna la linea."); return; }
  var r = new FileReader();
  r.onload = function(){
    var wb;
    try { wb = XLSX.read(new Uint8Array(r.result), { type: "array" }); } catch (e){ window.alert("⚠️ Il file non si legge come Excel. Non ho toccato niente."); return; }
    var m = xlsLeggi(wb);
    if (!m){ window.alert("⚠️ Nel file non trovo le colonne delle anagrafiche: serve almeno una colonna «Cognome» (o «Nominativo») e un'altra colonna riconosciuta (Nome, Codice fiscale, Data di nascita…). Non ho toccato niente."); return; }
    var x = xlsPersone(m);
    if (!x.persone.length){ window.alert("⚠️ Nel foglio «" + m.foglio + "» non c'è nessuna persona con il cognome o il nome. Non ho toccato niente."); return; }
    var usate = {}; Object.keys(m.mappa).forEach(function(c){ usate[m.mappa[c]] = 1; });
    var nomiCol = Object.keys(usate).map(function(k){ return k === "__dip" ? "Dipendente" : k === "__col" ? "Collaboratore" : k === "__tipo" ? "Tipo (dipendente/collaboratore)" : k === "__nominativo" ? "Nominativo (cognome e nome)" : k === "__nomecognome" ? "Nome e cognome" : etichetta(k).replace(/ \(.*\)$/, ""); });
    var doppie = x.persone.filter(function(p){ return p.righe > 1; }).length;
    var nota = '<p class="mod-txt">Foglio <b>«' + esc(m.foglio) + '»</b>, titoli nella riga ' + (m.riga + 1) + '. Colonne riconosciute: <b>' + esc(nomiCol.join(", ")) + '</b>. Le altre colonne non si usano.' +
      (doppie ? ' ' + doppie + ' persone erano su più righe: i loro dati sono stati uniti.' : '') + ' Le spunte «Dipendente» e «Collaboratore» si aggiungono soltanto, non si tolgono.</p>' +
      (x.date.length ? '<div class="avv avv-giallo"><b>Date di nascita non riconosciute (lasciate vuote):</b> ' + esc(x.date.slice(0, 12).join(" · ")) + (x.date.length > 12 ? " …" : "") + '</div>' : '');
    mostraPiano(piano(x.persone, "xls"), "xls", "Excel", "Importazione da Excel (" + file.name + ")", nota);
  };
  r.readAsArrayBuffer(file);
}

/* ===== rev 7: riquadro «Contratti» in SOLA LETTURA (Christian: «In Anagrafiche vediamo i contratti collegati alla persona?» → «Nu* per tutto»).
   Dipendenti: documento report-ore-mensile dell'amministratore (stesso progetto Firebase), letto una volta e tenuto in memoria (↻ per rileggere).
   Collaboratori: dati di QUESTO browser (spazioireos_opoc) oppure un backup di Collaboratori caricato qui (solo in memoria).
   Non si scrive niente né in Dipendenti né in Collaboratori. ⚠ Diciture nuove, scritte da Claude. ===== */
function contrDipLeggi(forza){
  var C = S.contr; if (!S.utente || !db) return;
  if (C.dipStato === "leggo" || (C.dipStato === "ok" && !forza)) return;
  if (C.dipStato === "err" && !forza && Date.now() - (C.dipErrAt || 0) < 60000) return;   /* dopo un errore non riprova da solo prima di 60 s */
  C.dipStato = "leggo"; C.dipErr = "";
  db.collection("report-ore-mensile").doc(S.utente.uid).get().then(function(d){
    C.dip = d.exists ? ((d.data() || {}).dipendenti || []) : []; C.dipStato = "ok"; C.dipLetto = Date.now(); contrAggiorna(); foAggiorna();
  }).catch(function(e){ C.dipStato = "err"; C.dipErr = erroreTesto(e); C.dipErrAt = Date.now(); contrAggiorna(); });
}
/* rev 15 (24/12/2026, Fase 1, P6a; Christian: «Ok» alla proposta): incarichi dei titolari di partita IVA, collection incarichiPiva dello stesso
   progetto Firebase (la scrive l'app Titolari P.IVA), letta in SOLA LETTURA una volta e tenuta in memoria (🔄 Rileggi per rileggerla).
   Dopo un errore non riprova da solo prima di 60 s. Non si scrive niente in Titolari P.IVA. ⚠ Diciture nuove, scritte da Claude. */
function contrPivaLeggi(forza){
  var C = S.contr; if (!S.utente || !db) return;
  if (C.pivaStato === "leggo" || (C.pivaStato === "ok" && !forza)) return;
  if (C.pivaStato === "err" && !forza && Date.now() - (C.pivaErrAt || 0) < 60000) return;
  C.pivaStato = "leggo"; C.pivaErr = "";
  db.collection("incarichiPiva").get().then(function(q){
    var l = []; q.forEach(function(d){ var x = d.data() || {}; x.__id = d.id; l.push(x); });
    C.piva = l; C.pivaStato = "ok"; C.pivaLetto = Date.now(); contrAggiorna();
  }).catch(function(e){ C.pivaStato = "err"; C.pivaErr = erroreTesto(e); C.pivaErrAt = Date.now(); if (window.GSI && GSI.errori) GSI.errori.registra("database", erroreTesto(e), "incarichi P.IVA"); contrAggiorna(); });
}
function ctrNum(v){ if (v === null || v === undefined || v === "" || isNaN(Number(v))) return ""; var n = Math.round(Number(v) * 100) / 100, t = n.toFixed(2).split("."), i = t[0].replace(/\B(?=(\d{3})+(?!\d))/g, "."); return i + "," + t[1]; }
function contrPivaHtml(a){
  var C = S.contr, h = '<div class="ctr-sez"><div class="ctr-tit">💼 Da Titolari P.IVA</div>';
  if (C.pivaStato === "leggo" || C.pivaStato === "") return h + '<div class="ctr-nota">Leggo Titolari P.IVA…</div></div>';
  if (C.pivaStato === "err") return h + '<div class="ctr-nota ctr-err">Non riesco a leggere Titolari P.IVA: ' + esc(C.pivaErr) + '.</div></div>';
  var inc = (C.piva || []).filter(function(x){ return x && x.anaId === a.id; });
  inc.sort(function(x, y){ return ctrT(x.dataAvvio) - ctrT(y.dataAvvio); });
  if (!inc.length) return h + '<div class="ctr-nota">' + (a.piva ? 'Segnata «Titolare P.IVA», ma in Titolari P.IVA non c\'è ancora nessun incarico (si crea lì).' : 'Nessun incarico in Titolari P.IVA.') + '</div></div>';
  h = '<div class="ctr-sez ctr-larga"><div class="ctr-tit">💼 Da Titolari P.IVA</div>';   /* con incarichi la sezione prende tutta la larghezza: la tabella ha 11 colonne */
  h += '<div class="ctr-scroll"><table class="ctr-atti"><thead><tr><th>N.</th><th>Oggetto dell\'incarico</th><th>Qualifica / ruolo</th><th>Luogo di lavoro (ambito · struttura · comune e indirizzo)</th><th>Data contratto</th><th>Data avvio</th><th>Data conclusione</th><th>Compenso: orario o a corpo</th><th>Massimale di ore</th><th>Regime fiscale</th><th>Rivalsa / cassa</th></tr></thead><tbody>';
  inc.forEach(function(x, i){
    var luogo = [x.ambito, x.struttura, x.luogo].filter(function(v){ return v && String(v).trim(); }).join(" · ");
    var comp = x.tipoComp === "corpo" ? (ctrNum(x.importoCorpo) ? "€ " + ctrNum(x.importoCorpo) + " a corpo" : "a corpo") : (ctrNum(x.tariffa) ? "€ " + ctrNum(x.tariffa) + " l'ora" : "orario");
    var mo = x.tipoComp === "corpo" ? "" : (ctrNum(x.monteOre) ? ctrNum(x.monteOre).replace(/,00$/, "") : "non determinato");
    var riv = x.rivalsa === "inps" ? "rivalsa INPS 4%" : x.rivalsa === "cassa" ? "contributo integrativo " + (x.cassaNome ? String(x.cassaNome) : "della cassa professionale") + (ctrNum(x.cassaPct) ? " " + ctrNum(x.cassaPct).replace(/,00$/, "") + "%" : "") : "nessuna";
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(x.oggetto || "") + '</td><td>' + esc(x.qualifica || "") + '</td><td>' + esc(luogo) + '</td><td>' + esc(x.dataContratto || "") + '</td><td>' + esc(x.dataAvvio || "") + '</td><td>' + esc(x.dataConclusione || "") + '</td><td>' + esc(comp) + '</td><td>' + esc(mo) + '</td><td>' + (x.regime === "ord" ? "ordinario" : "forfettario") + '</td><td>' + esc(riv) + '</td></tr>';
  });
  h += '</tbody></table></div>';
  var oggi = ctrOggi(), inCorso = false, ultimaFine = 0, partiti = 0;
  inc.forEach(function(x){ var av = ctrT(x.dataAvvio); if (!av || av > oggi) return; partiti++; var fi = ctrT(x.dataConclusione); if (!fi || fi >= oggi) inCorso = true; else if (fi > ultimaFine) ultimaFine = fi; });
  if (partiti && !inCorso && ultimaFine && a.piva && !a.archiviata) h += ctrAvviso("Gli incarichi in Titolari P.IVA risultano tutti conclusi (l'ultimo il " + ctrTxtT(ultimaFine) + "), ma qui la scheda è segnata «Titolare P.IVA» e non è archiviata. Se non lavora più con partita IVA, togli la spunta o archivia la scheda.");
  if (inCorso && a.archiviata) h += ctrAvviso("La scheda è archiviata, ma in Titolari P.IVA c'è un incarico ancora in corso.");
  return h + '</div>';
}
function contrColDati(){
  var C = S.contr;
  if (C.colBk) return { ops: C.colBk, fonte: "backup «" + C.colBkNome + "» caricato qui" };
  var v = null; try { v = localStorage.getItem("spazioireos_opoc"); } catch (e){}
  if (!v) return null;
  try { var o = JSON.parse(v); if (Array.isArray(o)) return { ops: o, fonte: "dati di Collaboratori di questo browser" }; } catch (e){}
  return null;
}
function contrColCarica(file){
  var r = new FileReader();
  r.onload = function(){
    var o; try { o = JSON.parse(r.result); } catch (e){ window.alert("⚠️ Il file non è un backup di Collaboratori leggibile (non è JSON)."); return; }
    var ops = Array.isArray(o) ? o : (o && Array.isArray(o.operatori) ? o.operatori : null);
    if (!ops || !ops.every(function(x){ return x && typeof x === "object"; })){ window.alert("⚠️ Questo file non è un backup di Collaboratori (manca l'elenco dei collaboratori)."); return; }
    S.contr.colBk = ops; S.contr.colBkNome = file.name; contrAggiorna();
    toast("Contratti di Collaboratori letti dal backup (solo per vederli: non si salva niente).");
  };
  r.readAsText(file);
}
/* rev 8 (13/12/2026, audit del sistema contrattuale, M11, Christian: autorizzati M1-M11): avviso quando lo stato della scheda contraddice
   le date del contratto (scheda attiva e contratto finito, oppure scheda archiviata e contratto in corso). Solo avvisi: lo stato non cambia da solo.
   ⚠ Diciture nuove, scritte da Claude: i testi degli avvisi. */
function ctrT(s){ var p = dataParti(s); return (p && dataValida(s)) ? p.a * 10000 + p.m * 100 + p.g : 0; }
function ctrOggi(){ var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function ctrTxtT(t){ return pad2(t % 100) + "/" + pad2(Math.floor(t / 100) % 100) + "/" + Math.floor(t / 10000); }
function ctrDipFine(dp){   /* come effEndInt di Dipendenti: cessazione, oppure per i determinati l'ultima scadenza (proroghe comprese) */
  var c = ctrT(dp.dataCessazione); if (c) return c;
  if (dp.tipoContratto === "determinato"){ var e = ctrT(dp.scadenza); (Array.isArray(dp.proroghe) ? dp.proroghe : []).forEach(function(x){ var v = ctrT(x); if (v > e) e = v; }); return e; }
  return 0;
}
function ctrAvviso(t){ return '<div class="ctr-avv">⚠ ' + esc(t) + '</div>'; }
function contrRiga(et, v){ return (v == null || String(v).trim() === "") ? "" : '<tr><th>' + esc(et) + '</th><td>' + esc(v) + '</td></tr>'; }
function contrDipHtml(a){
  var C = S.contr, h = '<div class="ctr-sez"><div class="ctr-tit">👔 Da Dipendenti</div>';
  if (C.dipStato === "leggo" || C.dipStato === "") return h + '<div class="ctr-nota">Leggo Dipendenti…</div></div>';
  if (C.dipStato === "err") return h + '<div class="ctr-nota ctr-err">Non riesco a leggere Dipendenti: ' + esc(C.dipErr) + '.</div></div>';
  var leg = a.legami && a.legami.dip ? String(a.legami.dip) : "";
  var dp = (C.dip || []).filter(function(x){ return (leg && String(x.id) === leg) || x.anaId === a.id; })[0];
  if (!dp) return h + '<div class="ctr-nota">' + (a.dip ? 'Segnata «Dipendente», ma in Dipendenti non c\'è ancora la sua scheda (si crea lì con «+ Crea scheda»).' : 'Nessuna scheda in Dipendenti.') + '</div></div>';
  var an = dp.ana || {};
  h += '<table class="ctr-tab">' + contrRiga("Scheda in Dipendenti", dp.nome) +
    contrRiga("Tipo di contratto", dp.tipoContratto === "determinato" ? "tempo determinato" : "tempo indeterminato") +
    contrRiga("Data contratto", an.dataContratto) + contrRiga("Data avvio / assunzione", dp.dataAssunzione) +
    contrRiga("Data conclusione / scadenza", dp.tipoContratto === "determinato" ? dp.scadenza : "") +
    contrRiga("Proroghe (nuova scadenza)", (Array.isArray(dp.proroghe) ? dp.proroghe.filter(function(x){ return x && String(x).trim(); }) : []).join(" · ")) +
    contrRiga("Livello di inquadramento", dp.livello) + contrRiga("Monte ore settimanali", dp.oreSett ? String(dp.oreSett).replace(".", ",") : "") +
    contrRiga("Part / Full time", an.partFull) + contrRiga("Qualifica / ruolo", an.qualifica) + contrRiga("Ambito di lavoro", an.luogo) + contrRiga("Struttura (nome istituto / centro)", an.specificaStruttura) + contrRiga("Comune e indirizzo", an.ubicazione) +
    contrRiga("Data cessazione", dp.dataCessazione || an.cessazione) + '</table>';
  var tr = Array.isArray(dp.trasformazioni) ? dp.trasformazioni.map(function(t){ return typeof t === "string" ? { data: t } : (t || {}); }).filter(function(t){ return t.data; }) : [];
  if (tr.length){
    h += '<div class="ctr-sotto">Trasformazioni</div><ul class="ctr-lista">' + tr.map(function(t){
      var p = []; if (t.livello) p.push("livello " + t.livello); if (t.oreSett) p.push(String(t.oreSett).replace(".", ",") + " h/sett."); if (t.superminimo !== undefined && t.superminimo !== "" && t.superminimo !== null) p.push("superminimo € " + String(t.superminimo).replace(".", ",")); if (t.toIndet) p.push("a tempo indeterminato");
      return '<li>dal ' + esc(t.data) + (p.length ? ': ' + esc(p.join(", ")) : '') + '</li>';
    }).join("") + '</ul>';
  }
  var oggi = ctrOggi(), fineD = ctrDipFine(dp), avvD = ctrT(dp.dataAssunzione);
  if (fineD && fineD < oggi && a.dip && !a.archiviata) h += ctrAvviso("Il rapporto in Dipendenti risulta finito il " + ctrTxtT(fineD) + ", ma qui la scheda è segnata «Dipendente» e non è archiviata. Se non lavora più come dipendente, togli la spunta o archivia la scheda.");
  if (a.archiviata && avvD && avvD <= oggi && (!fineD || fineD >= oggi)) h += ctrAvviso("La scheda è archiviata, ma il contratto in Dipendenti risulta ancora in corso.");
  return h + '</div>';
}
function contrColHtml(a){
  var h = '<div class="ctr-sez"><div class="ctr-tit">🧾 Da Collaboratori</div>', X = contrColDati();
  if (!X) return h + '<div class="ctr-nota">I dati di Collaboratori non sono in questo browser (l\'app si usa su un altro computer). Per vederli carica un suo backup: <button class="btn btn-mini" id="btnCtrBk">📂 Carica backup di Collaboratori</button></div></div>';
  var leg = a.legami && a.legami.col ? String(a.legami.col) : "";
  var op = X.ops.filter(function(o){ return o && (o.anaId === a.id || (leg && String(o.name || "") === leg)); })[0];
  if (!op) return h + '<div class="ctr-nota">' + (a.col ? 'Segnata «Collaboratore», ma nei ' + esc(X.fonte) + ' non c\'è la sua scheda.' : 'Nessuna scheda nei ' + esc(X.fonte) + '.') + ' <button class="btn btn-mini" id="btnCtrBk">📂 Carica backup di Collaboratori</button></div></div>';
  var atti = (op.anag && Array.isArray(op.anag.atti)) ? op.anag.atti : [];
  h += '<div class="ctr-nota">Scheda «' + esc(op.name || "") + '» · ' + esc(X.fonte) + ' <button class="btn btn-mini" id="btnCtrBk">📂 Carica backup di Collaboratori</button></div>';
  if (!atti.length) return h + '<div class="ctr-nota">Nessun atto contrattuale scritto in Collaboratori.</div></div>';
  h += '<div class="ctr-scroll"><table class="ctr-atti"><thead><tr><th>N.</th><th>Tipo atto</th><th>Qualifica / ruolo</th><th>Luogo di lavoro (ambito · struttura · comune e indirizzo)</th><th>Data contratto</th><th>Data avvio</th><th>Data conclusione</th><th>Importo · compenso: orario o a corpo</th><th>Massimale di ore</th></tr></thead><tbody>';
  atti.forEach(function(at, i){
    at = at || {};
    var luogo = [at.tipoAmbito, at.struttura, at.comuneIndirizzo].filter(function(x){ return x && String(x).trim(); }).join(" · ");
    var imp = (at.importoOC ? "€ " + String(at.importoOC).replace(".", ",") : "") + (at.corpoOrario ? (at.importoOC ? " " : "") + String(at.corpoOrario).toLowerCase() : "");
    var concl = (at.dataConclusione || "") + (at.dataProrogaTacita ? " (proroga tacita fino al " + at.dataProrogaTacita + ")" : "");
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(at.tipoAtto || "") + '</td><td>' + esc(at.qualifica || "") + '</td><td>' + esc(luogo) + '</td><td>' + esc(at.dataContratto || "") + '</td><td>' + esc(at.dataAvvio || "") + '</td><td>' + esc(concl) + '</td><td>' + esc(imp) + '</td><td>' + esc(at.monteOreTot ? String(at.monteOreTot).replace(".", ",") : "non determinato") + '</td></tr>';
  });
  h += '</tbody></table></div>';
  /* rev 8 (M11): atti in vigore oggi (la proroga tacita, se spuntata, sposta la fine) */
  var oggi = ctrOggi(), inCorso = false, ultimaFine = 0, partiti = 0;
  atti.forEach(function(at){
    at = at || {}; var av = ctrT(at.dataAvvio); if (!av || av > oggi) return; partiti++;
    var pt = (at.prorogaFlag === true || (at.prorogaFlag !== false && at.dataProrogaTacita)) ? ctrT(at.dataProrogaTacita) : 0;
    var fi = pt || ctrT(at.dataConclusione);
    if (!fi || fi >= oggi) inCorso = true; else if (fi > ultimaFine) ultimaFine = fi;
  });
  if (partiti && !inCorso && ultimaFine && a.col && !a.archiviata) h += ctrAvviso("Gli atti in Collaboratori risultano tutti conclusi (l'ultimo il " + ctrTxtT(ultimaFine) + "), ma qui la scheda è segnata «Collaboratore» e non è archiviata. Se non collabora più, togli la spunta o archivia la scheda.");
  if (inCorso && a.archiviata) h += ctrAvviso("La scheda è archiviata, ma in Collaboratori c'è un atto ancora in corso.");
  return h + '</div>';
}
function contrHtml(a){
  var C = S.contr;
  return '<div class="ctr-testa"><span>📄 Contratti (sola lettura)</span>' +
    (C.dipStato === "ok" ? '<span class="ctr-letti">Dipendenti letto alle ' + pad2(new Date(C.dipLetto).getHours()) + '.' + pad2(new Date(C.dipLetto).getMinutes()) + '</span>' : '') +
    (C.pivaStato === "ok" ? '<span class="ctr-letti">Titolari P.IVA letto alle ' + pad2(new Date(C.pivaLetto).getHours()) + '.' + pad2(new Date(C.pivaLetto).getMinutes()) + '</span>' : '') +
    '<button class="btn btn-mini" id="btnCtrRil" title="Rilegge i contratti da Dipendenti, Collaboratori e Titolari P.IVA">🔄 Rileggi</button></div>' +
    '<div class="ctr-corpo">' + contrDipHtml(a) + contrColHtml(a) + contrPivaHtml(a) + '</div>' +
    '<div class="ctr-nota">Si cambiano solo nelle loro app: qui si vedono e basta.</div>';
}
function contrLega(){
  var b = document.getElementById("btnCtrRil"); if (b) b.onclick = function(){ contrDipLeggi(true); contrPivaLeggi(true); contrAggiorna(); };
  var k = document.getElementById("btnCtrBk"); if (k) k.onclick = function(){ scegliFile(contrColCarica); };
}
function contrAggiorna(){
  var box = document.getElementById("contratti"), a = scheda(S.sel);
  if (!box || !a) return; box.innerHTML = contrHtml(a); contrLega();
}

/* ===== rev 16 (24/12/2026, Fase 1, C2; Christian: «Nu*» alla proposta): collegamento fra la persona e il suo account di Fogli ore.
   Si salva nella scheda come legami.fo = codice (uid) dell'account. Gli account si leggono in SOLA LETTURA dalla collection users dello stesso
   progetto Firebase (l'amministratore può leggerla), una volta, e si tengono in memoria. In Fogli ore non si scrive niente.
   Proposta: prima l'account già agganciato in Dipendenti (dp.foUid della scheda collegata), poi l'unico account con lo stesso nome.
   Niente si collega da solo: si sceglie dalla tendina o si preme «✅ Collega»; si scrive col 💾. ⚠ Diciture nuove, scritte da Claude. ===== */
var FO_RUOLI_LEGA = ["worker", "editor", "disabled"];
function foLeggi(forza){
  var F = S.fo; if (!S.utente || !db) return;
  if (F.stato === "leggo" || (F.stato === "ok" && !forza)) return;
  if (F.stato === "err" && !forza && Date.now() - (F.errAt || 0) < 60000) return;   /* dopo un errore non riprova da solo prima di 60 s */
  F.stato = "leggo"; F.err = "";
  db.collection("users").get().then(function(q){
    var m = {};
    q.forEach(function(d){
      var u = d.data() || {}, r = String(u.role == null ? "" : u.role).trim().toLowerCase();
      if (FO_RUOLI_LEGA.indexOf(r) < 0) return;
      var cog = String(u.cognome || "").replace(/\s+/g, " ").trim().toUpperCase(), nom = String(u.nome || "").replace(/\s+/g, " ").trim().toUpperCase();
      var nome = (cog && nom) ? cog + " " + nom : String(u.name || "").replace(/\s+/g, " ").trim().toUpperCase() || cog || nom;
      m[d.id] = { nome: nome, email: String(u.email || ""), ruolo: r };
    });
    F.utenti = m; F.stato = "ok"; F.letto = Date.now(); foAggiorna();
  }).catch(function(e){ F.stato = "err"; F.err = erroreTesto(e); F.errAt = Date.now(); foAggiorna(); });
}
function foDoppi(a){
  var u = a && a.legami && a.legami.fo; if (!u) return [];
  return elenco().filter(function(x){ return x.id !== a.id && x.legami && x.legami.fo === u; });
}
function foUsato(uid, escludiId){ return elenco().some(function(x){ return x.id !== escludiId && x.legami && x.legami.fo === uid; }); }
function foEtich(uid){
  var u = S.fo.utenti && S.fo.utenti[uid]; if (!u) return "";
  return (u.nome || "(senza nome)") + (u.email ? " · " + u.email : "") + (u.ruolo === "editor" ? " (editor)" : u.ruolo === "disabled" ? " (disattivato)" : "");
}
function foDipUid(a){   /* l'account già agganciato in Dipendenti (ver158) alla scheda collegata */
  var leg = a.legami && a.legami.dip; if (!leg || !S.contr.dip) return "";
  var dp = S.contr.dip.filter(function(d){ return d && String(d.id) === String(leg); })[0];
  return dp && dp.foUid ? String(dp.foUid) : "";
}
function foProposta(a){
  var F = S.fo; if (F.stato !== "ok" || !F.utenti) return null;
  var du = foDipUid(a);
  if (du && F.utenti[du] && !foUsato(du, a.id)) return { uid: du, da: "dip" };
  var k = chiaveNome(a.cognome, a.nome); if (!k) return null;
  var tr = Object.keys(F.utenti).filter(function(uid){ return chiaveNome(F.utenti[uid].nome, "") === k; });
  var liberi = tr.filter(function(uid){ return !foUsato(uid, a.id); });
  if (tr.length > 1) return { ambiguo: tr.length };
  if (liberi.length === 1) return { uid: liberi[0], da: "nome" };
  if (tr.length === 1) return { usato: tr[0] };
  return { nessuno: true };
}
function foHtml(a){
  var F = S.fo, leg = (a.legami && a.legami.fo) || "";
  var h = '<div class="grp-tit">🔗 Account di Fogli ore' + (F.stato === "ok" ? '<span class="fo-letto">letto alle ' + pad2(new Date(F.letto).getHours()) + '.' + pad2(new Date(F.letto).getMinutes()) + '</span>' : '') +
    '<button class="btn btn-mini fo-ril" id="btnFoRil" title="Rilegge gli account da Fogli ore">🔄 Rileggi</button></div><div class="fo-corpo">';
  if (F.stato === "leggo" || F.stato === "") return h + '<div class="ctr-nota">Leggo gli account di Fogli ore…</div></div>';
  if (F.stato === "err") return h + '<div class="avv avv-rosso">Non riesco a leggere gli account di Fogli ore: ' + esc(F.err) + '.</div>' +
    (leg ? '<div class="ctr-nota">Collegata all\'account con codice ' + esc(leg) + '.</div>' : '') + '</div>';
  var ids = Object.keys(F.utenti || {}).sort(function(x, y){ return String(F.utenti[x].nome).localeCompare(String(F.utenti[y].nome)); });
  var opz = '<option value="">— nessun account —</option>';
  if (leg && !F.utenti[leg]) opz += '<option value="' + esc(leg) + '" selected>(account non trovato in Fogli ore: ' + esc(leg) + ')</option>';
  ids.forEach(function(uid){ var alt = foUsato(uid, a.id); opz += '<option value="' + esc(uid) + '"' + (uid === leg ? " selected" : "") + '>' + esc(foEtich(uid)) + (alt ? " — già collegato a un'altra persona" : "") + '</option>'; });
  h += '<div class="grp-campi"><label class="fld fld-fo"><span>Account di questa persona in Fogli ore</span><select id="selFo">' + opz + '</select></label></div>';
  if (leg){
    if (!F.utenti[leg]) h += '<div class="avv avv-giallo">L\'account collegato non c\'è più fra gli operatori di Fogli ore (cancellato o con un altro ruolo): scegline un altro o togli il collegamento.</div>';
    else {
      h += '<div class="ctr-nota fo-ok">✅ Collegata: le app la riconosceranno da questo account, anche se il nome è scritto in modo diverso.</div>';
      if (chiaveNome(F.utenti[leg].nome, "") !== chiaveNome(a.cognome, a.nome)) h += '<div class="avv avv-giallo">In Fogli ore il nome è «' + esc(F.utenti[leg].nome) + '»: controlla che sia proprio questa persona.</div>';
    }
    var du = foDipUid(a); if (du && du !== leg) h += '<div class="avv avv-giallo">In Dipendenti questa persona è agganciata a un altro account di Fogli ore (' + esc(foEtich(du) || du) + ').</div>';
    var dop = foDoppi(a); if (dop.length) h += '<div class="avv avv-rosso">Lo stesso account è collegato anche a ' + esc(dop.map(function(x){ return nomeIntero(x) || x.id; }).join(", ")) + ': non si può salvare finché non lo togli da una delle due.</div>';
  } else {
    var p = foProposta(a);
    if (p && p.uid) h += '<div class="fo-prop"><span>Proposta: <b>' + esc(foEtich(p.uid)) + '</b> ' + (p.da === "dip" ? '(già agganciato in Dipendenti)' : '(stesso nome)') + '</span><button class="btn btn-mini" id="btnFoProp" data-uid="' + esc(p.uid) + '">✅ Collega</button></div>';
    else if (p && p.ambiguo) h += '<div class="avv avv-giallo">In Fogli ore ci sono ' + p.ambiguo + ' account con questo nome: scegli tu quello giusto dalla tendina.</div>';
    else if (p && p.usato) h += '<div class="ctr-nota">L\'account con questo nome è già collegato a un\'altra persona.</div>';
    else h += '<div class="ctr-nota">In Fogli ore non c\'è nessun account con questo nome. Se la persona compila i fogli ore con un nome diverso, sceglilo dalla tendina.</div>';
  }
  return h + '</div>';
}
function foScegli(uid){
  var a = scheda(S.sel); if (!a) return;
  a.legami = a.legami || {};
  if (uid) a.legami.fo = uid; else delete a.legami.fo;
  segnaSporca(a.id); foAggiorna(); aggiornaAvvisi();
}
function foLega(){
  var r = document.getElementById("btnFoRil"); if (r) r.onclick = function(){ foLeggi(true); foAggiorna(); };
  var s = document.getElementById("selFo"); if (s) s.onchange = function(){ foScegli(s.value); };
  var p = document.getElementById("btnFoProp"); if (p) p.onclick = function(){ foScegli(p.getAttribute("data-uid")); };
}
function foAggiorna(){
  var box = document.getElementById("fobox"), a = scheda(S.sel);
  if (!box || !a) return; box.innerHTML = foHtml(a); foLega();
}
function foMostra(a){ return !!(a && (a.dip || a.col || (a.legami && a.legami.fo))); }
/* «🔗 Collega gli account di Fogli ore»: per tutte le schede non archiviate (dipendenti o collaboratori) senza collegamento, la proposta unica. */
function foCollegaTutti(){
  if (S.fo.stato !== "ok"){
    if (S.fo.stato !== "leggo") foLeggi(true);
    toast("Leggo gli account di Fogli ore: riprova fra un attimo.", "#b45309");
    return;
  }
  var si = [], amb = [], no = [];
  elenco().filter(function(a){ return !a.archiviata && (a.dip || a.col) && !(a.legami && a.legami.fo); }).sort(ordina).forEach(function(a){
    var p = foProposta(a);
    if (p && p.uid && !si.some(function(x){ return x.uid === p.uid; })) si.push({ a: a, uid: p.uid, da: p.da });
    else if (p && p.ambiguo) amb.push(nomeIntero(a) + " (" + p.ambiguo + " account con questo nome)");
    else no.push(nomeIntero(a) || a.id);
  });
  if (!si.length){ window.alert("Nessun collegamento da proporre." + (amb.length ? "\n\nDa scegliere a mano (nome di più account):\n• " + amb.join("\n• ") : "")); return; }
  var t = "Collego questi account di Fogli ore? (" + si.length + ")\n\n• " + si.map(function(x){ return nomeIntero(x.a) + " → " + foEtich(x.uid) + (x.da === "dip" ? " (da Dipendenti)" : ""); }).join("\n• ");
  if (amb.length) t += "\n\nDa scegliere a mano nella scheda (nome di più account):\n• " + amb.join("\n• ");
  if (no.length) t += "\n\nSenza un account con lo stesso nome: " + no.length + ".";
  t += "\n\nNiente si scrive finché non premi 💾 Salva.";
  if (!window.confirm(t)) return;
  si.forEach(function(x){ x.a.legami = x.a.legami || {}; x.a.legami.fo = x.uid; S.sporche[x.a.id] = 1; });
  render(); toast(si.length + (si.length === 1 ? " persona collegata" : " persone collegate") + " al suo account di Fogli ore: ora premi 💾 Salva.", "#b45309");
}

/* ===== modale ===== */
function apriModale(h){ var m = document.getElementById("modale"); document.getElementById("modale-corpo").innerHTML = h; m.classList.add("on"); }
function chiudiModale(){ document.getElementById("modale").classList.remove("on"); }

/* ===== disegno ===== */
function ordina(a, b){ return nomeIntero(a).localeCompare(nomeIntero(b)) || String(a.id).localeCompare(String(b.id)); }
function visibili(){
  var q = senzaAccenti(S.cerca).toUpperCase().trim();
  return elenco().filter(function(a){
    if (S.filtro === "arch"){ if (!a.archiviata) return false; }
    else {
      if (a.archiviata) return false;
      if (S.filtro === "dip" && !a.dip) return false;
      if (S.filtro === "col" && !a.col) return false;
      if (S.filtro === "entr" && !(a.dip && a.col)) return false;
      if (S.filtro === "piva" && !a.piva) return false;
      if (S.filtro === "nessuna" && (a.dip || a.col || a.piva)) return false;
    }
    if (!q) return true;
    return senzaAccenti(nomeIntero(a) + " " + (a.cf || "") + " " + (a.codice || "")).toUpperCase().indexOf(q) >= 0;
  }).sort(ordina);
}
function contatori(){
  var c = { tutti: 0, dip: 0, col: 0, piva: 0, entr: 0, nessuna: 0, arch: 0 };
  elenco().forEach(function(a){ if (a.archiviata){ c.arch++; return; } c.tutti++; if (a.dip) c.dip++; if (a.col) c.col++; if (a.piva) c.piva++; if (a.dip && a.col) c.entr++; if (!a.dip && !a.col && !a.piva) c.nessuna++; });
  return c;
}
function rigaElenco(a){
  var b = (a.dip ? '<span class="cat cat-d" title="Dipendente">D</span>' : '') + (a.col ? '<span class="cat cat-c" title="Collaboratore">C</span>' : '') + (a.piva ? '<span class="cat cat-p" title="Titolare di partita IVA">P</span>' : '');
  var mod = S.sporche[a.id] ? '<span class="pall" title="Modifiche non salvate">●</span>' : '';
  var att = (a.diff && a.diff.length) ? '<span class="att-mini" title="Dati da controllare">⚠</span>' : '';
  return '<button class="voce' + (S.sel === a.id ? ' sel' : '') + (a.archiviata ? ' arch' : '') + '" data-id="' + esc(a.id) + '"><span class="v-nome">' + (esc(nomeIntero(a)) || '<i>(senza nome)</i>') + '</span>' +
    '<span class="v-sotto">' + esc(a.codice || "—") + b + att + mod + '</span></button>';
}
function aggiornaRigaElenco(id){
  var el = document.querySelector('.voce[data-id="' + id + '"]'); var a = scheda(id);
  if (el && a){ var t = document.createElement("div"); t.innerHTML = rigaElenco(a); el.replaceWith(t.firstChild); }
}
function aggiornaBarra(){
  var n = Object.keys(S.sporche).length, b = document.getElementById("btnSalva");
  if (b){ b.disabled = !n || S.salvando; b.textContent = S.salvando ? "Salvo…" : (n ? "💾 Salva (" + n + ")" : "💾 Salva"); b.classList.toggle("acceso", !!n); }
}
function aggiornaSegnoCF(){
  var a = scheda(S.sel), in_ = document.querySelector('[data-campo="cf"]'); if (!a || !in_) return;
  var lab = in_.closest(".fld").querySelector("span"); if (!lab) return;
  var vecchio = lab.querySelector(".cf-ok,.cf-no"); if (vecchio) vecchio.remove();
  if (a.cf){ var s = document.createElement("span"); s.className = cfValido(a.cf) ? "cf-ok" : "cf-no"; s.textContent = cfValido(a.cf) ? "✓" : "✗"; if (!cfValido(a.cf)) s.title = "La lettera di controllo non torna"; lab.appendChild(s); }
}
function aggiornaAvvisi(){
  var a = scheda(S.sel); var box = document.getElementById("avvisi"); if (!box || !a) return;
  box.innerHTML = htmlAvvisi(a);
}
function htmlAvvisi(a){
  var p = problemi(a), w = avvisi(a), h = "";
  if (p.length) h += '<div class="avv avv-rosso"><b>Non si può salvare finché:</b> ' + p.map(esc).join(" · ") + '</div>';
  if (w.length) h += '<div class="avv avv-giallo"><b>Da controllare:</b> ' + w.map(esc).join(" · ") + '</div>';
  return h;
}
function htmlScheda(a){
  if (!a) return '<div class="vuota">Scegli una persona dall\'elenco, oppure premi <b>➕ Nuova persona</b>.</div>';
  var h = '<div class="sch-testa"><span class="sch-nome">' + (esc(nomeIntero(a)) || '<i>(senza nome)</i>') + '</span>' + (a.archiviata ? '<span class="tag-arch">ARCHIVIATA</span>' : '') + '</div>';
  h += '<div class="sch-ident">' +
    '<label class="fld"><span>Codice operatore (automatico)</span><input class="ro" value="' + esc(a.codice || "") + '" placeholder="si assegna al salvataggio" disabled title="3 lettere del cognome più una cifra: si assegna da solo al primo salvataggio e poi non cambia più, anche se cambia il cognome."></label>' +
    '<label class="fld"><span>Identificativo interno</span><input class="ro" value="' + esc(a.id) + '" disabled title="Non cambia mai: è il legame con le app Dipendenti e Collaboratori."></label>' +
    '<div class="fld fld-cats"><span>Categoria</span><div class="cats"><label class="chk"><input type="checkbox" data-cat="dip"' + (a.dip ? " checked" : "") + '> Dipendente</label><label class="chk"><input type="checkbox" data-cat="col"' + (a.col ? " checked" : "") + '> Collaboratore</label><label class="chk"><input type="checkbox" data-cat="piva"' + (a.piva ? " checked" : "") + '> Titolare P.IVA</label></div></div>' +
    '<div class="fld"><span>Ultimo salvataggio</span><div class="ro-txt">' + (a.modificata ? esc(quando(a.modificata)) : "mai salvata") + '</div></div></div>';
  h += '<div id="avvisi">' + htmlAvvisi(a) + '</div>';
  if (a.diff && a.diff.length){
    h += '<div class="diff-box"><b>⚠ Da controllare: l\'altra app aveva un dato diverso</b>';
    a.diff.forEach(function(d, i){
      h += '<div class="diff-riga"><span><b>' + esc(etichetta(d.campo)) + '</b>: qui «' + esc(a[d.campo] || "") + '» · in ' + esc(d.fonte) + ' «' + esc(d.valore) + '»</span>' +
        '<button class="btn btn-mini" data-diffusa="' + i + '">✅ Usa quello di ' + esc(d.fonte) + '</button><button class="btn btn-mini" data-diffign="' + i + '">📌 Tieni questo</button></div>';
    });
    h += '</div>';
  }
  GRUPPI.forEach(function(g){
    h += '<div class="grp"><div class="grp-tit">' + esc(g[0]) + (g[0] === "Domicilio" ? '<button class="btn btn-mini btn-dom" id="btnDom" title="Copia indirizzo, CAP e comune dalla residenza al domicilio">🏠 Domicilio = residenza</button>' : '') + '</div><div class="grp-campi">';
    g[1].forEach(function(k){
      var t = tipoDi(k), v = a[k] || "";
      if (t === "sesso"){
        h += '<label class="fld"><span>' + esc(etichetta(k)) + '</span><select data-campo="' + k + '"><option value=""' + (!v ? " selected" : "") + '>—</option><option value="M"' + (v === "M" ? " selected" : "") + '>M</option><option value="F"' + (v === "F" ? " selected" : "") + '>F</option></select></label>';
      } else {
        var extra = t === "cf" ? '<button class="btn btn-mini" id="btnCF" title="Calcola dal cognome, nome, data e luogo di nascita e sesso">🧮 Calcola</button>' : "";
        var stato = (t === "cf" && v) ? (cfValido(v) ? '<span class="cf-ok">✓</span>' : '<span class="cf-no" title="La lettera di controllo non torna">✗</span>') : "";
        h += '<label class="fld' + (t === "cf" ? " fld-cf" : "") + '"><span>' + esc(etichetta(k)) + stato + '</span><span class="in-riga"><input data-campo="' + k + '" value="' + esc(v) + '"' +
          (t === "data" ? ' placeholder="gg/mm/aaaa" inputmode="numeric"' : t === "cap" ? ' inputmode="numeric" maxlength="5"' : t === "email" ? ' type="email" autocomplete="off"' : ' autocomplete="off"') + '>' + extra + '</span></label>';
      }
    });
    h += '</div></div>';
  });
  if (a.piva || a.partitaIva || a.ragSoc || a.pec){   /* rev 10 */
    h += '<div class="grp"><div class="grp-tit">Titolare di partita IVA</div><div class="grp-campi">';
    CAMPI_PIVA.forEach(function(c){
      var k = c[0], v = a[k] || "", st = (k === "partitaIva" && v) ? (pivaValida(v) ? '<span class="cf-ok">✓</span>' : '<span class="cf-no" title="La cifra di controllo non torna">✗</span>') : "";
      h += '<label class="fld"><span>' + esc(c[1]) + st + '</span><span class="in-riga"><input data-campo="' + k + '" value="' + esc(v) + '"' + (c[2] === "piva" ? ' inputmode="numeric" maxlength="11"' : c[2] === "email" ? ' type="email" autocomplete="off"' : ' autocomplete="off"') + '></span></label>';
    });
    h += '</div></div>';
  }
  if (foMostra(a)) h += '<div class="grp grp-fo" id="fobox">' + foHtml(a) + '</div>';   /* rev 16 */
  h += '<div class="grp grp-ctr" id="contratti">' + contrHtml(a) + '</div>';
  h += '<div class="sch-azioni"><button class="btn" id="btnArch">' + (a.archiviata ? "↩️ Riattiva" : "🗄️ Archivia") + '</button>' +
       (S.sporche[a.id] ? '<button class="btn btn-annulla-main" id="btnAnnulla">↶ Annulla le modifiche di questa scheda</button>' : '') + '</div>';
  return h;
}
function render(){
  var app = document.getElementById("app");
  if (!fbOk){ app.innerHTML = '<div class="accesso"><div class="avv avv-rosso">Firebase non si è caricato: controlla la linea e ricarica la pagina.</div></div>'; return; }
  if (!S.utente){ app.innerHTML = htmlAccesso(); legaAccesso(); return; }
  if (S.utente.email !== ADMIN_MAIL){
    app.innerHTML = '<div class="accesso"><h1>Anagrafiche</h1><div class="avv avv-rosso">Accesso non consentito: Anagrafiche è solo per l\'amministrazione.</div>' +
      '<p class="mod-txt">Questo browser è entrato con un altro account (' + esc(S.utente.email) + '), per esempio in Fogli ore in un\'altra scheda. Quella scheda resta aperta e funziona.</p>' +
      '<button class="btn" id="btnAltro">🔑 Entra come amministratore</button></div>';
    document.getElementById("btnAltro").onclick = function(){ S.utente = null; render(); };
    return;
  }
  var c = contatori();
  var h = '<header class="testa"><div class="tit"><span class="logo">🗂</span><div><div class="t1">Anagrafiche</div><div class="t2">Spazio Ireos · archivio unico di dipendenti e collaboratori</div></div><span class="rev">' + esc(REV) + ' · ' + esc(REV_DATA) + '</span>' +
    '<button class="btn btn-salva" id="btnSalva" disabled>💾 Salva</button></div>' +   /* rev 11: in alto a destra, rosso vivo con scritta gialla */
    '<div class="azioni"><button class="btn" id="btnNuova">➕ Nuova persona</button>' +
    '<button class="btn" id="btnDaDip">⬅️ Trasferisci da Dipendenti</button><button class="btn" id="btnDaColQui">⬅️ Trasferisci da Collaboratori (questo browser)</button><button class="btn" id="btnDaCol">⬅️ Trasferisci da Collaboratori (backup)</button><button class="btn" id="btnDaXls">⬅️ Importa da Excel</button><button class="btn" id="btnFoTutti">🔗 Collega gli account di Fogli ore</button>' +
    '<button class="btn" id="btnExcel">📊 Excel</button><button class="btn" id="btnBackup">📥 Backup</button><button class="btn" id="btnRipr">📂 Ripristina backup</button><button class="btn" id="btnEsci">🚪 Esci</button></div></header>';
  if (S.errore) h += '<div class="avv avv-rosso fascia">' + esc(S.errore) + ' <button class="btn btn-mini" id="btnRileggi">🔄 Rileggi</button></div>';
  if (!S.caricato && !S.errore) h += '<div class="fascia carica">Leggo l\'archivio…</div>';
  h += '<div class="corpo"><aside class="lista"><input class="cerca" id="cerca" placeholder="🔎 Cerca: cognome, nome, codice fiscale o codice" value="' + esc(S.cerca) + '">' +
    '<div class="filtri">' + [["tutti", "Tutti", c.tutti], ["dip", "Dipendenti", c.dip], ["col", "Collaboratori", c.col], ["piva", "Titolari P.IVA", c.piva], ["entr", "Dipendenti e collaboratori", c.entr], ["nessuna", "Senza categoria", c.nessuna], ["arch", "Archiviate", c.arch]]
      .map(function(f){ return '<button class="filtro' + (S.filtro === f[0] ? ' on' : '') + '" data-filtro="' + f[0] + '">' + f[1] + ' <b>' + f[2] + '</b></button>'; }).join("") + '</div>' +
    '<div class="voci" id="voci">' + visibili().map(rigaElenco).join("") + (S.caricato && !visibili().length ? '<div class="vuota">Nessuna persona.</div>' : '') + '</div></aside>' +
    '<main class="scheda" id="scheda">' + htmlScheda(scheda(S.sel)) + '</main></div>';
  h += '<div class="legenda">Le caselle gialle con il bordo ambra si scrivono <b>solo qui</b>: le app Dipendenti, Collaboratori e Titolari P.IVA leggono questi dati (e li mostrano in grigio, senza poterli cambiare). Le modifiche arrivano nell\'archivio solo col 💾 Salva.</div>';
  app.innerHTML = h; legaApp(); aggiornaBarra();
  if (S.sel && scheda(S.sel)){ contrLega(); foLega(); contrDipLeggi(false); contrPivaLeggi(false); if (foMostra(scheda(S.sel))) foLeggi(false); }
}
function htmlAccesso(){
  return '<div class="accesso"><h1>🗂 Anagrafiche</h1><p class="mod-txt">Archivio unico delle anagrafiche di dipendenti e collaboratori. Accesso riservato all\'amministrazione.</p>' +
    '<label class="fld"><span>Email</span><input id="lgMail" type="email" autocomplete="username"></label><label class="fld"><span>Password</span><input id="lgPwd" type="password" autocomplete="current-password"></label>' +
    '<button class="btn btn-salva acceso" id="lgOk">Entra</button><div id="lgErr" class="lg-err"></div><span class="rev">' + esc(REV) + ' · ' + esc(REV_DATA) + '</span></div>';
}
function legaAccesso(){
  var ok = function(){
    var m = document.getElementById("lgMail").value.trim(), p = document.getElementById("lgPwd").value;
    auth.signInWithEmailAndPassword(m, p).catch(function(e){
      var c = (e && e.code) || ""; var t = /invalid-email/.test(c) ? "L'indirizzo email non è scritto bene." : /user-not-found|wrong-password|invalid-credential|invalid-login/.test(c) ? "Email o password sbagliate." : /network/.test(c) ? "Non c'è collegamento: riprova quando torna la linea." : "Accesso non riuscito.";
      document.getElementById("lgErr").textContent = t;
    });
  };
  document.getElementById("lgOk").onclick = ok;
  document.getElementById("lgPwd").onkeydown = function(e){ if (e.key === "Enter") ok(); };
}
function legaApp(){
  var on = function(id, f){ var el = document.getElementById(id); if (el) el.onclick = f; };
  on("btnSalva", salva); on("btnNuova", nuova); on("btnDaDip", daDipendenti); on("btnExcel", excel); on("btnBackup", backup); on("btnRileggi", carica);
  on("btnDaCol", function(){ scegliFile(daCollaboratori); }); on("btnDaColQui", daCollaboratoriQui); on("btnRipr", function(){ scegliFile(ripristina); });
  on("btnDaXls", function(){ scegliFile(importaExcel, ".xlsx,.xls,.xlsm,.ods,.csv"); });
  on("btnFoTutti", foCollegaTutti);   /* rev 16 */
  on("btnEsci", function(){ if (Object.keys(S.sporche).length && !window.confirm("⚠️ Ci sono modifiche NON salvate: uscendo si perdono. Esco lo stesso?")) return; S.sporche = {}; auth.signOut(); });
  on("btnCF", calcolaCF); on("btnDom", domComeRes); on("btnArch", archivia); on("btnAnnulla", annullaModifiche);
  var cerca = document.getElementById("cerca");
  if (cerca) cerca.oninput = function(){ S.cerca = cerca.value; document.getElementById("voci").innerHTML = visibili().map(rigaElenco).join("") || '<div class="vuota">Nessuna persona.</div>'; };
  document.querySelectorAll(".filtro").forEach(function(b){ b.onclick = function(){ S.filtro = b.getAttribute("data-filtro"); render(); }; });
  var voci = document.getElementById("voci");
  if (voci) voci.onclick = function(e){ var b = e.target.closest(".voce"); if (!b) return; S.sel = b.getAttribute("data-id"); render(); };
  var sch = document.getElementById("scheda");
  if (sch){
    sch.oninput = function(e){ var k = e.target.getAttribute("data-campo"); if (!k) return;
      var t = tipoDi(k); if (t === "nome" || t === "maiu" || t === "cf"){ var pos = e.target.selectionStart; e.target.value = normValore(k, e.target.value); try { e.target.setSelectionRange(pos, pos); } catch (er){} }
      cambiaCampo(k, e.target.value); var nm = document.querySelector(".sch-nome"); var a = scheda(S.sel); if (nm && a && (k === "cognome" || k === "nome")) nm.textContent = nomeIntero(a) || "(senza nome)"; };
    sch.onchange = function(e){
      var k = e.target.getAttribute("data-campo"), cat = e.target.getAttribute("data-cat");
      if (cat){ cambiaCategoria(cat, e.target.checked); return; }
      if (k){ cambiaCampo(k, e.target.value); aggiornaAvvisi(); if (tipoDi(k) === "cf") aggiornaSegnoCF(); }   /* niente render(): ridisegnare qui farebbe perdere il clic su 💾 appena dopo */
    };
    sch.onclick = function(e){ var u = e.target.getAttribute("data-diffusa"), g = e.target.getAttribute("data-diffign"); if (u != null) diffUsa(parseInt(u, 10)); if (g != null) diffIgnora(parseInt(g, 10)); };
  }
}
function scegliFile(f, acc){ var i = document.createElement("input"); i.type = "file"; i.accept = acc || ".json,application/json"; i.onchange = function(){ if (i.files && i.files[0]) f(i.files[0]); }; i.click(); }
document.addEventListener("keydown", function(e){ if (e.key === "Escape") chiudiModale(); });

if (fbOk){
  auth.onAuthStateChanged(function(u){
    S.utente = u ? { uid: u.uid, email: u.email } : null;
    S.schede = {}; S.orig = {}; S.sporche = {}; S.sel = null; S.caricato = false;
    S.contr = { dip: null, dipErr: "", dipStato: "", dipLetto: 0, colBk: null, colBkNome: "", piva: null, pivaErr: "", pivaStato: "", pivaLetto: 0 };
    S.fo = { utenti: null, stato: "", err: "", errAt: 0, letto: 0 };   /* rev 16 */
    render();
    if (u && u.email === ADMIN_MAIL) carica();
  });
} else render();

/* rev 13 (19/12/2026, Christian: colori dei pulsanti uguali in tutte le app — Excel verde RAL 6037, Word blu RAL 5005, Elimina rosso #960018,
   Annulla morello con scritta gialla, gli altri tortora con scritta morello; restano come sono Salva, Annulla già morello, «Entra», l'elenco
   delle persone e i filtri; scelta «B»: anche la testata segue le regole nuove). Uguale a Collaboratori rev 39 e Titolari P.IVA rev 11. */
(function(){
var st=document.createElement('style');st.textContent=
'button[data-col=xls]:not(:disabled){background:#008B29!important;color:#fff!important;box-shadow:inset 0 0 0 2px #00611d!important;border-color:#00611d!important;font-weight:700!important}'+
'button[data-col=doc]:not(:disabled){background:#154889!important;color:#fff!important;box-shadow:inset 0 0 0 2px #0e3460!important;border-color:#0e3460!important;font-weight:700!important}'+
'button[data-col=del]:not(:disabled){background:#960018!important;color:#fff!important;box-shadow:inset 0 0 0 2px #5e000f!important;border-color:#5e000f!important;font-weight:700!important}'+
'button[data-col=ann]:not(:disabled){background:#5b2a6b!important;color:#ffe600!important;box-shadow:inset 0 0 0 2px #3b1846!important;border-color:#3b1846!important;font-weight:800!important}'+
'button[data-col=alt]:not(:disabled){background:#d8cdb0!important;color:#5b2a6b!important;box-shadow:inset 0 0 0 2px #a08f65!important;border-color:#a08f65!important;font-weight:700!important}'+
'button[data-col=xls]:disabled,button[data-col=doc]:disabled,button[data-col=del]:disabled,button[data-col=alt]:disabled,button[data-col=ann]:disabled{background:#e5e7eb!important;color:#9ca3af!important;border-color:#cbd5e1!important;box-shadow:none!important}';
document.head.appendChild(st);
function colTipo(b){
 var t=(b.innerText||b.textContent||'').replace(/\s+/g,' ').replace(/^\s+|\s+$/g,''),ti=b.title||'',bg=getComputedStyle(b).backgroundColor.replace(/\s/g,'');
 if(b.hasAttribute('data-col-tieni'))return 'keep';
 if(/btn-salva|btn-annulla-main|\bvoce\b|\bfiltro\b/.test(b.className))return 'keep';               /* Salva rosso (anche «Entra»), Annulla morello, elenco delle persone */
 if(bg==='rgb(225,6,0)'||bg==='rgb(91,42,107)')return 'keep';
 if(/Annulla/.test(t))return 'ann';                                                       /* «Annulla, se presente, sia sempre morello» */
 if(!t)return 'keep';
 if(/Excel|xlsx/i.test(t))return 'xls';
 if(/Word|docx|Genera contratto/i.test(t))return 'doc';
 if(/Elimina|\ud83d\uddd1|Svuota|^Togli|Cancella|Rimuovi/.test(t))return 'del';
 return 'alt';
}
var att=false;
function colGiro(){att=false;var bs=document.querySelectorAll('button');for(var i=0;i<bs.length;i++){var b=bs[i],t=b.textContent+'|'+b.title+'|'+b.className;if(b.getAttribute('data-colt')===t&&b.hasAttribute('data-col'))continue;b.setAttribute('data-colt',t);b.setAttribute('data-col',colTipo(b));}}
function avvia(){colGiro();new MutationObserver(function(){if(!att){att=true;requestAnimationFrame(colGiro)}}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});}
if(document.body)avvia();else document.addEventListener('DOMContentLoaded',avvia);
})();
