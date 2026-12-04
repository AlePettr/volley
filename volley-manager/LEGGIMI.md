# Volley Manager Italia – guida per chi continua il lavoro

Gioco manageriale di pallavolo femminile (Serie A1, A2, A3) per uso personale, giocabile da iPad/telefono nel browser.
Solo HTML, CSS e JavaScript: **nessuna build, nessun framework**. Si apre `index.html` (o la versione online su GitHub Pages).

## Come lavorare
- Modifica un file alla volta e non rinominare funzioni o variabili globali già usate in altri file (i file si caricano in ordine e si parlano tramite variabili globali).
- Dopo ogni modifica controlla la sintassi: `node --check js/nomefile.js`.
- Versione "tutto in un file" (per incollarla altrove): `python3 tools/build_single.py` crea `volley-manager-singolo.html`.
- Salvataggio: `localStorage`, chiave `volley-manager-italia-v1` (partita) e `...-w` (rose). Cambiare i dati delle giocatrici NON cambia le carriere già salvate: serve una nuova carriera.

## Ordine di caricamento (index.html)
`gfx/kit, crest, avatar, figure, arena, rally, icons` → `logos/manifest.js` → `gfx/identity, logos, led` → `data.js` → `engine.js` → `stats_ruoli.js` → `stats_lvf.js` → `ui.js` → `club.js` → `match_logic.js` → `gfx/match.js` → `manager.js` → `app.js`.

