# Direzioni: le vesti del sistema

| | |
|---|---|
| Autore | Alfio Caprino |
| Stato | Bozza 2, da approvare |
| Data | 2026-12-10 |
| Sostituisce | «Direzioni Stilistiche a Basso Livello per Sigrid UI» (bozza 1, 2026-12-10) |
| Riguarda | `@acaprino/sigrid`, e le app che lo usano: Phazly, Qamille, Ethel, la suite su Imago |

Ogni affermazione di questo documento è marcata con uno di tre stati:

- **[fatto]**: è nel codice su `develop`.
- **[da fare]**: è deciso, non è ancora scritto.
- **[aperto]**: aspetta una decisione del proprietario (sezione 16).

## 1. In breve

Sigrid oggi è due cose insieme: un motore (componenti, griglie, colore, movimento, suono, regole ADHD, nativo prima
di tutto) e un aspetto solo, quello degli strumenti da scrivania della suite. Su un telefono quell'aspetto non regge,
e un'app come Phazly non ci si porta sopra senza perdere la sua identità.

Questa specifica separa le due cose.

- **La base** è il motore. Non cambia da un'app all'altra e non ha un aspetto proprio da difendere.
- **Una direzione** è una veste completa della base: superfici, bordi, colore, carattere, icone, suoni, movimento,
  misure, telaio dell'app e modo di navigare. Cambia la direzione artistica, non i componenti.
- **Un'app** sceglie una direzione e il proprio colore. Nient'altro.

Le direzioni sono tre, per ora: `neotokyo`, `kinetic`, `clean`. Un'app che non ne nomina nessuna resta com'è oggi.

## 2. Glossario

| Termine | Significato |
|---|---|
| Base | Il motore comune: i quattro livelli di componenti, i motori di colore, movimento e suono, le griglie, le regole R1–R14, i principi ADHD, i controlli (`sigrid-check`, `sigrid-look`). Oggi si chiama Sigrid; il nome nuovo è una decisione aperta (D2). |
| Direzione | Una veste chiusa e completa della base. Un'app ne sceglie una. Il termine è una decisione aperta (D1). |
| Fisica | Come è disegnata una superficie o un controllo: ombra, filo, smusso, spessore, raggio. |
| Sistema colore | Da dove vengono i colori di una direzione: la scala delle superfici, l'accento, che cosa segna la selezione, se esiste un secondo colore, dove è ammesso un gradiente. |
| Telaio | La forma dell'app: dove stanno i luoghi (barra laterale, binario, schede in basso, cassetto), la barra in alto, il fondo, la misura della pagina. Nel codice è `FrameDef`. |
| Seme | L'unico colore che un'app scrive (`#rrggbb`). Il motore ricava tutto il resto. |
| Ambiente | Il preset che esiste già (`AMBIENTS`, sette voci). Si sovrappone alla direzione; vedi D1. |
| Aspetto di base | Quello che la base disegna senza direzione: l'aspetto della suite da scrivania (Muro, Mukade, Xiox, Shinatama, Daodan su Imago). |

## 3. Il problema

1. **Un solo aspetto.** Smussi lavorati sui bottoni, ombre a strati, controlli da 36px, angoli da 4/6/10px, grigi
   neutri: è giusto per uno strumento da scrivania, è sbagliato per un'app di consumo su un telefono.
2. **Il telefono è il punto debole.** Il telaio e le griglie reggono; l'aspetto no. La prova è il confronto del
   2026-12-10 tra Phazly vero e le stesse schermate fatte con i componenti della base (sezione 9).
3. **La fisica è scritta dentro i componenti.** Lo spessore dell'anello, il segno della scheda attiva, la forma di un
   giorno nella striscia, il peso di un titolo non sono leggibili da fuori: un tema non può cambiarli.
4. **Le regole sono scritte come valori.** «Pesi 400, 500 e 600», «mai un gradiente», «un solo bottone pieno
   nell'accento» sono l'espressione di un principio in un aspetto solo. Phazly rispetta gli stessi principi con altri
   valori (titoli a 700, selezione in grafite, gradiente solo sui dati).
5. **Due concetti per la stessa cosa.** Esistono già gli ambienti (colore, angoli, font, icone, suoni, telaio) e ora
   le direzioni (gli stessi, più la fisica). Due delle tre direzioni hanno lo stesso nome di un ambiente.
6. **Un'app oggi regola troppe manopole.** Colore, armonia, tono, forma, densità, font, icone, suoni, movimento,
   telaio: dieci scelte indipendenti che possono contraddirsi.

## 4. Obiettivi

- **O1. Un solo albero di componenti.** Nessun componente è duplicato o riscritto per una direzione. Stessi nomi,
  stesse proprietà, stesso comportamento.
- **O2. Nessuna regressione.** Un'app che non nomina una direzione disegna esattamente come prima. Nessuna regola del
  foglio di stile si applica senza `data-direction`.
- **O3. Una direzione è completa.** Possiede tutto ciò che fa l'identità visiva e sensoriale: sistema colore, fisica,
  misure, spazio, tipografia, icone, suoni, movimento, telaio, navigazione preferita, schermate modello.
- **O4. Un'app scrive due cose.** La direzione e il seme.
- **O5. Le soglie non si toccano.** Contrasto, bersaglio da 44px sotto un dito, anello di fuoco, movimento solo dopo
  un gesto, niente perdita di dati: valgono in ogni direzione.
- **O6. Replica verificabile.** `kinetic` si misura contro Phazly vero, fianco a fianco, a 390px in chiaro e in scuro.
- **O7. Il telefono è di prima classe.** Le parti che mancano a Phazly sul telefono entrano nella base, generiche.

## 5. Cosa non è

- Non è un costruttore di temi per l'utente finale. La direzione la sceglie l'app, alla radice, una volta.
- Non è un insieme di manopole libere. Una direzione è chiusa: un'app non ne sovrascrive i pezzi (D4).
- Non porta concetti di un'app nella base. `kinetic` nasce da Phazly ma non contiene calorie, pasti o macro.
- Non cambia l'aspetto della suite da scrivania.
- Non rinomina il pacchetto in questa fase (D2).

