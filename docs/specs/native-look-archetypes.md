# Archetipi per un aspetto e una risposta nativi

**Stato della proposta · Bozza per il futuro, da valutare.** Le opzioni descritte qui sono ipotesi
di progetto. I temi disponibili, le preferenze salvate e i valori predefiniti restano invariati.

## Esperienza desiderata

Chi usa un'app dovrebbe poter scegliere un aspetto familiare e ritrovarlo anche nei piccoli gesti.
Aprendo un menu, per esempio, la persona dovrebbe riconoscere lo stile dalle superfici, dalla
tipografia, dalla risposta alla pressione e dal modo in cui compare la selezione. Il comando
dovrebbe partire subito, anche se la transizione è ancora in corso.

Sigrid fornirebbe gli stessi componenti e le stesse regole di accessibilità a tutte le app.
Nelle app Tauri, le funzioni native resterebbero affidate al sistema operativo tramite Tauri e i
suoi plugin. Dove presente, Imago continuerebbe a gestire la finestra e il telaio dell'app.
Scegliere Cupertino su Windows, per esempio, lascerebbe intatti i comandi di sistema, le scorciatoie
e il comportamento della finestra di Windows.

## Scelta della persona

L'app manterrebbe il proprio tema finché la persona non sceglie un'alternativa. La scelta sarebbe
memorizzata per app, con anteprima e possibilità di tornare all'aspetto iniziale. Il nome di ciascun
archetipo indica una fonte di ispirazione. I dettagli della tabella sono da provare sui componenti Sigrid.

| Scelta | Superfici e controlli | Risposta all'interazione |
|---|---|---|
| Sigrid originale | Tema e densità scelti dall'app | Risposta prevista dal tema attuale |
| Fluent | Piani sovrapposti, bordi sottili, controlli compatti | Evidenziazione discreta e movimenti brevi e precisi |
| Cupertino | Superfici traslucide dove disponibili, forme morbide, tipografia di sistema | Transizioni fluide con elasticità contenuta |
| Material | Superfici tonali, profondità e forme arrotondate | Cambi di stato ben visibili e movimento espressivo |
| Automatico | Segue la piattaforma quando la persona lo richiede | Su piattaforme senza una corrispondenza definita conserva la base dell'app |

La scelta dell'archetipo sarebbe indipendente dalla modalità chiara, scura o di sistema.
Per **Automatico** si potrebbe provare Fluent su Windows, Cupertino su macOS e iOS, Material
su Android. Restano da valutare Linux e gli ambienti in cui la piattaforma è incerta.

## Un tema pronto da usare e una base per altri temi

Qui *archetipo* indica il ruolo di un tema di partenza nel [modello Tema + Palette](../reference.md#themes).
La prima ipotesi da provare è offrire ciascuna alternativa come un normale `ThemePreset`, usando
`defineTheme` ed `extendTheme` e mantenendo un solo motore di colore e un'unica libreria di componenti.

Per esempio, una variante di Brera potrebbe prendere da Cupertino forme, spaziatura e movimento,
conservando la tavolozza di Brera. Un altro tema potrebbe ereditare anche l'accento di partenza.
In entrambi i casi la persona potrebbe scegliere un proprio accento o quello del sistema, quando
disponibile. Il motore ricaverebbe i colori leggibili per entrambi gli schemi.

L'ordine proposto per i valori personalizzabili è **base → tema dell'app → preferenze della persona**.
Le preferenze esplicite per contrasto, movimento ridotto, suoni e feedback tattile vanno rispettate
anche dopo un cambio di tema. Resta aperta la scelta fra varianti curate da chi crea il tema e
combinazioni libere offerte nell'interfaccia. Prima di estendere il catalogo conviene verificare
una variante derivata sulla stessa schermata del tema originale.

## Come valutare la reattività

Un futuro prototipo dovrebbe confrontare la stessa schermata e gli stessi dati con la base Sigrid
e con ciascuna alternativa. La prova principale avverrebbe in una finestra Tauri reale e su un
dispositivo touch, includendo mouse, tastiera e tocco dove disponibili.

- **Premere e interrompere.** Mostrare subito lo stato premuto. Aprire, chiudere e riaprire un menu
  durante la transizione. L'ultimo gesto deve determinare lo stato finale, con focus corretto e
  una sola esecuzione per comando.
- **Interagire sotto carico.** Scorrere un elenco mentre l'app elabora dati. Tenere il lavoro
  pesante fuori dal thread dell'interfaccia. Confrontare il tempo tra input e primo riscontro
  visibile e i fotogrammi persi a 60 Hz e, sui dispositivi compatibili, a 120 Hz.
- **Cambiare aspetto.** Verificare che selezione, testo in modifica e posizione di scorrimento
  sopravvivano al cambio. Ripetere con movimento ridotto, contrasto elevato e trasparenze disattivate.
  Quando un effetto è indisponibile o troppo costoso, mantenere leggibili i diversi piani con
  superfici opache e bordi.

Le soglie di prestazione e le combinazioni da offrire andranno decise dopo queste misure.
