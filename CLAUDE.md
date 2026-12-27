# Istruzioni per Claude — app "Foglio anagrafiche"

Archivio **unico** delle anagrafiche di dipendenti e collaboratori di Spazio Ireos (richiesta di Christian del 03/12/2026,
«REALIZZAZIONE FOGLIO ANAGRAFICHE UNICO»; scelte «1b, 2a, 3 Nu\* per la Fase 1»). Le anagrafiche si scrivono **solo qui**;
le app *Dipendenti* e *Collaboratori* le **leggono** da qui (Fasi 2 e 3), con le caselle grigie e non modificabili.
⚠️ **Non è una sincronizzazione fra fogli**: c'è una sola fonte dati con identificativi univoci (parole di Christian:
«Deve esserci una vera fonte dati centrale, con identificativi univoci e lettura delle due webapp da quella fonte»).

- **Unico file pubblicato**: `index.html`, **JavaScript vanilla**. Si rifà con `bash build.sh` da `testa.html` (stile e
  struttura) + `corpo.js` (logica) + `belfiore.txt` (codici dei comuni per il codice fiscale). **Non modificare
  `index.html` a mano**: si modifica la sorgente e si rifà. `build.sh` controlla la sintassi (`node --check`) e copia la
  pagina nel banco comune (`/anag/`).