## 6. Il modello a tre strati

### 6.1 La base (invariante)

| Area | Che cosa contiene | Dove |
|---|---|---|
| Componenti | Primitivi, componenti, telaio, assemblaggi | `src/primitives`, `src/components`, `src/layout`, `src/assemblies` |
| Motore del colore | Da un seme a tutti i token, in chiaro e in scuro, OKLCH e APCA | `src/theme-engine.ts`, `src/color-theme.ts` |
| Soglie di contrasto | Testo 4,5:1; segni non testuali 3:1; APCA Lc 65 sui riempimenti | motore, `test/contrast.test.ts` |
| Griglia | Passo di 4px, mezzi passi da 2px | token di spazio |
| Movimento | Registro dei movimenti, molla calma, movimento solo dopo un gesto | `src/internal/motion-registry.ts` |
| Suono | Eventi semantici (`commit`, `toggle`, `delete`, `reject`, `undo`, `detent`, `cue`) | `InteractionSound` |
| Interazione | Comandi, annulla, segnali a distanza, tenere premuto | `CommandsProvider`, `useCommand` |
| Nativo prima di tutto | Risposta al tocco, gesti 1:1, 16px nei campi su telefono, altezze dell'ospite | componenti, `@acaprino/sigrid/tauri` |
| Principi ADHD | I cinque principi di flusso e R1–R14 come principi | `DESIGN.md`, `docs/design-laws.md` |
| Controlli | `sigrid-check`, `sigrid-look`, `sigrid-audit` | `bin/` |
| Parole | Inglese e italiano | `WordsProvider` |

### 6.2 La direzione (cambia tutto ciò che si vede e si sente)

| Area | Che cosa decide |
|---|---|
| Sistema colore | Scala delle superfici in chiaro e in scuro; accento; che cosa segna la selezione; armonia e secondo colore; tono; dove è ammesso un gradiente |
| Fisica | Ricette di elevazione; superficie dei bottoni e dei campi; raggi |
| Misure | Altezza di controlli e righe, margini |
| Spazio | Margine e passo dentro una card e una pagina |
| Tipografia | Carattere dell'interfaccia, dei titoli, delle cifre, del codice; peso e spaziatura dei titoli; misura del titolo di una card |
| Icone | Il pacchetto |
| Suoni | Il pacchetto |
| Movimento | Curva e passo |
| Telaio | Forma dell'app, posizione dei luoghi, fondo, misura |
| Parti vestibili | Anello, barre, schede in basso, striscia dei giorni, riga corrente, sezione (sezione 10) |
| Regole | L'espressione dei principi in quella direzione (sezione 11) |
| Schermate modello | Le schermate da cui un'app di quella direzione parte (sezione 12) |

### 6.3 L'app

Sceglie la direzione e il seme. Compone i componenti nelle sue schermate e li collega ai suoi dati. Non scrive classi,
stili, raggi, ombre, font.

```ts
// src/look.ts di un'app
// design-check-ignore-next-line color-value: il colore dell'app
export const LOOK = { direction: 'kinetic', color: '#d14500' } as const
```

## 7. Il contratto di una direzione

### 7.1 Il tipo [fatto]

`src/directions.ts`:

| Campo | Tipo | Che cos'è |
|---|---|---|
| `id` | `DirectionId` | `'neotokyo' \| 'kinetic' \| 'clean'` |
| `label` | `string` | Il nome mostrato |
| `description` | `string` | A che cosa serve, in una riga |
| `color` | `#rrggbb` | Il seme consigliato quando l'app non dà il suo |
| `tone` | `'calm' \| 'balanced' \| 'vivid'` | Quanto sono vivi i colori |
| `density` | `DensityDef` | Controlli (`md`, `sm`, `xs`), margini, righe |
| `font` | `FontId` | Carattere dell'interfaccia |
| `heading` | `{ font, weight } \| null` | Carattere e peso dei titoli, se diversi |
| `numeric` | `{ font } \| null` | Carattere delle cifre, se diverso |
| `monoFont` | `FontId \| null` | Carattere del codice |
| `iconPack` | id di pacchetto | Per `<IconProvider pack={…}>` |
| `soundPack` | id di pacchetto o `null` | Per `<InteractionSound pack={…}>` |
| `motion` | `{ ease, pace }` | Curva e passo del movimento |
| `frame` | `FrameDef` | Il telaio (7.3) |
| `signature` | `DirectionSignature` | La firma (12): i tratti che la fanno riconoscere, dove stanno i luoghi su scrivania e su telefono, le schermate, che cosa lascia fuori |

### 7.2 Le funzioni [fatto]

| Funzione | Che cosa fa |
|---|---|
| `DIRECTIONS`, `DIRECTION_IDS` | L'elenco |
| `isDirectionId(value)` | Riconosce un id |
| `directionById(id)` | La definizione |
| `directionTone(id)` | Il tono pronto per `applyTheme` e `applyKeptScheme` |
| `directionFrame(id)` | Il telaio, pronto per `DirectionShell` |
| `directionSignature(id)` | La firma, in parole |
| `directionTheme({ direction, color?, spot?, id?, label? })` | Il `ThemeDef` sicuro per il contrasto, costruito attorno al seme |
| `applyDirection(el, direction \| null, { scheme?, color?, spot? })` | Scrive `data-direction`, i caratteri, la densità; sulla radice del documento anche il passo del movimento; con `scheme` anche il tema. `null` toglie tutto |
| `DIRECTION_ATTRIBUTE` | `'data-direction'` |

`applyDirection` non accende il movimento né il suono, non sceglie le icone e non disegna il telaio: quelli restano
`MotionProvider`, `InteractionSound`, `IconProvider` e `AmbientShell` alla radice, alimentati da
`directionById(id)`.

### 7.3 Il telaio [fatto]

`FrameDef` (`src/ambients.ts`):

