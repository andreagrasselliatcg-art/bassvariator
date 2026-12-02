# Bass Variator 1.0

Crea giri di basso alternativi a partire dal tuo MIDI. Tutte le note restano nella tonalità e nella scala del progetto.

| Cartella | Per chi | Come lavora |
|---|---|---|
| [`dist/Logic/`](dist/Logic) | Logic Pro X 10.0 o successivo, Logic Pro 11, MainStage 3 | MIDI FX in tempo reale (Scripter) |
| [`dist/Ableton/`](dist/Ableton) | Live 9, 10, 11, 12 con Max for Live (Suite, o Standard + Max for Live) | Device che riscrive la clip o ne crea una nuova |
| [`dist/Web/`](dist/Web) | Qualsiasi DAW e versione (anche Live Lite/Intro/Standard senza M4L, Logic 9, GarageBand) | Apri il file `.mid`, ascolti l'anteprima e scarichi la variazione |

Lo stesso **numero di variazione** produce lo stesso giro nel device Ableton e nello strumento web. In Logic la variazione viene calcolata in tempo reale, quindi il risultato è simile ma non identico.


![Strumento web](docs/web_tool.png)

| Ableton (Max for Live) | Logic (Scripter) |
|---|---|
| ![Device Ableton](docs/ableton_device.png) | ![Pannello Logic](docs/logic_scripter.png) |

*Le immagini di Ableton e Logic sono ricostruzioni indicative: colori e caratteri seguono il tema della DAW.*

**Installer per Mac:** scarica [`BassVariator-1.0.pkg`](https://github.com/andreagrasselliatcg-art/bassvariator/releases/tag/v1.0) dalla Release v1.0 e fai doppio clic. Installa il device nella User Library di Ableton e mette lo script per Logic, lo strumento web e la guida in *Musica > Bass Variator*. L'installer non è firmato con un certificato Apple: se macOS lo blocca, vai in *Impostazioni di Sistema > Privacy e sicurezza* e premi **Apri comunque**.

**Download:** scarica il pacchetto completo [`BassVariator_v1.zip`](https://github.com/andreagrasselliatcg-art/bassvariator/raw/main/release/BassVariator_v1.zip). In alternativa trovi i file pronti, sciolti, nella cartella `dist/`.

## Stili

- **Misto**: ogni battuta prende uno stile diverso, e alla fine della frase c'è un fill.
- **Note alternative**: sostituisce alcune note con terza, quinta, ottava o grado vicino. Sul primo tempo resta di solito la fondamentale.
- **Ottave**: pompa root e ottava in 1/8 o 1/16.
- **Arpeggio**: arpeggia l'accordo diatonico costruito su ogni nota.
- **Walking**: cammina per gradi verso la nota successiva, con nota di avvicinamento (solo Ableton/Web).
- **Sincopato + ghost**: anticipi di 1/16, ghost note e colpi d'ottava.
- **Fill a fine frase**: scala in 1/16 nell'ultimo tempo di ogni 4 battute (solo Ableton/Web).
- **Semplifica**: tiene solo le note sui tempi forti, in legato.
- **Solo in scala**: corregge soltanto le note fuori tonalità.

**Quantità** decide quanto il giro si allontana dall'originale. **Variazione** è il "seed": ogni numero dà un giro diverso, e lo stesso numero ridà sempre lo stesso giro.

---

## Logic Pro

1. Sulla traccia del basso apri lo slot **MIDI FX** e scegli **Scripter**.
2. Clicca **Open Script in Editor**, cancella il testo che c'è e incolla tutto `BassVariator_Logic.js`.
3. Premi **Run Script**, chiudi l'editor e salva il preset con **Save As…** (per esempio "Bass Variator"). Da quel momento lo trovi tra i preset di Scripter in tutti i progetti.
4. Imposta **Tonica** e **Scala** come il tuo progetto. Se preferisci, scegli *Rileva tonalita → Auto*: il plugin la impara dalle prime 8 note.
5. Avvia la riproduzione e regola **Stile**, **Quantita** e **Variazione**.

Parametri utili:
- **Ripeti giro ogni**: ripete la stessa variazione ogni 1, 2, 4 o 8 battute, così il groove resta coerente. Con *Mai* cambia sempre.
- **Proteggi primo tempo**: lascia la fondamentale sul battere.

Gli stili ritmici (Ottave, Arpeggio, Sincopato) funzionano con il trasporto in play. Se suoni dalla tastiera a trasporto fermo, il plugin usa le note alternative.

Per rendere il giro definitivo hai due strade:
- registra l'uscita del plugin su un'altra traccia MIDI;
- esporta la region con *File > Esporta > Selezione come file MIDI*, aprila nello strumento Web (che ha anche Walking e Fill) e trascina in Logic il `.mid` scaricato.

## Ableton Live (Max for Live)

1. Copia **insieme, nella stessa cartella** `BassVariator.amxd` e `BassVariator_Ableton.js`. Va bene per esempio *User Library > Presets > MIDI Effects > Max MIDI Effect*.
2. Trascina `BassVariator.amxd` sulla traccia del basso, prima dello strumento. Il MIDI passa invariato, quindi il device non altera il suono.
3. Fai doppio clic su una clip MIDI del basso, in Session o in Arrangement, così che sia aperta nella Clip View.
4. Imposta la tonalità. Hai tre opzioni:
   - *Manuale*;
   - *Auto (dalla clip)*;
   - *Scala del Set (L12)*, che usa la scala impostata nel Set di Live 12.
5. Scegli tra due pulsanti:
   - **Nuova clip** mette la variazione nel primo slot libero della traccia, in Session, e la chiama "Bass Var N". Ogni pressione crea un giro diverso: premilo 4 volte e hai 4 alternative da lanciare e confrontare.
   - **Sostituisci** riscrive la clip aperta. Puoi tornare indietro con **Ripristina** o con Cmd/Ctrl+Z.
6. **Rileva** mostra la tonalità stimata della clip.

Se Max scrive "js: can't find file BassVariator_Ableton.js":
1. Clicca l'icona **Edit** del device per aprirlo in Max.
2. Premi l'icona **Freeze Device** (il fiocco di neve) e salva. Il file .js viene incorporato nel device e da quel momento basta il solo `.amxd`.

In alternativa aggiungi la cartella in Max, da *Options > File Preferences*.

Se il device non si apre affatto:
1. Trascina sulla traccia un **Max MIDI Effect** vuoto e clicca **Edit**.
2. In Max apri `BassVariator.maxpat`, seleziona tutto (Cmd/Ctrl+A), copia e incolla nel device vuoto.
3. Salva il device.

## Strumento Web (qualsiasi versione)

Apri `BassVariator_Web.html` con Chrome, Safari o Firefox. Non serve installare nulla.

1. Trascina il `.mid` del basso nella pagina. Da Ableton puoi trascinare la clip sul Desktop; da Logic usa *Esporta > Selezione come file MIDI*.
2. La tonalità viene rilevata da sola: controllala, perché il rilevamento può confondere una scala con la sua relativa.
3. Scegli lo stile, ascolta l'originale e la variazione, poi premi **Nuova variazione** finché il giro ti piace.
4. Premi **Scarica MIDI** e trascina il file nella DAW. Tempo e tempo in chiave vengono mantenuti.

## Note

- Il registro resta vicino a quello del basso originale: le ottave vengono "ripiegate" e restano sempre in tonalità.
- La linea di basso è trattata come monofonica: le note sovrapposte vengono accorciate.
- Per rigenerare `dist/` dai sorgenti in `src/`: `sh build.sh` (servono Python 3 e una shell).