- **Numero di revisione**: costanti `REV` e `REV_DATA` in `corpo.js`. **Attuale: rev 18 · 27dic26 — portata su `main` il 27/12/2026 («Nu\*»)** (libreria comune v3; prima su `main` la rev 17). Prima: **rev 17 · 25dic26 — portata su `main` il 25/12/2026 insieme a Titolari P.IVA rev 14, alla pagina integrata rev 22 e alla libreria comune v2 («Nu\*»)** (registro delle modifiche, Fase 2; prima su `main` la rev 16). Prima: **rev 16 · 24dic26 — portata su `main` il 24/12/2026 («Main»)** (collegamento all'account di Fogli ore; prima su `main` la rev 15).
  🛡️ **rev 18 (27/12/2026; Christian: «Nu\*» al passaggio delle app alla libreria comune v3, una alla volta, dopo Fogli ore, USOINT e Collaboratori; su `main` dal 27/12/2026: «Nu\*»)**: unica modifica, in `testa.html` si carica la **libreria comune v3** (`…/comune/v3/gestionale.js`) al posto della v2: la riprova delle righe del registro rimaste in attesa nel browser non le manda più due volte (collaudo del 27/12, B14-C7: con la v2 due riprova insieme scrivevano 4 righe invece di 2). Le righe in attesa lasciate dalla rev 17 (v2, senza segno «k») si mandano una volta sola. `regScrivi`, `regRiga`, pagina, dati invariati; targhetta «rev 18 · 27dic26»; nessuna dicitura nuova. **Provato**: `collaudo/fa-rev18.cjs` **13/0** (banco comune 8340, confronto con la rev 17 in `comune/.banco/anag17`: là 4 righe; tre cicli con 2 righe; salvataggio con una riga e rev 18; registro rifiutato → in attesa → una riga sola anche con una riprova in più; riga della v2; senza libreria; schede, pulsanti e larghezza identici a 1400 e 390px; 0 errori). Batteria a zero falliti: `fa-fase1` 40 · `rev7` 37 · `rev8` 11 · `rev9` 10 · `rev10` 20 · `rev11` 10 · `rev11b` 5 · `rev12` 18 · `rev13` 17 · `rev14` 13 · `rev15` 17 · `rev16` 30 · `rev17` 24 · `cf-indip`; interconnessioni `ic-03-b11` 18/0, `ic-04-b12` 25/0. ⚠️ Attese aggiornate, non aggirate: `fa-rev17` G01 e S01 (libreria v2 o più nuova; senza libreria si blocca ogni `gestionale-v*.js`). ⚠️ Non verificato con Firebase vero.
  📜 **rev 17 (25/12/2026, Fase 2, P1; Christian: «Si. Si. Browser. Per intero. Si» alla proposta)**: **registro delle modifiche**. Usa la **libreria comune v2**
  (`comune/v2/gestionale.js`, `GSI.registro`; prima v1). Dopo ogni 💾 **riuscito**, una riga per scheda cambiata nella collection **`registro`** del progetto
  (`regScrivi`, `regRiga`, `regDati`, `REG_ETICH`): app, revisione, azione («salvataggio scheda», «nuova scheda» con i soli campi scritti, «archiviazione»,
  «riattivazione»), oggetto (persona, identificativo, codice), chi (uid e mail dell'accesso), quando (ora del server), i campi cambiati **per intero** col valore di
  prima e di dopo, con le etichette dell'app (senza versione, ore di modifica e campi interni); l'account di Fogli ore si scrive col suo nome. Il **ripristino da
  backup** scrive una riga «ripristino da backup» con la data del backup e quante schede. Il registro si scrive **dopo** il salvataggio e non lo blocca: se non si
  scrive (linea caduta, regole non ancora pubblicate) la riga resta in attesa nel browser (`spazioireos_registro_attesa`), un avviso arancione lo dice e parte al
  salvataggio dopo con la nota «scritta in ritardo». Salvataggio fallito: nessuna riga. Senza la libreria: salva come prima. Pagina, pulsanti e dati invariati.
  Regole `regole-25dic26.rules` di Fogli ore ✅ pubblicate da Christian in console il 26/12/2026 («pubblicate»; testo non riletto da Claude) (prima le righe restavano in attesa). ⚠️ Dicitura nuova, scritta da Claude: l'avviso
  arancione e i nomi delle azioni. **Provato**: `collaudo/fa-rev17.cjs` **24/0** (confronto con la rev 16 in `/anag16/`). Batteria a zero falliti: `fa-fase1` 40 · `rev7` 37 ·
  `rev8` 11 · `rev9` 10 · `rev10` 20 · `rev11` 10 · `rev11b` 5 · `rev12` 18 · `rev13` 17 · `rev14` 13 · `rev15` 17 · `rev16` 30 · `cf-indip` 0 differenze. ⚠️ Attesa aggiornata,
  non aggirata: `fa-rev14` R02/R11 (libreria v1 o più nuova). ⚠️ Non verificato con Firebase vero. Prima: **rev 15 · 24dic26 — portata su `main` il 24/12/2026 («porta»)** (incarichi P.IVA nel riquadro «Contratti»).
  🔗 **rev 16 (24/12/2026, Fase 1, C2; Christian: «Nu\*» alla proposta)**: ogni persona si collega al **suo account di Fogli ore**, salvato nella scheda come
  **`legami.fo` = codice (uid) dell'account**. Gli account si leggono in **sola lettura** dalla collection `users` dello stesso progetto (l'amministratore la può
  leggere; ruoli worker, editor, disattivato; niente viewer e admin), una volta, in memoria (`S.fo`, `foLeggi`; «🔄 Rileggi»; dopo un errore non riprova da solo prima
  di 60 s). Nella scheda, per chi è Dipendente o Collaboratore (o ha già un collegamento), il riquadro **«🔗 Account di Fogli ore»** (`foHtml`, `#fobox`) con la tendina
  giallina «Account di questa persona in Fogli ore» («— nessun account —» + «NOME · mail», «(editor)», «(disattivato)», «— già collegato a un'altra persona») e, se manca il
  collegamento, la **proposta** (`foProposta`): prima l'account già agganciato in Dipendenti (`dp.foUid` della scheda collegata, letto dal riquadro dei contratti), poi
  l'unico account con lo stesso nome (`chiaveNome`, accenti e apostrofo finale ignorati) e libero; pulsante «✅ Collega». Due account con lo stesso nome: «scegli tu dalla
  tendina»; nessuno: lo dice. Collegata: «✅ Collegata …», avviso se in Fogli ore il nome è diverso, se l'account non c'è più, se in Dipendenti è agganciata a un altro
  account. **Bloccante** (in `problemi`, `foDoppi`): lo stesso account su due persone. In testata il pulsante **«🔗 Collega gli account di Fogli ore»** (`foCollegaTutti`):
  elenca le proposte uniche per le schede attive senza collegamento, quelle da scegliere a mano e quante non hanno un account, chiede conferma. **Niente si collega da
  solo e niente si scrive senza 💾**; in Fogli ore non si scrive niente. Le app non lo usano ancora: è il passo dopo, da decidere. ⚠️ Diciture nuove, scritte da Claude:
  il titolo, l'etichetta, le voci della tendina, la proposta, gli avvisi, il pulsante e la sua domanda. **Provato**: `collaudo/fa-rev16.cjs` **30/0** (confronto con la rev 15
  in `/anag15/`: scheda uguale salvo il riquadro, che non compare per i soli titolari P.IVA; proposta per nome e da Dipendenti; ambiguo; nessuno; collegata; non trovato;
  doppio bloccante col 💾 che non scrive; collega tutti con annulla e conferma; lettura negata e ripresa; una sola lettura; nessuna scrittura in `users`; 390 e 1280px; 0
  errori). Batteria a zero falliti: `fa-fase1` 40 · `rev3` 14 · `rev4` 10 · `rev5` 14 · `rev7` 37 · `rev8` 11 · `rev9` 10 · `rev10` 20 · `rev11` 10 · `rev11b` 5 · `rev12` 18 ·
  `rev13` 17 · `rev14` 13 · `rev15` 17 · `cf-indip` 0 differenze; `ic-03-b11`, `ic-04-b12` 25/0. ⚠️ Attese aggiornate, non aggirate: `fa-rev11` B07, `fa-rev13`, `fa-rev14`
  (pulsante e riquadro nuovi tolti prima del confronto). ⚠️ Non verificato con Firebase vero. Prima: **rev 14 · 23dic26 — approvata da Christian e portata su `main` il 23/12/2026 («Nu\*»), dopo la libreria comune** (prima su `main` la rev 13). Prima: **rev 13 · 19dic26 — approvata da Christian e portata su `main` il 19/12/2026 («B» dopo l'anteprima)** (prima su `main` la rev 12).
  💼 **rev 15 (24/12/2026, Fase 1, P6a; Christian: «Ok» alla proposta)**: nel riquadro «📄 Contratti (sola lettura)» una terza sezione **«💼 Da Titolari P.IVA»**
  con gli incarichi della persona letti in **sola lettura** dalla collection `incarichiPiva` (la scrive l'app Titolari P.IVA; stesso progetto, regole già pubblicate:
  solo l'amministratore). Funzioni nuove `contrPivaLeggi` (una lettura della collection, tenuta in memoria in `S.contr.piva`; «🔄 Rileggi» la rifà; dopo un errore
  non riprova da solo prima di 60 s e scrive una riga «database» nel registro degli errori), `contrPivaHtml`, `ctrNum`. Colonne con le etichette di Titolari:
  N., Oggetto dell'incarico, Qualifica / ruolo, Luogo di lavoro (ambito · struttura · comune e indirizzo), Data contratto, Data avvio, Data conclusione,
  Compenso: orario o a corpo («€ 1.234,50 l'ora» / «€ 2.500,00 a corpo»), Massimale di ore («non determinato» se vuoto; vuoto per gli incarichi a corpo),
  Regime fiscale, Rivalsa / cassa (come `rivalsaTesto` di Titolari); in ordine di data di avvio. Con incarichi la sezione prende tutta la larghezza del riquadro
  (classe `ctr-larga`, intestazioni a capo). Due avvisi come per Collaboratori: scheda «Titolare P.IVA» non archiviata con tutti gli incarichi conclusi; scheda
  archiviata con un incarico in corso. Senza incarichi: «Nessun incarico in Titolari P.IVA.» oppure, se segnata titolare, «… non c'è ancora nessun incarico (si crea
  lì).». Nella testata del riquadro «Titolari P.IVA letto alle …». Nient'altro cambia; in Titolari non si scrive niente. ⚠️ Diciture nuove, scritte da Claude: il
  titolo della sezione, le note, i due avvisi, «… l'ora», «… a corpo». **Provato**: `collaudo/fa-rev15.cjs` **17/0** (confronto con la rev 14 in `/anag14/`: per chi non
  è titolare il riquadro è uguale salvo la sezione nuova; incarico orario e a corpo, rivalsa INPS e cassa, ordine, avvisi, lettura negata e ripresa, una sola lettura
  e nessuna scrittura, 390 e 1280px senza scorrimento laterale, 0 errori). Batteria a zero falliti: `fa-fase1` 40 · `rev3` 14 · `rev4` 10 · `rev5` 14 · `rev7` 37 · `rev8` 11 ·
  `rev9` 10 · `rev10` 20 · `rev11` 10 · `rev11b` 5 · `rev12` 18 · `rev13` 17 · `rev14` 13 (data letta dal file e sezione nuova tolta prima del confronto: attese aggiornate,
  non aggirate) · `cf-indip` 0 differenze; `ic-03-b11` 18/0, `ic-04-b12` 25/0, Titolari `tp-rev13` 14/0. ⚠️ Non verificato con Firebase vero.
  🧩 **rev 14 (23/12/2026, Fase 0, F1; Christian: «Nu\*» sul piano della libreria comune)**: prima app che usa la **libreria comune v1** (`https://spazioireos.github.io/rendicontazione-usoint/comune/v1/gestionale.js`, `<script>` in `testa.html` dopo xlsx-js-style; vedi `comune/LEGGIMI.md` nel repo USOINT). In `corpo.js`: `GSI.errori.avvia("Anagrafiche", REV)` subito dopo `REV_DATA`; in `erroreTesto` una riga «database» (codice e messaggio del database) e, nel 💾 scaduto, una riga «salvataggio». Il registro sta nel browser (`spazioireos_errori`, ultimi 50, senza dati delle persone) e non si vede ancora a video. Sempre con `if (window.GSI …)`: **se la libreria non si carica l'app funziona come prima**. Nient'altro cambia: pagina, pulsanti, colori, funzioni. ⚠️ Va su `main` insieme alla libreria (repo USOINT): senza, l'app funziona ma non raccoglie gli errori. Nessuna dicitura nuova. **Provato**: `collaudo/fa-rev14.cjs` **13/0** (confronto con la rev 13 in `/anag13/`: testo della pagina e pulsanti identici; registro vuoto in uso normale; errore provocato e salvataggio caduto registrati; niente nomi né mail nel registro; senza libreria si apre e salva; 390px). Batteria a zero falliti: `fa-fase1` 40 · `rev3` 14 · `rev4` 10 · `rev5` 14 · `rev7` 37 · `rev8` 11 · `rev9` 10 · `rev10` 20 · `rev11` 10 · `rev11b` 5 · `rev12` 18 · `rev13` 17 (R01 legge anche la data dal file: attesa aggiornata, non aggirata) · `cf-indip` 0 differenze; collegamenti `ic-03-b11` 18/0, `ic-04-b12` 25/0. ⚠️ Non verificato con Firebase vero. Prima: **rev 12 · 17dic26 — approvata da Christian e portata su `main` il 17/12/2026 («metti su main cio' che hai fatto»)** (su `main` la rev 11). Prima: **rev 11 · 16dic26 — approvata da Christian e portata su `main` il 16/12/2026 («Tutto su main»)** (prima su `main` la rev 10).