| Campo | Valori | Significato |
|---|---|---|
| `shell` | `line`, `sheet` | Regioni separate da fili, oppure l'area di lavoro come un foglio sul fondo della finestra |
| `top` | `bar`, `unified` | Barra in alto separata o unita |
| `nav` | `sidebar`, `rail`, `tabs`, `drawer` | Dove stanno i luoghi su una finestra larga |
| `statusBar` | vero, falso | La riga di stato al piede |
| `ground` | `paper`, `quiet` | Il fondo delle schermate |
| `measure` | `full`, `page`, `prose` | Quanto è larga la colonna del contenuto |
| `narrow` | `tabs`, `drawer` | Dove stanno i luoghi su una finestra stretta. Assente: `tabs` |
| `narrowStatus` | vero, falso | La riga di stato resta sotto la testa della schermata anche su una finestra stretta. Assente: falso |

Su una finestra stretta la testa è sempre un `PageHead`. Con `narrow: 'tabs'` i luoghi sono `BottomTabs` al piede
fino a cinque, altrimenti il cassetto; con `narrow: 'drawer'` sono nel cassetto a qualunque numero. La preferenza di
una direzione cede a ciò che l'app fa: più di cinque luoghi non stanno mai al piede.

### 7.4 I token di fisica [fatto]

`src/styles/theme.css`, dentro `@layer theme`. Ogni direzione li riscrive sotto
`[data-direction="<id>"]` e sotto ogni ambito di schema annidato.

| Token | Che cosa disegna |
|---|---|
| `--elevation-light-xs … -float`, `--elevation-dark-xs … -float` | Le cinque elevazioni, per schema. `xs` è la card |
| `--surface-button-solid-light/-dark` | La superficie del bottone pieno |
| `--surface-button-pressed` | Il bottone premuto |
| `--surface-button-outline-light/-dark` | Il bottone a contorno |
| `--surface-field-light/-dark` | Il campo |
| `--card-pad`, `--card-gap` | Margine e passo dentro una `Card` senza `pad` e `gap` dichiarati |
| `--card-title-size`, `--card-title-leading` | Titolo di una card |
| `--card-description-size`, `--card-description-leading` | Riga sotto il titolo |
| `--page-pad`, `--page-gap` | Margine e passo di una `Page` |

Una ricetta che non disegna nulla è `0 0 0 0 transparent`, mai `none`: le ricette stanno dentro liste separate da
virgole.

## 8. Le tre direzioni

### 8.0 Senza direzione: l'aspetto di base [fatto]

Non è una direzione e non ha un id. È ciò che la base disegna da sola e ciò che usa la suite su Imago.

| | |
|---|---|
| Superfici | Grigi del catalogo: pagina `#f4f4f4`, fondo incassato `#e9e9e9`, fogli bianchi; scuro `#101010` |
| Fisica | Smusso lavorato sui bottoni, ombre a strati |
| Misure | Controlli 36/32/28px, righe 40px |
| Angoli | 4/6/10px |
| Card | 16px di margine, 12px di passo, titolo 16/20px, descrizione 12/16px |
| Carattere | Instrument |
| Icone | Dreamdiver |

La bozza 1 la chiamava `imago` e la contava come direzione. È stata tolta dall'elenco il 2026-12-10: una direzione che
non cambia nulla confonde, e l'aspetto di base non ha bisogno di un nome per esistere.

### 8.1 `neotokyo` [fatto]

Un HUD tecnico: programmazione, DevOps, agenti.

| | |
|---|---|
| Seme | `#0294d8` |
| Tono | `vivid` |
| Armonia | `tetradic` |
| Superfici | Quelle dell'ambiente `neotokyo`: fondo chiaro luminoso, scuro profondo tinto dal tema |
| Fisica | Nessuna ombra. Un filo netto da 1px nel colore del bordo dei controlli (`--color-input`) al posto di ogni elevazione; da `md` in su anche un'ombra corta e stretta. Bottoni e campi piatti |
| Angoli | 0px |
| Bordi dei controlli | `strong` (3:1) |
| Tasti | `boxed` |
| Misure | `compact`: controlli 32/28/24px, righe 32px |
| Card | 12px di margine, 8px di passo |
| Carattere | Exo per l'interfaccia, Chakra a 600 per i titoli, mono per cifre e codice |
| Icone | `NEOTOKYO_ICONS` |
| Suoni | `neotokyo` |
| Movimento | `ease-out`, passo 0,8 |
| Telaio | `hud`: fili, barra in alto, binario, riga di stato, fondo pagina, misura piena |

### 8.1b `desk` [fatto]

Un terminale di trading o una plancia operativa densa. È ricavata da Jupiter (`acaprino/jupiter`, commit `ff6590f`:
`jupiter-desktop/src-react/src/lib/look.ts` e `src/styles/globals.css`), che usa già la base.

| | Valore | In Jupiter |
|---|---|---|
| Seme | `#0b62c4` | Uguale |
| Tono | `balanced` | — |
| Armonia | `monochromatic`, nessun secondo colore se l'app non ne dichiara uno | Un solo blu |
| Superfici in chiaro | Pagina `#fdfdfc`, fondo incassato `#f7f5f3`, pannelli `#ffffff`, filo `#dddad5`, inchiostro `#1f1e19`, testo quieto `#5f5b4e` | `--background`, `--surface-deep`, `--card`, `--border`, `--foreground`, `--muted-foreground` |
| Superfici in scuro | Pagina `#0d1117`, fondo incassato `#090c10`, pannelli `#161b22`, menu `#23282f`, filo `#323943`, inchiostro `#eceff4`, testo quieto `#8b97a7` | Gli stessi token nel tema scuro; il fondo incassato è una scelta di questa specifica |
| Fisica | Nessuna ombra: un filo netto da 1px nel colore del divisore; bottoni e campi piatti | Raggio zero, «stile terminale» |
| Angoli | 0px | Uguale |
| Bordi dei controlli | `strong` | — |
| Tasti | `boxed` | — |
| Misure | Controlli 28/24/24px, margini 10/8/6px, righe 24px | Uguale |
| Pannello | 8px di margine e di passo, titolo 13/18px | — |
| Pagina | 8px di margine e di passo | — |
| Carattere | IBM Plex Sans; cifre e codice nel carattere monospaziato | IBM Plex Sans e IBM Plex Mono |
| Icone | `LUCIDE_ICONS` | `lucide-react` |
| Suoni | `desk` | — |
| Movimento | `ease-out`, passo 0,7 | — |
| Telaio | `workstation`: fili, barra bassa con i menu a filo (`top: 'menu'`), i luoghi come riga di tasti con icona e parola (`nav: 'keys'`), nessuna barra laterale, riga di stato sotto i tasti, piede dell'app, misura piena | `AppHeader` con `AppMenuBar`, `AppToolbar`, pannelli `Dock`, `StatusBar` |