## Mappa dei file
| File | Cosa contiene |
|---|---|
| `js/data.js` | Rose reali di A1, A2, A3 (`LEAGUES`), bonus stelle, storico statistiche (`LVF_HISTORICAL_STATS`), `playerHistory()` |
| `js/engine.js` | Creazione giocatrici (`makePlayer`, generatore casuale con seme fisso), mondo (`WORLD`), simulazione partite, calendari, stagione, coppe, playoff, stipendi |
| `js/stats_ruoli.js` | Riepilogo per serie e ruolo (A1 e A2, 2024/25 → 2026/27; le centrali A1 arrivano al 2025/26). Generato dai PDF del Centro Statistiche con `tools/make_ruoli_js.py` (lettore in `tools/import_pdf.py`) |
| `js/stats_lvf.js` | Statistiche reali LVF 2024/25 e 2025/26 (A1/A2) e `applyRealStats()`, che corregge attacco/muro/battuta/ricezione dopo la creazione del mondo; ricezione A1 2025/26 per le liberi |
| `js/ui.js` | Schermate (home, rosa, mercato, scouting, viaggi, campionato), salvataggio/esportazione |
| `js/club.js`, `js/manager.js`, `js/match_logic.js` | Gestione club, allenamento/morale/conferenza stampa, logica della partita |
| `js/gfx/arenas.js` | Palazzetti ufficiali (`ARENAS`: nome, citta', capienza per squadra) e `arenaTheme()`: densita' del pubblico, file di gradoni e luci in base alla capienza. Il nome della sala compare nel tabellone; gradoni nei colori del club di casa; travi e fari solo nelle sale grandi (`drawRoof` in arena.js). A2 con sedi 2025/26 e capienze in parte stimate (`est`); da completare A3 |
| `js/versus.js` | Sfida online 1 contro 1 (peer-to-peer con PeerJS da cdnjs, caricato solo quando serve). Una persona crea la stanza (codice di 5 lettere), l'altra entra; ognuno sceglie squadra e tattica. L'host simula la partita e la invia all'ospite; `Vs.gate` sincronizza l'inizio di ogni azione e i time-out. Non tocca la carriera; niente cambi/VAR/salta in questa modalita' |
| `js/offers.js` | Avviso rinnovi (modale + carta in Home nelle ultime 3 giornate) e offerte di mercato in uscita da altri club (scheda Mercato › Offerte: accetta, rilancia +15%, rifiuta). Hook: `offersTick()` in `playRound`, `alertsRender()` in `render` |
| `js/growth.js` | Crescita e allenamenti: scheda Mercato › Staff (allenatore in seconda, preparatore, fisioterapista, palestra, livelli 1-5 con costi), piani individuali nella Home (slot dipendenti dalla palestra), crescita stagionale per età/ruolo/potenziale (`seasonGrowthAll`, chiamata da `finishSeasonCareer`) e report di fine stagione con storico OVR nella scheda giocatrice |
| `js/season.js` | Fine stagione: premi (MVP, migliori per ruolo, rivelazione) e Albo d'oro, finestra di mercato estiva di 4 settimane (svincolati, mosse dei club, offerte), poi avvio della nuova stagione. |
| `js/gfx/arena3d.js` | Palazzetto 3D ad alto dettaglio: pubblico con corpo/testa/capelli/gambe e braccia alzate ai punti, seggiolini, parapetti, capriate, pilastri, portali USCITA, fascia LED, striscioni, telecamere TV, steward. Si cambia da Home ("Palazzetto 3D") o con `?gfx=hi/lo`; su telefono parte in modalita' standard. |
| `js/gfx/shine.js` | Riflesso reale sul parquet (specchio piano a bassa risoluzione) e ombre morbide da tre fari; si spegne con `?fx=0` o dal pulsante in Home e si disattiva da solo se il dispositivo rallenta. |
| `js/gfx/post.js` | Profondità di campo e color grading da trasmissione TV (render in buffer + passaggio a schermo); si spegne con `?post=0` o dal pulsante in Home e si disattiva da solo se il dispositivo rallenta. |
| `js/negotiation.js` | Trattative a più round (club + giocatrice), personalità, club rivali, promessa di maglia e richieste delle giocatrici (aumento, minuti). Sostituisce openNegotiation/submitOffer di club.js. |
| `js/vivaio.js` | Settore giovanile: rosa Under 20 che cresce a ogni giornata, piano di allenamento individuale, struttura potenziabile, promozione/cessione; a 21 anni chi non è promossa lascia. Scheda Mercato › Vivaio. |
| `js/economy.js` | Economia ridimensionata: ricavi per serie/club (sponsor+diritti ogni giornata, biglietti in casa, premi di classifica), cassa iniziale = 40% dei ricavi annui, cartellini al 30%, scheda «Bilancio stagione» in Home. |
| `js/welcome.js` | Schermata di benvenuto con le istruzioni, prima della scelta della squadra (primo accesso senza carriera; riapribile da "Come si gioca"). |
| `js/gfx/skel.js` | Atlete con modello 3D a scheletro (opzionale: aggiungi `?sk=1` all'indirizzo del gioco). Converte le pose di `s3Pose()` in rotazioni delle ossa; se il modello non si carica restano le figure classiche. |
| `js/audio.js` + `audio/` | Audio: effetti sintetizzati con WebAudio (colpi di palla, rimbalzi, fischi, boato e brusio del pubblico) e musiche da `audio/*.mp3` (inno Lega all'ingresso, brani nei time-out, tra i set e a fine partita vinta). Bottone "Audio" nei controlli: tutto / effetti / off (salvato in localStorage) |
| `js/gfx/numbers.js` | Numeri di maglia ufficiali (`JERSEY`, rose LVF 2026/27) per A1 e A2, per id squadra e nome completo. `assignNumbers` (match.js) abbina per nome/cognome; A3 e senza corrispondenza: numero libero casuale ma stabile |
| `js/gfx/scene3d.js` | Partita in 3D con Three.js r128 (caricato da cdnjs in index.html): palazzetto, rete, LED con i video, pubblico a istanze, atlete articolate dalle pose di `figure.js` (maglia con bordi e strisce, cognome e numero sulla schiena, calzettoni, ginocchiere, volto, 6 stili di capelli, movimento da ferme), camere laterale/fondo/alta. Legge le stesse entita' di `drawScene` (u,v,posa) e lascia sopra il canvas 2D per cartellini ed effetti (`Cam.p3` fa usare la camera 3D a `proj`). Se Three.js non carica o WebGL fallisce si torna al 2D; tasto 2D/3D nei comandi partita |
| `js/gfx/arena.js` | Telecamera (`camSetup`, `proj(u,v,z)`), palazzetto, campo (parquet + zona libera viola), tre viste: laterale, da fondo, da fondo alta |
| `js/gfx/match.js` | Disegno della scena, regia (zoom, replay, nomi), controlli sotto la partita |
| `js/gfx/rally.js`, `figure.js` | Coreografia dello scambio e disegno delle giocatrici con pose |
| `js/gfx/led.js` | Cartelloni LED con i video della Lega (`logos/led/*.mp4`) |
| `js/gfx/logos.js`, `identity.js`, `logos/manifest.js` | Loghi dei club/sponsor e personalizzazione colori e loghi dal gioco |

## Regole importanti
1. **Mondo con seme fisso.** `buildWorld()` in `engine.js` usa un generatore casuale con seme: aggiungere o togliere chiamate a `rng()` dentro `makePlayer` cambia TUTTE le rose. Le correzioni successive vanno fatte dopo, come in `applyRealStats()`.
2. **Coordinate del campo.** `u` = distanza dalla rete lungo il campo (±9 m), `v` = lato (±4,5 m), `z` = altezza in metri. Si disegna sempre con `proj(u, v, z)`.
3. **Loghi.** Nome del file = id del club (es. `con.png`); l'elenco è in `logos/manifest.js` e gli id sono in `logos/README.md`. Mancano ancora i 16 club di A3.
4. **Overall e tetto morbido.** Gli attributi non hanno più un tetto duro a 98: `makePlayer` lascia salire i valori (fino a 115) e `finalizeOverall()` (in `stats_lvf.js`, chiamata alla fine di `applyRealStats()`) applica `softCap()` (`data.js`): invariato fino a 84, poi sale lentamente verso 98 senza pareggi. Non toccare `rng()` e non rimettere `clamp(...,98)` dentro `makePlayer`.
5. **Aggancio nomi alle statistiche.** `playerHistory()` (`data.js`) prova nell'ordine: alias espliciti (`STAT_ALIASES`, solo casi verificati a mano), nome identico, stessi token in ordine diverso o con secondo nome, cognome unico (≥5 lettere). Se un'atleta non prende le statistiche, aggiungi un alias.
6. **Dati di un'altra serie.** Se le statistiche più recenti vengono da una serie diversa da quella attuale (es. A2 → A1), la correzione statistica pesa la metà.
7. **Inizio 2026/27.** `LVF_2026_A1_START` (`stats_lvf.js`) contiene le prime 20 del Centro Statistiche dopo circa 4 giornate; si usa solo per le atlete senza storico LVF, con un bonus piccolo. Dal sito si vede solo la A1 corrente (i parametri nell'indirizzo vengono ignorati da WebFetch): per A2 o altre stagioni servono dati copiati a mano.
8. **Statistiche per ruolo.** `applyRoleStats()` (`stats_lvf.js`) usa `stats_ruoli.js`: aggancio per nome solo tra atlete dello stesso ruolo (alias in `STAT_ALIASES`), metriche confrontate con le colleghe della stessa serie e pesate per il campione. Le atlete agganciate non passano più dal vecchio calcolo. Per aggiornare i dati: scaricare i PDF dal Centro Statistiche ("Riepilogo comparativo", un file per serie e ruolo, periodo dal 2024/25) e lanciare `python3 tools/make_ruoli_js.py file1.pdf ... > js/stats_ruoli.js`.
9. **Statistiche.** I dati LVF provengono dalle pagine ufficiali (statistiche per club) e da Volleyball World (ricezione A1 2025/26). Le liberi non hanno dati nelle tabelle per club.
5. **Colori dei club.** Molti sono stime: si correggono dal gioco, scheda "Identità club".

## Idee ancora aperte
Loghi A3 e sponsor di partita; colori reali dei club; statistiche delle liberi A2 e 2024/25; giocatrici di profilo nella vista laterale; allenamento, giovani, infortuni e trattative (rimandati).


## Crediti

- Modello 3D delle atlete (opzionale): This work is based on "Sporty Girl _Rigged_ Free." (https://sketchfab.com/3d-models/sporty-girl--rigged--free-00d9e7c3bc1648fd8d994bf27640d8a7) by NABEEL619 (https://sketchfab.com/NABEEL619) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Modificato: texture ridotte.
- Three.js r158 (MIT) con GLTFLoader e SkeletonUtils adattati come script globali, in `vendor/`.


## Three.js r187
Il gioco usa Three.js r187 (moduli ES in `vendor/three187/`, mappa `importmap` in index.html). `vendor/three-bridge.js` li espone come `THREE` globale e poi carica in ordine gli script del gioco; `S3_LK` (=PI) riporta le luci alla resa di prima. I vecchi file r158 restano in `vendor/` come riserva.

Colore: dal v1030b il 3D usa colori sRGB corretti e tone mapping (`s3CM()` in scene3d.js); `?cm=0` torna alla resa precedente per confronto.

## Palazzetto (v1030f)
Scheda "Palazzetto" nel mercato: personale a rosa (gestore, pulizie, magazzinieri, steward, video check, bar) con livello e stipendio, assunzioni/licenziamenti (25% dello stipendio annuo). Stipendi a ogni giornata, utenze e ricavo del bar a ogni partita in casa, multe se mancano steward. Codice in js/hall_staff.js, dati in G.arena.
Contratti a stagione per il personale del palazzetto (1-3 stagioni, sconto sullo stipendio, rinnovo, buonuscita se licenzi prima).
Rinnovo automatico selezionabile per addetto o per tutti (palazzetto).
Menu organizzato (js/org_ui.js, css/org.css): Home, Squadra (Rosa, Formazione, Vivaio, Contratti), Club (Bilancio, Staff, Palazzetto, Viaggi, Società), Mercato (Svincolate, Trattative, Cessioni, Offerte, Scouting), Campionato. Menu classico con ?org=0 o dal pulsante in Società.
Serie A3: palazzetto generato per ogni club (s3A3Hall in arena3d.js) da id e colori sociali, finche' non ci sono foto reali.
Mercato IA: i club non rilasciano piu' atlete verificate e non prendono svincolate generate oltre le 14 (le rose reali restano tali durante la stagione).
Grafica 3D piu' definita (v1030s): texture a risoluzione doppia (s3TexHQ), pallone e pubblico con piu' poligoni, ombre del sole 4096 su desktop, pixel ratio minimo 1.5 in HD.
Palazzetto HD (v1030t): capriate e arcarecci sotto il tetto, lampade appese, lesene e fascia di finestre sulle pareti, ringhiere davanti alle tribune.
Amichevoli online (v1030u): chat nella lobby, reazioni durante la partita, rivincita a campi invertiti, controllo connessione (ping).
Lega tra amici (v1030v, js/lega.js): campionato condiviso per 3-4 amici con commissario, calendario andata/ritorno, partite giocate con la sfida online (Vs.openLeague), IA di contorno simulate. Apri da 'Sfida un amico' o da Club > Societa'.