- ✅ **Decisione di Christian del 17/12/2026 («va bene, tieni tutte e tre le scelte»)**: anche «↶ Annulla le modifiche di questa scheda» resta morello con scritta gialla (rev 12).
  🎨 **rev 13 (19/12/2026, Christian: colori dei pulsanti uguali in tutte le app, come Collaboratori rev 39, Titolari P.IVA rev 11, USOINT ver188, Dipendenti ver244 e
  Fogli ore rev 47; «Per i pulsanti tortora usa delle iconcine carine di fianco al nome, se possibile»; sull'anteprima scelta **«B»**: anche i pulsanti della testata,
  ambra dalla rev 2, seguono le regole nuove)**: solo colori e icone, funzioni invariate. In fondo a `corpo.js` lo stesso script delle altre app (ES5, `colTipo`,
  `colGiro`, MutationObserver; attributo `data-col` sui soli `<button>`): **`xls`** «⬅️ Importa da Excel» e «📊 Excel» verde RAL 6037 `#008B29`, scritta bianca;
  **`ann`** ogni altro «Annulla» morello con scritta gialla (oggi nessuno: sono già `btn-annulla-main`); **`alt`** tutti gli altri tortora `#d8cdb0` con scritta morello
  `#5b2a6b` grassetto (anche «🏠 Domicilio = residenza», che era verde scuro); **`keep`**: 💾 Salva e «✔ Trasferisci/Importa nell'archivio» (rosso), «Entra» (verde),
  «Annulla» e «↶ Annulla le modifiche» (morello), l'elenco delle persone (`.voce`) e i filtri dell'elenco (`.filtro`, ambra come prima); `data-col-tieni` lascia un
  pulsante com'è. Nessun pulsante Word né di cancellazione. **Icone** (scelte da Claude) accanto ai nomi dei tortora: «🚪 Esci», «🔑 Entra come amministratore»,
  «🔄 Rileggi» (era ↻), «⬅️ Trasferisci da …» (era ⬅), «🏠 Domicilio = residenza» (era ⇩), «🗄️ Archivia», «↩️ Riattiva», «✅ Usa quello di …», «📌 Tieni questo»;
  anche «⬅️ Importa da Excel» e il richiamo «⬅️ Trasferisci da Collaboratori (backup)» nell'avviso. **Provato**: `collaudo/fa-rev13.cjs` **17/0** (confronto con la
  rev 12 in `/anag12/`: stessi pulsanti salvo le icone, colori misurati, i «keep» con gli stessi colori della rev 12, 💾 nello stesso posto, Domicilio = residenza copia,
  Archivia chiede ancora conferma, Excel scarica, Esci esce, account non amministratore, 390px senza scorrimento laterale, 0 errori). Batteria a zero falliti:
  `fa-fase1` 40 · `rev3` 14 · `rev4` 10 · `rev5` 14 · `rev7` 37 · `rev8` 11 · `rev9` 10 · `rev10` 20 · `rev11` 10 · `rev11b` 5 · `rev12` 18 · `cf-indip` 4.000 casi 0 differenze.
  ⚠️ Attese aggiornate, non aggirate: `fa-rev5` D02 (🏠), `fa-rev7` X02 (⬅️), `fa-rev11` B07 (le icone nuove si tolgono prima del confronto). ⚠️ Non verificato con
  Firebase vero né su un telefono vero.
  🟥 **rev 12 (17/12/2026, Christian: «fai subito i Salva spostati in alto a destra del loro riquadro (usa il rosso acceso come colore pulsante) e «Annulla» lascialo
  in fondo con pulsante morello e scritta gialla. Se non utilizzabili siano grigiolini»)**: inventario dei pulsanti che salvano: il 💾 Salva principale (`#btnSalva`)
  era già in alto a destra, rosso vivo (rev 11), non toccato; l'unica finestra che conferma una scrittura è quella dei trasferimenti (`mostraPiano`: da Dipendenti,
  da Collaboratori, da Excel): **«✔ Trasferisci nell'archivio» / «✔ Importa nell'archivio»** (`#pianoOk`) passa dal fondo (verde, accanto ad Annulla) alla riga
  del titolo, a destra (classe nuova `btn-salva-main`: `#e10600`, scritta `#ffe600`, bordo 2px `#7f0000`, 900, 15px, alto 40px; spento grigiolino
  `#e5e7eb`/`#9ca3af`/`#cbd5e1`; contenitore `.mod-testa`); il suo **«Annulla»** (`#pianoNo`) resta in fondo, **morello** `#5b2a6b` con scritta gialla `#ffe600`,
  bordo 2px `#3b1846`, 800, 15px, alto 40px (classe nuova `btn-annulla-main`, spento grigiolino). Morello anche **«↶ Annulla le modifiche di questa scheda»**
  (`#btnAnnulla`, in fondo alla scheda: il salvataggio della scheda è il 💾 in alto). Il pulsante della finestra resta sempre utilizzabile, come prima.
  **Non toccati**: «Entra» dell'accesso (non salva), «Archivia/Riattiva», «⇩ Domicilio = residenza», «🧮 Calcola», «Usa quello di …/Tieni questo» (cambiano la
  scheda, poi serve il 💾), Backup/Ripristino/Excel/Importa (non sono salvataggi del riquadro), i `confirm()`. Testi, id e funzioni invariati; nessuna
  dicitura nuova. **Provato**: `collaudo/fa-rev12.cjs` **18/0** (confronto con la rev 11 in `/anag11/`: là il pulsante stava in fondo, verde; posizione in alto a
  destra a 1400 e 390px, colori calcolati, Annulla che non scrive niente, trasferimento e 💾 che salvano ancora, nessuno scorrimento laterale, 0 errori);
  `fa-fase1` 40/0 · `fa-rev3` 14/0 · `fa-rev4` 10/0 · `fa-rev5` 14/0 · `fa-rev7` 37/0 · `fa-rev8` 11/0 · `fa-rev9` 10/0 · `fa-rev10` 20/0 · `fa-rev11` 10/0 ·
  `fa-rev11b` 5/0 · `cf-indip` 0 differenze; nessuna attesa da aggiornare. ⚠️ Non verificato con Firebase vero né su un telefono vero. Prima: **rev 10 · 14dic26 — approvata da Christian e portata su `main` il 14/12/2026 («Passa su main»), insieme alla rev 9** (prima su `main` la rev 8).
  🔴 **rev 11 (16/12/2026, Christian: «d'ora in poi in tutte le app il pulsante salva sia in rosso vivo e scritta gialla in alto a dx, ben visibile e si schiarisca o
  diventi grigiolino se non utilizzabile», anteprima e «parti»)**: il **💾 Salva** sta sulla riga del titolo, a destra (gli altri pulsanti sotto, nello stesso
  ordine); con modifiche da salvare rosso vivo `#e10600` con scritta gialla `#ffe600` (bordo `#7f0000`, 15px, alto 40px), senza niente da salvare grigiolino
  `#e5e7eb` con scritta `#9ca3af` e spento (prima ambra sbiadito / ambra col bordo verdone). Stesso aspetto nelle sei app. Poi (Christian: «adegua anche i vari box o pagine delle app» → «Stesse etichette ovunque») nel riquadro «📄 Contratti (sola lettura)» le etichette sono quelle delle app: da Dipendenti «Qualifica / ruolo», «Livello di inquadramento», «Monte ore settimanali», «Data conclusione / scadenza» e, se scritti, «Ambito di lavoro», «Struttura (nome istituto / centro)», «Comune e indirizzo» (righe nuove, lette dai campi già esistenti della scheda); da Collaboratori le colonne «Qualifica / ruolo», «Luogo di lavoro (ambito · struttura · comune e indirizzo)», «Data contratto», «Data avvio», «Data conclusione», «Importo · compenso: orario o a corpo», «Massimale di ore». Solo scritte: niente si legge o si scrive di diverso. `collaudo/fa-rev11b.cjs` **5/0**. **Provato**:
  `collaudo/fa-rev11.cjs` **10/0** (390, 1400 e 1700px); `fa-fase1` 40/0 · `fa-rev3` 14/0 · `fa-rev4` 10/0 · `fa-rev5` 14/0 · `fa-rev7` 37/0 · `fa-rev8` 11/0 · `fa-rev9`
  10/0 · `fa-rev10` 20/0 (Y01 accetta la rev 10 o successive: attesa aggiornata, non aggirata) · `cf-indip` 0 differenze. Le copie congelate per i confronti
  (`/anag2/`…`/anag10/`) si rifanno dal git con `git show <commit>:index.html` e `localizza.py`. Prima: **rev 9 · 13dic26**. Prima: **rev 8 · 13dic26, approvata da Christian e portata su `main` il 13/12/2026 («nu\* main tutte insieme»), da verificare da lui con Firebase vero e i suoi modelli Word** (prima su `main` la rev 7).
  🧾 **rev 10 (14/12/2026, Christian: sezione «Titolari di partita IVA», dati «Da Anagrafiche», «Nu\*»)**: spunta **«Titolare P.IVA»** (campo `piva`) accanto a
  Dipendente e Collaboratore, badge **«P»** (`.cat-p`, verde petrolio), filtro **«Titolari P.IVA»** («Entrambi» ora si chiama «Dipendenti e collaboratori»), e il
  gruppo **«Titolare di partita IVA»** con tre campi (`CAMPI_PIVA`: `partitaIva` con ✓/✗ della cifra di controllo `pivaValida`, `ragSoc` in maiuscolo, `pec`),
  che compare se la spunta c'è o se uno dei tre è scritto. **Non stanno in `CAMPI`**: i 13 campi letti da Dipendenti e Collaboratori non cambiano. Avvisi nuovi:
  spunta senza partita IVA, partita IVA che non torna, partita IVA uguale a quella di un'altra scheda; l'avviso «nessuna app la vedrà» conta anche la P.IVA.
  Excel: 4 colonne in fondo (TITOLARE P.IVA, PARTITA IVA, RAGIONE SOCIALE, PEC) e i titolari nel TOTALE. Li legge la webapp nuova **Titolari di partita IVA**
  (repository `titolari-piva`). ⚠️ Diciture nuove, scritte da Claude: la spunta, il filtro, il gruppo, le etichette, gli avvisi. **Provato**: `collaudo/fa-rev10.cjs`
  **20/0** (confronto con la rev 9 in `/anag9/`); `fa-fase1` 40/0 · `fa-rev3` 14/0 · `fa-rev4` 10/0 · `fa-rev5` 14/0 · `fa-rev7` 37/0 · `fa-rev8` 11/0 · `fa-rev9`
  10/0 (Z01 legge la revisione dal file: attesa aggiornata, non aggirata) · `cf-indip` 0 differenze; collegamenti `ic-03-b11` 18/0, `ic-04-b12` 25/0.
  📊 **rev 9 (13/12/2026, Christian: «Nu\* per quanto rimane da fare», l'adeguamento degli Excel allo standard A4 del §10.9)**: «📊 Excel» con **ExcelJS 4.4.0**
  (caricata solo al clic, modulo `xa4` uguale a Dipendenti ver238; `anaDataVera`). **Stesse colonne e stessi titoli di prima** (così «⬅ Importa da Excel» lo
  rilegge: provato, 3 persone riconosciute, nessuna scheda nuova, niente da controllare), A4 orizzontale, una pagina in larghezza, intestazione ripetuta,
  «Pagina N di M», autore Christian; data di nascita = data vera gg/mm/aa; «ARCHIVIATA» in ocra; riga **TOTALE** (schede, dipendenti, collaboratori,
  archiviate) e una nota in fondo. ⚠️ Diciture nuove, scritte da Claude: il sottotitolo, la riga TOTALE, la nota. **Provato**: `collaudo/fa-rev9.cjs` **10/0**
  (confronto con la rev 8 in `/anag8/`); `fa-fase1` 40/0 · `fa-rev3` 14/0 · `fa-rev4` 10/0 · `fa-rev5` 14/0 · `fa-rev7` 37/0 · `fa-rev8` 11/0 (Y01 legge la
  revisione dal file: attesa aggiornata, non aggirata) · `cf-indip` 0 differenze.
  ⚠️ **rev 8 (13/12/2026, audit del sistema contrattuale, M11; Christian: autorizzati M1-M11)**: nel riquadro «📄 Contratti» un avviso giallo (`.ctr-avv`,
  `ctrAvviso`, `ctrDipFine`, `ctrT`) quando lo stato della scheda contraddice le date del contratto: scheda «Dipendente» non archiviata con il rapporto finito
  (cessazione, oppure per i determinati l'ultima scadenza con le proroghe), scheda archiviata con il contratto in corso; per Collaboratori, scheda
  «Collaboratore» non archiviata con tutti gli atti conclusi (la proroga tacita spuntata sposta la fine), scheda archiviata con un atto in corso. **Solo
  avvisi**: lo stato non cambia da solo. ⚠️ Diciture nuove, scritte da Claude: i quattro avvisi. **Provato**: `collaudo/fa-rev8.cjs` **11/0** (confronto con la
  rev 7 in `/anag7/`), `fa-fase1` 40/0, `fa-rev3` 14/0, `fa-rev4` 10/0, `fa-rev5` 14/0, `fa-rev7` 37/0.
  Prima: **rev 7 · 13dic26, su `main` dal 13/12/2026 (Christian: «porta su main la rev7»)** (prima su `main` la rev 6).
  📥 **rev 7 (13/12/2026, Christian: «Se allego excel con le anagrafiche riesci a compilare la webapp Anagrafiche?» e «In Anagrafiche vediamo i contratti
  collegati alla persona?» → «Nu\* per tutto»)**: (1) pulsante **«⬅ Importa da Excel»** (`importaExcel`, `xlsLeggi`, `xlsPersone`, `xlsCampo`, `xlsData`,
  `xlsValore`): legge .xlsx/.xls/.ods/.csv con la libreria già caricata, sceglie foglio e riga dei titoli con più colonne riconosciute (prime 10 righe;
  servono «Cognome» o «Nominativo» più un'altra), riconosce i titoli dei 13 campi e le colonne Dipendente / Collaboratore / Tipo rapporto; date da numero Excel,
  gg/mm/aa(aa) o AAAA-MM-GG (impossibili lasciate vuote e segnalate), CAP a 5 cifre, CF senza spazi, sesso da M/F/Maschio/Femmina; la stessa persona su più
  righe si unisce. Poi lo stesso piano dei trasferimenti (`piano`, `mostraPiano` con la nota delle colonne riconosciute): abbina per CF e poi per nome,
  riempie solo i campi vuoti, le differenze vanno in `diff` con fonte «Excel»; **nessun legame con le app** (`applicaPiano` con `cat="xls"`: aggiunge soltanto
  le spunte Dipendente/Collaboratore, i legami li mette il 💾 della rev 6). Niente si scrive finché non si preme 💾. (2) Nella scheda il riquadro grigio
  **«📄 Contratti (sola lettura)»** (`contrHtml`, `contrDipLeggi`, `contrColDati`, `contrColCarica`, stato `S.contr` solo in memoria): da Dipendenti (documento
  `report-ore-mensile/{uid}`, letto una volta, «↻ Rileggi», dopo un errore non riprova da solo prima di 60 s) tipo, date, scadenza, proroghe, livello, ore,
  part/full, qualifica, cessazione e trasformazioni; da Collaboratori gli atti (tipo, qualifica, luogo, date, proroga tacita, importo, monte ore) dai dati di
  questo browser (`spazioireos_opoc`) o da un backup caricato col pulsante «📂 Carica backup di Collaboratori» (solo in memoria). Non scrive in nessuna app.
  ⚠️ Diciture nuove, scritte da Claude: pulsanti, titoli, avvisi, testi del riquadro. **Provato**: `collaudo/fa-rev7.cjs` **37/0** (confronto con la rev 6 in
  `/anag6/`), `fa-fase1` 40/0, `fa-rev3` 14/0, `fa-rev4` 10/0, `fa-rev5` 14/0, `ic-03-b11` 18/0, `ic-04-b12` 25/0.
  Prima: **rev 6 · 05dic26, su `main` dal 05/12/2026 («Nu\*»)** (prima su `main` la rev 5).
  🔗 **rev 6 (05/12/2026, Christian: «ho inserito un nome in anagrafica come collaboratore, ma non lo ritrovo nell'app Collaboratori» → «preparA le due
  modifiche del punto 3 per Collaboratori» e «la stessa cosa anche per Dipendenti»)**: funzione `legaDaSola`: una scheda (non archiviata) segnata
  «Collaboratore» senza `legami.col` riceve `legami.col = "COGNOME NOME"` (la chiave che usa Collaboratori), una segnata «Dipendente» senza `legami.dip` riceve
  `legami.dip = ` il suo identificativo interno (Dipendenti crea il dipendente con quell'id). Si fa al 💾 sulle schede cambiate e all'apertura su tutte
  (le schede toccate si segnano da salvare e un avviso dice «N schede segnate Collaboratore o Dipendente sono state collegate alla sua app: premi 💾 Salva,
  poi creala in Collaboratori o in Dipendenti con «+ Crea scheda».»). Il legame non si toglie da solo (nemmeno togliendo la spunta). Due schede col nome
  uguale: la seconda non si collega a Collaboratori e un avviso lo dice. Il trasferimento da Dipendenti/Collaboratori resta com'è: trova la scheda dal
  legame, dal CF o dal nome e, se serve, sostituisce il legame automatico con quello vero (es. un dipendente che c'era già). Le app: **Collaboratori rev 31**
  e **Dipendenti ver233** mostrano le persone «da creare» col pulsante «+ Crea scheda». ⚠️ Diciture nuove, scritte da Claude: i due avvisi. **Provato**:
  `rendicontazione-usoint/collaudo/interconnessioni/ic-04-b12-da-creare.cjs` **25/0** (confronto con anag5/col30/dip232).
  Prima: **rev 5 · 05dic26, su `main` dal 05/12/2026 («Nu\*»)** (prima su `main` la rev 4).
  ⇩ **rev 5 (05/12/2026, Christian: «In anagrafiche serve pulsante per riempire il domicilio uguale alla residenza»)**: nel titolo del gruppo
  «Domicilio» il pulsante **«⇩ Domicilio = residenza»** (stessa dicitura di Collaboratori; funzione `domComeRes`, classe `.btn-dom`, verdone): copia
  indirizzo, CAP e comune dalla residenza al domicilio. Domicilio vuoto → copia subito; domicilio diverso già scritto → chiede «DOMICILIO ATTUALE … LO
  SOSTITUISCO CON LA RESIDENZA … Procedo?» (come Collaboratori); residenza vuota → «La residenza è vuota: non c'è nulla da copiare nel domicilio.»;
  già uguale → avviso «Il domicilio è già uguale alla residenza», niente cambia. Si scrive solo col 💾. ⚠️ Dicitura scritta da Claude: «Domicilio = residenza.
  Ora premi 💾 Salva.» (le altre sono quelle di Collaboratori). **Provato**: `collaudo/fa-rev5.cjs` **14/0** (confronto con la rev 4 in `/anag4/`, 1400 e
  390px), `fa-fase1` 40/0, `fa-rev3` 14/0, `fa-rev4` 10/0 (R01: la targhetta si legge dal file, attesa aggiornata, non aggirata), collegamento
  `ic-03-b11-anagrafiche` 18/0.
  Prima: **rev 4 · 04dic26, su `main` dal 05/12/2026 («Nu\*»)** (prima su `main` la rev 3).
  ✂️ **rev 4 (04/12/2026, proposta I3 del collaudo integrato del 04/12, Christian: «I1 e I3 ok»)**: i 13 campi si scrivono **senza spazi all'inizio e in
  fondo** («GRETA » → «GRETA»; gli spazi dentro restano: «DEL MASTRO», «V. G. CAROZZI N. 5»): funzione `senzaSpazi`, usata in `pulisciPerSalvare` (vale per il
  💾, il ripristino e i trasferimenti) e all'inizio di `salva()` sulle schede cambiate (così anche a video e prima dei controlli). Le schede **non** toccate
  restano come sono finché non si salvano. Nessuna dicitura nuova. **Provato**: `collaudo/fa-rev4.cjs` **10/0** (confronto con la rev 3 in `/anag3/`, 3 giri di
  💾, scheda nuova, ripristino di un backup con spazi), `fa-fase1` 40/0, `fa-rev3` 14/0, collegamento `ic-03-b11-anagrafiche` 18/0.
  Prima: **rev 3 · 04dic26, su `main` dal 04/12/2026 («Nu\* main»)** (prima su `main` la rev 2).
  ⬅ **rev 3 (04/12/2026, Christian: «M2 ok», proposta del collaudo integrato del 03/12)**: pulsante nuovo **«⬅ Trasferisci da Collaboratori (questo
  browser)»** accanto a quello del backup: legge in **sola lettura** i dati di Collaboratori salvati nello stesso browser (stessa origine
  `spazioireos.github.io`: chiavi `spazioireos_opoc` e `spazioireos_opoc_belfiore`) e fa lo stesso piano del backup (`collaboratoriDa`, usata anche da
  `daCollaboratori`). Senza dati in questo browser, o con dati illeggibili, lo dice e non tocca niente. Il pulsante del backup resta (serve quando
  Collaboratori si usa su un altro computer). ⚠️ Diciture nuove, scritte da Claude: il pulsante e i tre avvisi. **Provato**: `collaudo/fa-rev3.cjs` **14/0**
  (confronto con la rev 2 in `/anag2/`, dati di Collaboratori intatti, ripetizione senza doppioni, casi vuoto/rotto/`[1,2,3]`) e `fa-fase1.cjs` 40/0.
  Prima: **rev 2 · 03dic26, su `main` dal 03/12/2026 («Nu\*»)** (prima su `main` la rev 1, dal 03/12/2026).
  🟩 **rev 2 (03/12/2026, Christian: «si chiami Anagrafiche e abbia intestazione verde con linguette ambrate e font verde»)**: a video il nome è
  **«Anagrafiche»** (titolo della pagina, testata, accesso, avviso di accesso negato, nomi dell'Excel e del backup: «Anagrafiche - …», «Anagrafiche backup - …»);
  poi «Verde in alto più tenue, e le linguette siano di un ambrato più tenue, con font verdone»: testata **verde tenue** `#b7dfc0` con titolo verdone
  `#14532d`, pulsanti della testata **ambra tenue** `#fde68a` con scritte **verdone** `#14532d` in grassetto (💾 Salva sbiadito finché non c'è niente da salvare,
  acceso col bordo verdone), filtri dell'elenco ambra chiarissimo `#fef6dc` con scritte verdoni (quello scelto ambra tenue col bordo verdone).
  ⚠️ **`__app` del backup resta «Foglio anagrafiche»**, di proposito: i backup già fatti si rimettono ancora. Nessun dato o calcolo toccato.
  **Provato**: `collaudo/fa-fase1.cjs` **40/0** (F02, F30, F34 aggiornati: targhetta e nomi dei file si leggono da `REV`). Online: https://spazioireos.github.io/anagrafiche/ (Pages da `main`).
- **Dati**: Firebase progetto `spazio-ireos-foglio-ore` (lo stesso di Fogli ore e Dipendenti), collection **`anagrafiche`** (e, dalla rev 10, la webapp Titolari P.IVA legge da qui e scrive i suoi incarichi in `incarichiPiva`),
  **solo l'amministratore** `spazioireos@gmail.com` legge e scrive. Regole: `regole-firestore/regole-03dic26.rules` nel
  repository di **Fogli ore** (prove `test-anagrafiche.mjs` 12/0, `test-regole.mjs` 60/60). ✅ **Pubblicate da Christian in console il 03/12/2026** (sua conferma; testo non riletto da Claude). Nel repository **nessun dato personale** (è pubblico).
- **Documento** (doc-id = identificativo interno `A…`, non cambia mai): `codice` (3 lettere del cognome + cifra), `dip`,
  `col`, `archiviata`, `ver` (contatore per accorgersi delle modifiche fatte altrove), `legami` (`dip` = id della scheda in
  Dipendenti, `col` = nome del collaboratore), `diff` (valori diversi trovati nei trasferimenti, da decidere a mano), i
  **13 campi** (`cognome`, `nome`, `luogoNascita`, `dataNascita`, `sesso`, `cf`, `email`, `indRes`, `capRes`, `luogoRes`,
  `indDom`, `capDom`, `luogoDom`: le stesse chiavi delle due app), `creata`, `modificata`.
- **Regole già decise**: niente si cancella (solo «archivia»); niente salvataggio automatico (💾, con avviso alla
  chiusura); il 💾 scrive solo le schede cambiate e, se una è stata cambiata altrove, chiede; CF doppio, data impossibile e
  cognome/nome mancanti bloccano il salvataggio; i trasferimenti da Dipendenti e da Collaboratori **riempiono solo i campi
  vuoti**, i valori diversi finiscono in `diff`; gli **atti** di Collaboratori restano in Collaboratori. Backup JSON con
  `__schema` (`SCHEMA = 1`), ripristino con due conferme e senza cancellazioni, Excel con autore «Christian».
- **Fasi**: ✅ **2 e 3 fatte il 04/12/2026, su `main` dal 04/12/2026** (Christian: «M1 ok», «Nu\* main»): **Dipendenti ver226** e **Collaboratori rev 29** leggono da qui
  in sola lettura (Dipendenti all'accesso; Collaboratori con «☁ Collega Fogli ore»), abbinano col **legame** (`legami.dip` = id del dipendente,
  `legami.col` = nome del collaboratore: lo mette il trasferimento della Fase 1), copiano i 13 campi nella loro scheda con `anaId` e li mostrano
  grigi. Un legame tolto qui li rende di nuovo scrivibili là. Prove: `ver226.cjs` 18/0 (Dipendenti), `col-rev29.cjs` 18/0 (Collaboratori).
  Piano iniziale: 1 = questo archivio (fatto, su `main` dal 03/12/2026); 2 = Dipendenti legge da qui (`dp.anaId`, caselle grigie);
  3 = Collaboratori legge da qui (`op.anaId`, caselle grigie; senza collegamento mostra l'ultima lettura, grigia, con data e
  ora: scelta 2a). I dati gestionali (contratti, ore, calcoli) **restano nelle app**.
- **Collaudo**: `collaudo/fa-fase1.cjs` (dati inventati, banco comune con finta Firebase sulla porta 8340: prima
  `bash ../rendicontazione-usoint/collaudo/comune/prepara-comune.sh 8340`, poi `bash build.sh`). **40/0** il 03/12/2026.

## Regole di lavoro (come nelle altre quattro app)

1. Le modifiche le fa Claude su questo repository, sul ramo `claude/integrated-app-feasibility-8d1wg0`; su `main` solo
   quando Christian lo chiede («main», «Nu\*»). Pages pubblica da `main`.
2. Ogni modifica: revisione incrementata, questo file e `master.md` (repo `rendicontazione-usoint`) aggiornati nello stesso
   commit; prove rifatte e nuove prove aggiunte; anteprima PNG e nulla osta prima di pubblicare.
3. Vale per intero il §10 del `CLAUDE.md` delle altre app (sicurezza dei dati, diciture che non si toccano, celle
   modificabili giallo con bordo ambra, niente sotto i 12,5px, dichiarare test eseguiti/falliti/non eseguiti) e il §11
   (salvare spesso; dati veri solo nella cartella privata del Drive; copia dell'app nel Drive a ogni versione).
5. **Report Excel**: vale lo standard A4 del §10.9 delle altre app (Christian, 12/12/2026: «3, tutto salvo diverse disposizioni
   mie precedenti»): A4, una pagina in larghezza, intestazioni ripetute, formati coerenti (date gg/mm/aa, importi in € con due decimali), controllo del PDF; ExcelJS col modulo
   `xa4Report`. L'Excel di quest'app è da adeguare.
4. Rispondere in italiano, senza narrare i passaggi.
6. **Verifica d'impatto e tracciabilità dei flussi**: vale il §10.10 delle altre app (Christian, 27/12/2026: «Sì, anche nei CLAUDE.md»): prima di ogni
   modifica scheda d'impatto su tutti i repository (chi usa l'elemento, dipendenze indirette, processi, verifiche da ripetere, compatibilità);
   impatto trasversale solo con nulla osta; ogni flusso fra app ricostruibile dall'origine alla destinazione.
