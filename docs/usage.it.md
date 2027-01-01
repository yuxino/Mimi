# Usare Mimi

[Torna al README](readme/it.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

I link di attivazione, i campi delle credenziali e i modelli attuali sono nella [guida alla configurazione dei servizi (inglese)](provider-setup.md#services).

Cosa ti serve:

- [Installare e aggiornare](#start)
- [Visualizzazione dei sottotitoli](#subtitles)
- [Audio e sessioni salvate](#saving)
- [Errori di riconoscimento](#errors)

Le versioni precedenti chiamano Modelli e servizi «Voce e traduzione».

<a id="start"></a>

## Installare e aggiornare

**Android 10+** · In **Servizi**, scegli un servizio vocale e salva la configurazione. In **Sottotitoli**, scegli l’ingresso audio e le lingue. [Guida per Android (inglese)](../android/README.md#start)

**macOS · Windows · Linux**

1. Scarica il DMG Apple silicon o Intel per macOS, un EXE, MSI o ZIP portatile per Windows x64, oppure un .deb / AppImage per Linux x86_64 dall’[ultima versione](https://github.com/yuxino/mimi/releases/latest), oppure compila dal codice.
2. <a id="desktop-service"></a>Apri Impostazioni → Modelli e servizi, aggiungi una configurazione, inserisci le credenziali richieste dal servizio e salva. Scegli le lingue di riconoscimento e di traduzione.
3. Riproduci qualcosa e attiva Sottotitoli in diretta in Sottotitoli. Puoi anche avviare dal menu nativo dell’icona mimi nella barra dei menu o nell’area di notifica. Su macOS 14.2+, catturare Tutte le app o un’app specifica supporta Solo registrazione audio di sistema. Le autorizzazioni schermo già concesse vengono riutilizzate senza una richiesta separata solo audio. macOS 13–14.1 richiede Registrazione schermo e audio di sistema.

L’icona nell’area di notifica usa il menu di sistema per avviare o fermare i sottotitoli, la modalità di visualizzazione, Impostazioni e Esci; su macOS offre anche Mostra nel Dock. Configura servizi, lingue, blocco e modalità immersiva in Impostazioni. I Mac supportati possono usare il riconoscimento vocale locale e gratuito di Apple senza chiave API; prepara le risorse linguistiche e scegli a parte la traduzione del testo.

I servizi cloud richiedono le tue credenziali API; l’uso può essere a pagamento. Le credenziali desktop sono in un file di testo privato protetto dai permessi del file locale.

Su macOS, nelle copie con installer di Windows e nell’AppImage Linux, apri Impostazioni → Generali → Aggiornamento software. Mimi scarica l’aggiornamento con avanzamento e poi ti lascia installarlo. Windows riapre Mimi al termine; macOS e AppImage Linux offrono un’azione separata per riavviare e completare l’aggiornamento. Le versioni precedenti alla v1.3.8 richiedono un’installazione manuale per attivare gli aggiornamenti nell’app.

Vedi [configurazione del servizio vocale e parametri di lingua (inglese)](speech-language-setup.md#english) per esempi WebSocket personalizzati, rilevamento automatico rispetto ai suggerimenti, e l’intervallo di lingue di ogni integrazione.

### Piattaforme

- macOS 13+ (Apple silicon e Intel): scegli `_aarch64.dmg` per Apple silicon o `_x64.dmg` per Intel. I pacchetti Intel esistono dalla v1.4.4; compilazione e firma sono state verificate, ma cattura e permessi su hardware Intel restano non verificati. I DMG non sono notarizzati da Apple. Se il primo avvio è bloccato, scegli Apri comunque in Impostazioni di Sistema → Privacy e sicurezza. Aggiornando da una build precedente, leggi le note sui permessi sotto.
- Windows x64: sono disponibili installer EXE / MSI di anteprima non firmati e, dalla v1.4.3, uno ZIP portatile; SmartScreen può avvisare. Estrai `mimi_<version>_x64-portable.zip` e avvia `mimi.exe` senza installare. WebView2 deve essere già installato (di norma lo è su Windows 11). Lo ZIP non sposta impostazioni, credenziali o file esportati nella sua cartella; impostazioni e credenziali private restano nella directory utente dell’app, e le esportazioni dove le hai salvate. Aggiorna questa copia chiudendo Mimi e sostituendola con un nuovo ZIP da Releases. La build portatile non esegue l’aggiornatore dell’installer nell’app.

- Linux x86_64 in anteprima (base Ubuntu 22.04+): usa il pacchetto `.deb` o AppImage. Richiede PulseAudio o PipeWire con `pipewire-pulse`, un dispositivo di uscita predefinito funzionante e accesso al file privato delle credenziali. Per impostazione predefinita l’audio di sistema usa il monitor dell’uscita corrente; puoi anche selezionare un flusso di riproduzione. Riavvia la sessione dopo aver cambiato il dispositivo di uscita predefinito. Si consiglia X11; i compositor Wayland possono limitare posizione, sempre in primo piano e click-through. Per le scorciatoie Wayland, usa i comandi mostrati in Impostazioni per creare scorciatoie di sistema. Usa Impostazioni se il desktop non mostra un’icona nell’area di notifica. Riducila a icona per tenere i sottotitoli attivi; chiuderla esce da Mimi su Linux. Non ci sono pacchetti Linux ARM64. Vedi [configurazione e verifica Linux (inglese)](development/linux.md).

### Permessi dell’audio di sistema su macOS

Per Tutte le app e per un’app selezionata, su macOS 14.2+ le nuove installazioni chiedono Solo registrazione audio di sistema. Per passare da un’installazione esistente, esci da Mimi, rimuovi o disattiva la voce Registrazione schermo e audio di sistema in Impostazioni di Sistema → Privacy e sicurezza, riapri Mimi e avvia i sottotitoli. Consenti Solo registrazione audio di sistema quando richiesto, oppure attiva Mimi in quella sezione. Riavvia Mimi se macOS lo chiede. Il passaggio è facoltativo; un’autorizzazione schermo esistente continua a funzionare. Se manca il permesso audio, apri la pagina privacy di sistema dal messaggio di errore, consenti Mimi, segui le istruzioni di riavvio del sistema e riprova.

### Permessi macOS dopo un aggiornamento

La pubblicazione richiede un certificato autofirmato fisso per tutte le build macOS. Le versioni fino alla v1.4.1 usavano firme ad hoc che cambiavano a ogni build; installare la prima versione con l’identità fissa può richiedere una nuova autorizzazione di registrazione. Questa modifica del codice non altera un’app già installata. La firma fissa impedisce che l’identità cambi a ogni build; non promette che macOS non chieda di nuovo il consenso. Eliminare un certificato di firma locale non cambia l’identità dell’app installata né risolve il problema. Tieni l’app di rilascio in `/Applications/mimi.app` e usa `/Applications/mimi-dev.app` per lo sviluppo. Ogni app conserva il proprio pin di firma e la propria autorizzazione di registrazione; una build di sviluppo non deve ereditare l’identità modificata dell’app di rilascio.

La registrazione è attiva, ma Mimi segnala ancora permesso negato: prima esci e riapri Mimi e segui la richiesta normale. Se la cattura è ancora negata:

1. Esci dall’app interessata. In Impostazioni di Sistema → Privacy e sicurezza → Registrazione schermo e audio di sistema (l’etichetta varia con la versione di macOS), seleziona e rimuovi solo la vecchia voce: **mimi** per l’app di rilascio o **mimi-dev** per lo sviluppo.
2. Usa + per aggiungere il corrispondente `/Applications/mimi.app` o `/Applications/mimi-dev.app`, attiva il permesso e completa tu l’autenticazione di sistema. Lascia stare l’altra app Mimi e le voci non correlate.
3. Riapri la stessa app, avvia i sottotitoli con la scorciatoia o il controllo Avvia, e riproduci audio con parlato per verificare che i sottotitoli compaiano davvero. Un interruttore attivo da solo non conferma il ripristino.

Questo rimuove una vecchia autorizzazione di registrazione, non un certificato né una chiave API. Se un tentativo non basta, smetti di ripetere il ripristino e [segnala l’errore](https://github.com/yuxino/mimi/issues), con le versioni di macOS e di Mimi e l’origine dell’installazione. Non includere chiavi API né il testo dei sottotitoli.

Le credenziali desktop sono in un file di testo privato protetto dai permessi del file. Le credenziali di sistema esistenti vengono importate una volta e cancellate dopo la verifica della copia salvata. Quell’importazione può richiedere l’autorizzazione del vecchio archivio; dopo, cambiare, salvare e aggiornare usano solo il file. Credenziali locali mancanti o danneggiate non tornano al Portachiavi. Una richiesta `codesign` di una chiave privata di firma è un avviso separato della compilazione.

## Configurazioni di servizio

Ogni configurazione di servizio desktop può ricordare una coppia di lingue di riconoscimento e traduzione. Attiva la configurazione e scegli le lingue, poi apri i dettagli in Impostazioni → Modelli e servizi e usa **Memorizza le lingue attuali**. Per cambiare o rimuovere la coppia salvata, usa in modo esplicito **Aggiorna alle lingue attuali** o **Rimuovi coppia salvata**.

Passare a una configurazione o riapplicarla ripristina la coppia salvata. Le modifiche temporanee di lingua non la sovrascrivono. I controlli fluttuanti mostrano la coppia salvata sotto il nome della configurazione. Fai clic sulle informazioni del servizio nell’intestazione dei sottotitoli per aprire i dettagli della configurazione corrente.

<a id="saving"></a>

## Audio e sessioni salvate

Il desktop usa l’audio di sistema per impostazione predefinita. In Impostazioni o nei controlli fluttuanti, scegli audio di sistema, microfono o entrambi. Il microfono usa il microfono predefinito del sistema e chiede il permesso all’avvio della cattura, se serve. Con entrambi, ogni ingresso ha la propria connessione di riconoscimento, i propri sottotitoli e il proprio uso del servizio. Cambiare gli ingressi disattiva la registrazione audio; riattivala in Salva ed esporta se ti serve.

<a id="desktop-audio"></a>Su macOS e su Windows build 20348+, usa il selettore di app per tradurre l’audio di un’app. Su Linux, lo stesso selettore sceglie un flusso di riproduzione, mostrato come nome applicazione · nome flusso. Avvia la riproduzione e aggiorna se manca; i flussi della stessa app sono scelte distinte.

In Impostazioni → Salva ed esporta, scegli se salvare i sottotitoli o registrare gli ingressi audio selezionati. Entrambi gli interruttori sono spenti per impostazione predefinita. Se attivati, il contenuto viene scritto in modo incrementale in file di sessione locali e privati; audio di sistema e microfono restano separati. Spegnere un’opzione cancella il contenuto della sessione corrente; le sessioni già salvate vanno eliminate in modo esplicito.

Trova le sessioni salvate per nome o filtra quelle con testo o audio. Seleziona una sessione per aprire la lettura; Indietro ripristina la posizione nell’elenco. Cerca il testo originale e la traduzione, leggi una lingua o entrambe, e copia singoli passaggi. La lettura ha Esporta e Altro; Altro contiene Rinomina ed Elimina per le sessioni salvate.

Usa Esporta per scegliere TXT, Markdown o WAV tra i formati disponibili. Le esportazioni di testo includono l’intera sessione selezionata, indipendentemente dalla ricerca: scegli testo originale, traduzione o entrambi, con orari di conferma facoltativi. Per il WAV, scegli la sorgente audio quando sono state registrate entrambe. Le sessioni salvate si possono esportare mentre i sottotitoli in diretta sono in esecuzione; ferma i sottotitoli in diretta prima di esportare la sessione corrente.

Ferma i sottotitoli in diretta prima di riprodurre una registrazione. Premi Riproduci nella lettura per caricare e riprodurre l’audio, poi metti in pausa, controlla il tempo trascorso e il totale, o trascina il cursore di avanzamento per cercare. Riprova se il caricamento o la riproduzione fallisce. Una sessione corrente fermata può anche riprodurre audio ancora disponibile; Ferma di solito la sposta nell’elenco delle sessioni salvate.

Avviare un’altra sessione desktop mantiene sullo schermo i sottotitoli confermati già limitati. Cancella li rimuove. Questo non attiva il salvataggio della trascrizione, non copia le righe vecchie nella trascrizione salvata della nuova sessione e non ripristina sottotitoli non salvati dopo aver chiuso l’app.

Per sessione si salvano fino a 10.000 coppie di sottotitoli confermate o 2 MiB di testo, a seconda di quale limite si raggiunge prima. L’audio di sistema e quello del microfono vengono registrati separatamente e condividono il limite di 1 GiB. Si interrompe solo il salvataggio del contenuto interessato. I sottotitoli in diretta continuano.

Registrando entrambe le sorgenti senza interruzioni, la durata è di circa 3 ore e 6 minuti a 24 kHz o 4 ore e 39 minuti a 16 kHz. Con una sola sorgente la durata è circa doppia. Al termine della sessione, la conversione in WAV può richiedere temporaneamente uno spazio libero su disco pari alle dimensioni della registrazione. Se lo spazio è insufficiente, la registrazione può interrompersi prima del previsto o il salvataggio può fallire.

Gli orari dei sottotitoli indicano il momento della conferma. Il file WAV omette le pause e le interruzioni durante la riconnessione, perciò il tempo di riproduzione non coincide direttamente con questi orari.

<a id="subtitles"></a>

## Visualizzazione dei sottotitoli

Scegli la lingua dell’interfaccia desktop in Impostazioni → Generali: cinese semplificato, cinese tradizionale, inglese, giapponese, tedesco, coreano, francese, thailandese, russo, spagnolo, portoghese brasiliano, italiano, vietnamita, indonesiano, turco, polacco, olandese, ucraino, arabo o malese. L’opzione di sistema segue la lingua del sistema; cambiare la lingua dell’interfaccia conserva le modifiche correnti e lo stato dei sottotitoli. Le lingue di riconoscimento e di traduzione si scelgono separatamente.

In Impostazioni, scegli uno dei cinque campioni di colore dei sottotitoli (bianco per impostazione predefinita), oppure usa il campione personalizzato successivo per aprire il selettore di colore del desktop. Audio di sistema e microfono hanno colori distinti. L’anteprima e i sottotitoli fluttuanti si aggiornano subito, anche in modalità immersiva. In modalità bilingue, l’originale resta visivamente più tenue della traduzione.

Mostra orario è nelle impostazioni dei sottotitoli e nei controlli fluttuanti, ed è spento per impostazione predefinita. Attivo, mostra l’ora locale di conferma (HH:mm:ss) accanto ai sottotitoli confermati dell’audio di sistema e del microfono, anche in modalità immersiva. Segna quando il sottotitolo è stato confermato, non quando è iniziato il parlato. Le righe del microfono conservate tengono una piccola icona di origine quando si torna all’audio di sistema. I controlli fluttuanti permettono anche pausa e ripresa.

Scegli Solo traduzione, Originale + traduzione o Solo originale in Impostazioni, nel pannello di controllo fluttuante o nell’area di notifica. Cambia all’istante con ⌘⇧B su macOS o Ctrl+Shift+B su Windows/Linux X11. Su Wayland, associa `mimi --cycle-subtitle-display` nelle impostazioni del desktop. Questo cambia ciò che vedi senza riavviare la traduzione. La modalità bilingue accoppia le frasi confermate e mostra in anteprima l’originale riconosciuto mentre la traduzione è in attesa.

Blocca o sblocca la posizione della finestra fluttuante dei sottotitoli con ⌘⇧L su macOS o Ctrl+Shift+L su Windows/Linux X11. Su Wayland, associa `mimi --toggle-lock` nelle impostazioni del desktop.

Con Mostra i sottotitoli prima attivo, la finestra mostra bozze che possono ancora cambiare. Disattivalo per attendere i risultati confermati; un parlato continuo può impiegare più tempo a comparire. Questa scelta di visualizzazione non trasforma una bozza in cronologia salvata.

<a id="errors"></a>

## Errori di riconoscimento

Gli errori di riconoscimento restano visibili nella finestra dei sottotitoli accanto ai sottotitoli già presenti. Apri il pannello di controllo fluttuante per la spiegazione completa e le azioni di recupero. Un errore di configurazione riconosciuto offre le impostazioni di Modelli e servizi; gli errori temporanei di connessione o di servizio offrono Riprova. Correggere o cambiare la configurazione interessata riporta la sessione non riuscita a inattiva senza avviare l’audio. Riattiva Sottotitoli in diretta quando sei pronto.

Impostazioni → Diagnostica mostra un’istantanea dell’ingresso audio, dello stato della traduzione, delle misure recenti e degli eventi, con collegamenti alle impostazioni pertinenti. Aggiornala o copia il rapporto per il feedback su GitHub; controllalo prima di inviarlo. I rapporti escludono credenziali e testo dei sottotitoli. Queste osservazioni non stabiliscono una causa: i conteggi degli eventi non sono conteggi di frasi, e le misure non sono il ritardo totale dei sottotitoli.

## Altra documentazione

[Contribuire](../.github/CONTRIBUTING.md) · [Sicurezza e privacy](../.github/SECURITY.md)