Da fare per `desk`:

- I colori di mercato di Jupiter (lungo `#198653` e corto `#bf3a2b` in chiaro, `#48d583` e `#e74d3c` in scuro, più
  un blu per la direzione «corta» distinta dal rosso) non sono nella direzione: servono come toni semantici di dato
  nella base (`long`, `short`), non come colori scritti dall'app.
- La scala di testo di Jupiter ha 15 e 11px, fuori dalla scala della base: stessa decisione di D7.
- La cifra monospaziata della base è JetBrains Mono, non IBM Plex Mono.

### 8.1c Il telaio della finestra è della direzione [fatto]

Decisione del 2026-12-10: la cornice non è uguale per tutte le app, è uguale dentro una direzione. `FrameDef` sceglie,
oltre a `shell`, `top`, `nav`, `statusBar`, `ground` e `measure`:

| Campo | Valori |
|---|---|
| `top` | `bar`, `unified`, `none`, `menu` (i menu dell'app a filo nella barra) |
| `nav` | `sidebar`, `rail`, `tabs`, `drawer`, `keys` (riga di tasti con icona e parola) |
| `bar` | `low`, `regular`, `tall` |
| `window` | `square`, `soft` (8px), `round` (14px) |
| `foot` | `none`, `status`, `keys`, `both` |

Resta della base, uguale ovunque: le parti con cui il telaio è disegnato (`TitleBar`, `Menubar`, `ToolbarButton`,
`StatusBar`, `KeyHints`), i tasti (F10 per i menu, Ctrl+K per i comandi), i pulsanti della finestra, il passaggio a
`PageHead` su un telaio stretto. Dove stanno i luoghi su un telefono è della direzione (`narrow`, `narrowStatus`, 12).
Una direzione non porta mai una parte sua.

### 8.2 `kinetic` [fatto in parte]

Un'app di consumo calma, su un telefono. È ricavata da Phazly (stile «Calm»), commit `61cc37d` di
`acaprino/phazly-app`: `shared/brand/brand.css`, `shared/ui/tokens`, `shared/ui/styles/utilities/calm.css`.

**Sistema colore [fatto]**

| Token | Chiaro (Whiteout) | Scuro (Blackstone) | Origine in Phazly |
|---|---|---|---|
| Pagina | `#f4f5f7` | `#161719` | `--background` |
| Fondo incassato | `#e9ecef` | `#111214` | `--secondary` in chiaro; in scuro è una scelta di questa specifica, Phazly non ne ha uno sotto la pagina |
| Card | `#ffffff` | `#212224` | `--card` |
| Ciò che si apre sopra | `#ffffff` | `#212224` | `--popover` |
| Menu | `#ffffff` | `#2b2d30` | `--secondary` in scuro |
| Filo | `#e1e4e8` | `#3a3d42` | `--border` |
| Inchiostro | `#212529` | `#f1f3f5` | `--foreground` |
| Testo quieto | `#5c636a` | `#b3b8be` | `--text-secondary`, `--text-tertiary` |
| Bordo dei controlli | `#adb1b7` | `#777c83` | `--border-strong` |
| Accento come testo | `#b83a00` | `#ffa476` | `--primary-text` |
| Accento come riempimento | `#d14500` | `#ffa476` | `--primary` (Nitro) |

- Con il seme proprio (`#d14500`) l'accento è quello dichiarato sopra. Con il seme di un'altra app lo ricava il
  motore.
- **La selezione è in grafite**, non nell'accento (`selection: 'neutral'`): il giorno scelto, il segmento acceso, il
  segno di spunta. In Phazly è `--action` (`#212529` in chiaro, `#e9ecef` in scuro).
- L'accento resta a un'azione sola e ai dati.
- Il motore sposta un valore dichiarato solo quando una coppia scende sotto la soglia; ogni spostamento va elencato
  qui quando viene misurato. **[da fare]**: misurare le coppie e riportarle.

**Fisica [fatto]**

| | Chiaro | Scuro |
|---|---|---|
| Card (`xs`, `sm`) | Un filo interno in alto, più `0 1px 2px` al 6% e `0 10px 24px -14px` al 22% | `0 1px 0` al 50% e `0 14px 26px -18px` al 90% |
| Ciò che si apre (`md`) | Anello da 1px al 5%, `0 2px 4px` al 5%, `0 12px 28px -6px` al 12% | Anello da 1px dell'inchiostro all'8%, due ombre scure |
| Ciò che galleggia (`lg`, `float`) | Anello da 1px al 6%, `0 4px 8px -2px` all'8%, `0 16px 28px -8px` al 16% | Come `md`, più profonde |
| Bottone pieno | Piatto | Piatto |
| Bottone a contorno | Colore della card dentro un filo da 1px (`--color-input`) | Uguale |
| Campo | Piatto | Piatto |

**Misure, spazio, tipografia [fatto]**

| | Valore | In Phazly |
|---|---|---|
| Controlli | 44/36/28px | Bottone 48px di default; il bottone Calm è più basso con area di tocco da 44px |
| Righe | 52px, 14px di margine | 13px sopra e sotto il contenuto |
| Angoli | 8/12/20px; bottone 12px; chip a pillola | Bottone Calm 12px; card della Home 20px; chip `9999px` |
| Card | 16px di margine, 12px di passo | `12px 16px` |
| Titolo di una card | 17/22px | 17px, 600, spaziatura −0,015em |
| Riga sotto il titolo | 13/18px | 13px |
| Pagina | 16px di margine, 14px di passo | `page-shell`: 16px; 14px tra le card |
| Carattere | Figtree | Figtree Variable |
| Icone | `PHOSPHOR_ICONS` | Phosphor |
| Suoni | `kinetic` | — |
| Movimento | `ease-out`, passo 1 | Transizioni da 120 a 200 ms |
| Telaio | `feed`: fili, barra in alto, schede nella barra, niente riga di stato, fondo pagina, misura `page` | Schede a pillola in basso su telefono, schede nella barra sopra una colonna centrata su scrivania |

**Che cosa manca per essere Phazly [da fare]**: tutta la sezione 10.

### 8.3 `clean` [fatto in parte]

Uno strumento professionale per un lavoro lungo e quieto: posta, pratiche, gestionale. È l'aspetto che Qamille ed
Ethel hanno già, con tutto ciò che fa rumore tolto.

Da dove parte:

- **Ethel** (`design/ethel-ui/src/themes.ts`, modello «Bright»): `colorTheme` con grigi neutri puri
  (`ground: 'neutral'`), barra laterale `tenue`, tono `balanced`, seme teal `#00857a`, armonia `complementary` per il
  secondo colore.
- **Qamille** (`desktop/src/theme/compatto.ts`): `colorTheme` con seme indaco `#4f46e5`, fondo `#1a202c`, nessun
  secondo colore, densità `compact`, angoli 4/6/10px, bordi dei controlli `strong`, tasti `boxed`, schede `bold`.

| | `clean` | Rispetto a Qamille ed Ethel oggi |
|---|---|---|
| Seme | `#00857a` | Il teal di Ethel |
| Tono | `calm` | Loro: `balanced` |
| Armonia | `monochromatic`, nessun secondo colore se l'app non ne dichiara uno | Ethel: `complementary` |
| Superfici | I grigi neutri del motore (`#fafafa` in chiaro, `#111111` in scuro), barra laterale `tenue` | Uguali a Ethel |
| Materiale | `solid` | Loro: il vetro di default |
| Fisica | Bottoni piatti; un filo da 1px nel colore del divisore attorno a una card al posto dell'ombra; ciò che si apre tiene il filo e prende un'ombra corta | Loro: smusso e ombre a strati |
| Bordi dei controlli | `divider` | Qamille: `strong` |
| Tasti | `plain` | Qamille: `boxed` |
| Angoli | 6/8/12px | Loro: 4/6/10px |
| Misure | `normal`: 36/32/28px, righe 40px | Qamille: `compact` |
| Card | 20px di margine, 16px di passo, titolo 16/20px, descrizione 13/18px | Loro: 16px e 12px, descrizione 12px |
| Pagina | 32px di passo; 32px di margine da 860px in su | Loro: 24px |
| Carattere | Instrument | Uguale |
| Icone | Dreamdiver | Uguale |
| Suoni | `focus` | — |
| Movimento | `ease-out`, passo 1,1 | Più lento del 10% |
| Telaio | `workspace`: fili, nessuna barra in alto, barra laterale alta quanto la finestra, niente riga di stato, fondo pagina, misura piena, `narrow: 'drawer'` | Il cassetto su telefono |

Nota: fino al 2026-12-10 `clean` era un'altra cosa (pagina bianca pura, zinco, Inter, Lucide, blu, sul modello di
shadcn/ui). È stato rifatto su Qamille ed Ethel per decisione del proprietario; la riga nel registro delle
provenienze va aggiornata. **[da fare]**

**[aperto]** Che cosa vuol dire «più calmo e consapevole» oltre a quanto sopra: vedi D5.

## 9. La prova: Phazly vero contro la base vestita

Metodo usato il 2026-12-10, da ripetere a ogni passo:

1. In `acaprino/phazly-app`: `npm ci --prefix shared`, `npm ci --prefix react-app`, `npm ci --prefix gallery-app`,
   `npm run ui:gallery`. La gallery serve le schermate intere con la persona dimostrativa.
2. Fotografare a 390×844 `preview.html?component=ScreenHome&variant=Default&mode=light` (e `dark`), `ScreenDiario`,
   `ScreenStats`, `ScreenSettings`.
3. Costruire le stesse schermate con i soli componenti della base sotto `kinetic`, alla stessa misura.
4. Affiancarle e contare le differenze.

Esito del primo confronto (Home chiaro, Diario chiaro, Home scuro): colori, carattere, raggi delle card, ombre e
bottoni a contorno coincidono. Tutto il resto no, e ogni differenza cade in una parte non vestibile (sezione 10).

## 10. Le parti da rendere vestibili [da fare]

Regola: una parte diventa vestibile leggendo token con il valore di oggi come default, così l'aspetto di base non
cambia di un pixel (O2). È lo stesso metodo già applicato a `Card` e `Page`.

| # | Parte | Oggi nella base | In Phazly | Token o attributo proposto |
|---|---|---|---|---|
| 1 | Titoli (`Heading`, `PageHead`, titolo di card) | Peso massimo 600, nessuna spaziatura | Titolo di pagina 22px/700/−0,025em; sezione 15px/700/−0,01em; card 17px/600/−0,015em | `--heading-weight`, `--heading-tracking`, `--page-title-size`, `--section-title-size` |
| 2 | `ProgressRing` | Traccia spessa, estremità arrotondata | Traccia sottile, pallino ad anello sulla punta | `--ring-stroke`, `--ring-track`, `data-ring-tip` (`none`, `dot`) |
| 3 | `Progress` | Barra arrotondata | Barra da 3px, estremità squadrate | `--progress-height`, `--progress-radius` |
| 4 | `BottomTabs` | Lineetta sopra la scheda attiva | Pillola dietro l'icona attiva, icona piena, etichetta più marcata | `data-tabs-mark` (`line`, `pill`), variante piena dell'icona attiva |
| 5 | Azione centrale di `BottomTabs` | Non esiste | Un «+» tondo nell'accento, sporgente, al centro della barra | Nuova proprietà `action` di `BottomTabs`: è l'unica azione piena della schermata (R3) |
| 6 | `DayStrip` | Pillole grigie, la scelta in grafite | Giorno della settimana piccolo, numero grande; il giorno scelto è un cerchio pieno; un puntino sotto segna i giorni con dati | `data-days` (`pill`, `disc`), `note` come puntino |
| 7 | Riga corrente (`ItemRow current`) | Fondo grigio e barretta a sinistra | Il titolo nell'accento, nessun fondo | `data-current-mark` (`fill`, `ink`) |
| 8 | Cifra di una riga (`ItemRow meta`) | Testo piccolo quieto | Cifra grande in grassetto seguita dal totale piccolo | Una forma `figure` di `meta`: valore e totale |
| 9 | Bottone tondo | `size="icon"` è quadrato arrotondato | Cerchio a contorno da 44px | `--radius-icon-button` |
| 10 | Sezione piatta | `Card` è sempre una superficie rialzata | Nel Diario e nelle Statistiche una «card» è una sezione trasparente con un filo in alto | `Card variant="section"`, oppure `Section` con filo; la direzione sceglie il default |
| 11 | `Switch` | Quello della base | 46×28px, pomello da 22px, traccia accesa nell'accento | `--switch-width`, `--switch-height`, `--switch-thumb` |
| 12 | Chip di scelta | `Badge`, `ToggleGroup` | Pillola 11,5px/600; accesa in grafite | Già coperto da `selection: 'neutral'` e dal raggio del chip; verificare la misura |
| 13 | Etichetta di sezione | — | 13px/600/maiuscolo/spaziatura 0,08em | `--label-transform`, `--label-tracking` |
| 14 | Gradiente sui dati | Vietato ovunque | `--accent-gradient` (accento → accento chiaro) solo come colore di un dato | `--data-gradient`, leggibile solo da anello, barre e grafici |

Ordine di lavoro: 5 e 4 (la barra in basso è ciò che si nota per primo), 2, 6, 1, 7 e 8, 3, 9, 10, 11, 13, 14.

Per ogni riga il lavoro è lo stesso:

1. Aggiungere il token o l'attributo con il valore di oggi come default.
2. Farlo leggere al componente.
3. Riscriverlo sotto `[data-direction="kinetic"]`.
4. Dare un nome al movimento nel registro, se la parte si muove.
5. Rifare il confronto della sezione 9.

## 11. I principi e la loro espressione per direzione [da fare]

Le regole di `DESIGN.md` vanno riscritte in due righe ciascuna: il principio, che vale sempre, e la sua espressione,
che è della direzione.

| Regola | Principio (invariante) | Base | `neotokyo` | `kinetic` | `clean` |
|---|---|---|---|---|---|
| R2, accento | Un colore dice dove guardare e che cosa premere | Azione primaria, selezione, ciò che è acceso | Come la base | Una sola azione e i dati; la selezione è in grafite | Come la base, tono calmo |
| R3, un'azione | Una sola azione principale in vista per regione | Un bottone pieno nell'accento | Come la base | L'azione centrale della barra, oppure un bottone pieno; il secondario è a contorno sul colore della card | Come la base |
| R4, elevazione | Le superfici salgono in una direzione sola | Ombra | Filo netto | Filo in alto e un'ombra morbida; nelle schermate di lettura, sezioni piatte | Filo |
| R7, scala | Poche misure, sempre le stesse | 12, 13, 14, 16, 18, 20, 24px; pesi 400, 500, 600 | Come la base | Aggiunge 17 e 22px e il peso 700 | Come la base |
| Gradienti | Il colore non decora | Nessuno | Nessuno | Solo come colore di un dato | Nessuno |
| Movimento | Solo dopo un gesto, mai in ciclo | Curva `fluent` | Più secco | Passo 1 | Più lento |

Conseguenza per i controlli:

- `sigrid-look` legge `data-direction` della radice e ne applica le attese: le misure e i pesi ammessi per
  `type-size` e `type-weight`, i raggi per `radius`. La regola `radius` legge già i raggi dall'elemento misurato
  **[fatto]** e il risultato riporta la direzione **[fatto]**; le altre attese sono **[da fare]**.
- `one-primary` conta l'azione centrale di `BottomTabs` come l'azione piena della schermata. **[da fare]**
- La regola dei gradienti di `sigrid-check` ammette `--data-gradient` solo nelle parti di dati. **[da fare]**
- `contrast` non cambia: le soglie sono della base.

## 12. Telaio, navigazione e schermate modello

Ogni direzione ha un modo preferito di muoversi e un insieme di schermate da cui partire. È la sua firma
(`DirectionSignature`, `directionSignature(id)`) **[fatto]**: i tratti che la fanno riconoscere a nome coperto, dove
stanno i luoghi su scrivania e su telefono, le schermate che prende di solito e che cosa lascia fuori. Il telaio
(`frame`) ne porta la parte che `DirectionShell` disegna; il resto è per chi compone le schermate. Nessuna coppia di
direzioni ha lo stesso telaio.

| | `dreamdiver` | `neotokyo` | `desk` | `kinetic` | `clean` |
|---|---|---|---|---|---|
| Su scrivania | Schede nella barra del titolo, barra laterale essenziale accanto al foglio per le cose della persona | Binario di icone sotto una barra bassa, stato sotto la barra e al piede | Menu e schede di lavoro in una barra bassa, nessuna barra laterale | Schede nella barra sopra una colonna centrata | Barra laterale alta quanto la finestra, nessuna barra in alto |
| Su telefono | Schede in basso a linea, cassetto per le cose della persona | Schede in basso, la riga di stato resta sotto la testa | Schede in basso attorno all'azione, un pannello alla volta | Schede a pillola in basso con l'azione centrale | Cassetto, aperto dalla testa della schermata |
| Schermate | Un elenco con accanto ciò che è scelto | Pannelli strumento affiancati: esecuzioni, registri, telemetria | Pannelli agganciati, al più una plancia di riquadri | Un protagonista, poi card o un elenco semplice | Elenchi e pratiche con il loro dettaglio, pagine di lettura |
| Lascia fuori | Una barra laterale che ripete i luoghi | Ombre morbide e angoli tondi, uno stato dietro un tocco | Barra laterale, ombre sotto le card, righe ariose | Barra laterale fino a cinque luoghi, pannelli divisi, tabelle dense | Barra del titolo, schede in basso, un secondo colore |

Tre vincoli tengono insieme le cinque:

1. **La preferenza cede alla funzione.** Dove stanno i luoghi dipende prima da quanti e quali sono (`docs/patterns.md`,
   «Choosing how to move around»): oltre cinque sono barra laterale su scrivania e cassetto su telefono, in ogni
   direzione.
2. **Su telefono le forme sono poche.** Schede al piede, cassetto, hub: la distinzione viene dalla forma più la variante
   (linea o pillola, azione centrale, riga di stato), non da cinque navigazioni diverse. L'hub è contenuto dell'app
   (`HubGrid`, `NavPages`), non una scelta del telaio.
3. **Cambia dove stanno i luoghi, non come si agisce.** Tavolozza dei comandi, tasti, ritorno indietro e scorrimento
   restano uguali in ogni direzione.

`desk` su telefono tiene le schede al piede con l'azione al centro, come nel suo esempio: i menu non sono disegnati
su un telaio stretto, ogni loro voce resta un comando.

Gli stessi quattro schermi **[fatto]**: nello showcase la pagina di ogni direzione mostra una sola app di riferimento
(`showcase/direction-screens.tsx`), uguale in tutte, nel telaio della direzione: una finestra da scrivania e quattro
telefoni, uno per schermo. I quattro schermi sono i quattro impianti di cui un'app è fatta di solito: un protagonista
sopra un elenco semplice, un elenco letto a colpo d'occhio, card, una pagina di impostazioni. L'app ha una sola azione:
sta al centro delle schede in basso dove la direzione la mette lì (`kinetic`, `desk`), altrimenti nella testa della
schermata. Così ciò che cambia da una pagina all'altra è la direzione e nient'altro.

Schermate modello **[da fare]**, in `agents/examples` e nello showcase, una serie per direzione:

- `kinetic`: casa con il protagonista e le card; diario di un giorno con la striscia della settimana; statistiche;
  profilo e impostazioni; primo avvio; foglio di aggiunta rapida.
- `clean`: posta in tre colonne; elenco di pratiche con il suo dettaglio; impostazioni.
- `neotokyo`: plancia di agenti; terminale con il suo stato; registro di eventi.

Le schermate modello di `kinetic` hanno il contenuto di un'app generica (un diario, un piano), non di Phazly.

## 13. Le parti che mancano sul telefono [da fare]

Phazly le ha scritte per sé. Entrano nella base, generiche, per ogni app.

| Parte di Phazly | Che cosa fa | Nella base oggi | Proposta |
|---|---|---|---|
| `collapsed-tab-header` | La testa grande si riduce a una riga mentre si scorre | `PageHead` è fissa | `PageHead collapse` |
| `pull-to-refresh-indicator` | Tirare giù per aggiornare | Manca | `ScrollArea onRefresh` |
| `swipeable-tab-view` | Scorrere di lato tra i luoghi | `NavPages` scorre solo indietro | `BottomTabs swipe` sul contenuto del telaio |
| `swipeable-row` | Azioni scorrendo una riga | `ItemRow swipe` esiste | Verificare che copra i casi di Phazly |
| `quick-add-sheet` | Il foglio aperto dall'azione centrale | `Sheet` esiste | Collegarlo a `BottomTabs action` |
| `ios-scroll-view` | Rimbalzo e inerzia nativi | Gestiti dal telaio | Verificare |
| Barra fissa dei dati | Le cifre restano sotto la testa quando la loro card è scorsa via | Manca | `PageHead` con una riga che compare |

Prima di aggiungerne una: cercarla nel catalogo, e aggiungerla solo se una funzione la richiede davvero.

## 14. Showcase e verifica

- La galleria dei prototipi offre l'aspetto di base, poi le tre direzioni, poi gli ambienti. **[fatto]**
- Una direzione si vede nel suo colore, non in quello del prototipo. **[fatto]**
- `?direction=<id>` nell'indirizzo sceglie la direzione. **[fatto]**
- Una pagina di confronto per `kinetic` con le schermate della sezione 9. **[da fare]**

Controlli per ogni modifica:

| Controllo | Attesa |
|---|---|
| `npm run design:lint`, `design:check`, `lint`, `typecheck`, `showcase:typecheck`, `typecheck:test` | Puliti |
| `npm test` | Verde; `test/directions.test.ts` tiene il contratto, `test/contrast.test.ts` prova ogni direzione con più semi in chiaro e in scuro |
| `npm run build`, `npm run tokens:check`, `npm run agents` | Aggiornati |
| `sigrid-look` su un prototipo per direzione | Zero errori a 390px e 1440px, in chiaro e in scuro |
| Senza direzione | Stessi token e stesse misure di prima |
| Confronto con Phazly | Le differenze della sezione 10 scendono a ogni passo |

Limite: al più 100 casi tra Vitest e Playwright; i casi nuovi si aggiungono a quelli esistenti.

## 15. Migrazione delle app

| App | Oggi | Passo |
|---|---|---|
| Muro, Mukade, Xiox, Shinatama, Daodan | Aspetto di base tramite Imago | Nessuno |
| Qamille | `colorTheme` con i parametri di `compatto.ts` | Passa a `clean` quando D5 è deciso; tiene il suo indaco come seme. La densità `compact` è una decisione sua da rivedere (D4) |
| Ethel | Modello «Bright» in `@ethel/ui` | Passa a `clean`; i dieci colori a scelta dell'utente restano semi |
| Phazly | Stile proprio, non su Sigrid | Passa a `kinetic` dopo la sezione 10 e la 13; le dieci palette diventano dieci semi |

Per un'app che adotta una direzione:

1. `src/look.ts` tiene `direction` e `color`.
2. Nel file d'ingresso: `applyDirection(document.documentElement, direction)` e `applyKeptScheme` con
   `directionTheme` e `directionTone`.
3. Alla radice: `IconProvider`, `InteractionSound`, `MotionProvider` e `AmbientShell` alimentati da
   `directionById(direction)`.
4. Via ogni chiamata a `applyFont`, `applyDensity`, `colorTheme`, `ambientTheme` e ogni raggio o forma dichiarati.
5. `sigrid-audit` con l'indirizzo dell'app.

Il punto 3 oggi sono quattro righe. **[da fare]** Un solo componente `DirectionRoot direction color` che le monta.

## 16. Decisioni aperte

| # | Domanda | Raccomandazione |
|---|---|---|
| D1 | Come si chiama il concetto: direzione, ambiente, shell, altro? | **Direzione**, e una cosa sola: gli ambienti confluiscono nelle direzioni. Oggi esistono sette ambienti e tre direzioni che fanno quasi lo stesso lavoro, e `neotokyo` e `kinetic` sono in entrambi gli elenchi. Gli ambienti che restano utili diventano direzioni quando servono; gli altri si tolgono con un avviso di deprecazione. `AmbientShell` diventa il telaio di una direzione |
| D2 | Il nome della base | `Dreamdiver` (è già il nome del set di icone di default, che diventa «le icone proprie»). `Chrysalis` è già il nome di un altro repository del proprietario. È un cambio di pacchetto, repository e import in ogni app: una versione dedicata, non questa |
| D3 | `DirectionProvider` esiste già e riguarda il verso di scrittura (da destra a sinistra) | Rinominarlo `WritingDirectionProvider` tenendo il vecchio nome come alias per una versione |
| D4 | Una direzione è chiusa o ammette ritocchi dell'app? | Chiusa, con due eccezioni dichiarate: il seme e la densità. Qamille vive in `compact` |
| D5 | Che cosa rende `clean` «più calmo e consapevole» | Proposta in 8.3. Da confermare guardando Qamille ed Ethel vestite, non sulla carta |
| D6 | `kinetic` copia Phazly anche dove Phazly è sotto soglia? | No. Il testo bianco sull'accento è sotto 4,5:1 in quattro palette di Phazly (il loro punto aperto 64): il motore tiene la soglia e la differenza viene elencata |
| D7 | Le misure fuori scala di `kinetic` (17 e 22px, peso 700) | Ammesse come espressione di R7 in quella direzione (sezione 11), non come eccezioni al controllo |
| D8 | Le direzioni viaggiano in un solo foglio di stile o in un'entrata ciascuna? | Un solo foglio finché sono tre: sono poche decine di righe ciascuna |

## 17. Piano

| Fase | Contenuto | Fatto quando |
|---|---|---|
| 0 | Contratto, token di `Card` e `Page`, tre direzioni, showcase, prove | **[fatto]** |
| 1 | Decisioni D1, D3, D4, D7 | Il proprietario le chiude |
| 2 | Barra in basso: segno a pillola e azione centrale (righe 4 e 5) | Il confronto della Home coincide al piede |
| 3 | Anello, barre, striscia dei giorni (righe 2, 3, 6) | Il confronto coincide nella card principale e nella testa del Diario |
| 4 | Titoli, riga corrente, cifra di riga, bottone tondo, sezione piatta (righe 1, 7, 8, 9, 10) | Il confronto del Diario coincide |
| 5 | Principi ed espressioni in `DESIGN.md`; i controlli leggono la direzione (sezione 11) | `sigrid-look` è pulito in ogni direzione senza eccezioni scritte a mano |
| 6 | Parti del telefono (sezione 13) | Phazly non ha più una parte propria che la base non offre |
| 7 | Schermate modello e `DirectionRoot` (sezioni 12 e 15) | `sigrid-new --direction kinetic` scrive un'app che parte |
| 8 | `clean` su Qamille ed Ethel (D5) | Le due app la adottano senza ritocchi |
| 9 | Phazly su `kinetic` | Phazly gira sulla base e si distingue dall'originale solo dove elencato in D6 |
| 10 | Nome della base (D2) | Versione dedicata |

## 18. Percorsi d'uso

**P1. Una nuova app di consumo.** Lo sviluppatore lancia `sigrid-new` con `--direction kinetic` e il suo colore.
L'app che parte ha Figtree, le icone Phosphor, le card bianche sul fondo freddo, le schede in basso con l'azione
centrale. Non ha scritto un font, un raggio, un'ombra.

**P2. Un'app della suite.** Nessuno tocca nulla. Dopo l'aggiornamento della base, Muro disegna identico: stessi
token, stesse misure.

**P3. Cambiare direzione.** In `look.ts` `'clean'` diventa `'neotokyo'`. Al riavvio tutto è squadrato, fitto, con i
fili netti e il binario a sinistra. Nessuna schermata è stata riscritta.

**P4. Portare Phazly.** Le schermate di Phazly vengono ricomposte con i componenti della base. A 390px, accanto
all'originale, la differenza è quella elencata in D6 e nient'altro.

**P5. Un agente che scrive codice.** Legge `AGENTS.md`, trova la direzione in `look.ts`, usa i componenti del
catalogo. `sigrid-look` gli dice se ha scritto una misura che la direzione non ammette.

## 19. Stato del codice al 2026-12-10

| File | Che cosa contiene |
|---|---|
| `src/directions.ts` | Il contratto, le tre direzioni, `directionTheme`, `applyDirection` |
| `src/styles/theme.css` | I token di card e pagina e la fisica di ogni direzione |
| `src/primitives/card.tsx`, `src/primitives/layout.tsx` | `Card` e `Page` leggono i token |
| `src/themes.ts` | `data-direction` tra gli attributi di un tema |
| `bin/page-audit.mjs` | `radius` legge i raggi dell'elemento; il risultato porta la direzione |
| `showcase/hosts.tsx`, `showcase/examples.tsx` | La galleria |
| `test/directions.test.ts`, `test/contrast.test.ts` | Le prove |
| `docs/reference.md`, `AGENTS.md` | La descrizione per chi usa il pacchetto |
| `docs/component-provenance.md` | Le fonti: Phazly per `kinetic` |

Nel codice dal 2026-12-10 anche la firma e la navigazione preferita della sezione 12 (`signature`, `narrow`,
`narrowStatus`); le schermate modello della 12 restano da fare.

Non ancora nel codice: tutta la sezione 10, la 11, la 13, `DirectionRoot`, le decisioni della 16.
