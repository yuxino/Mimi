# Mimi gebruiken

[Terug naar de README](readme/nl.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Activeringslinks, credentialvelden en de huidige modellen staan in de [handleiding voor dienstconfiguratie (Engels)](provider-setup.md#services).

Wat je nodig hebt:

- [Installeren en bijwerken](#start)
- [Ondertitelweergave](#subtitles)
- [Audio en opgeslagen sessies](#saving)
- [Herkenningsfouten](#errors)

Oudere versies noemen Modellen en diensten «Spraak en vertaling».

<a id="start"></a>

## Installeren en bijwerken

**Android 10+** · Kies onder **Services** een spraakdienst en sla de instellingen op. Kies daarna onder **Ondertiteling** de audio-invoer en de talen. [Android-handleiding (Engels)](../android/README.md#start)

**macOS · Windows · Linux**

1. Download de Apple silicon- of Intel-DMG voor macOS, een EXE, MSI of draagbare ZIP voor Windows x64, of een .deb / AppImage voor Linux x86_64 van de [nieuwste release](https://github.com/yuxino/mimi/releases/latest), of bouw vanuit de bron.
2. <a id="desktop-service"></a>Open Instellingen → Modellen en diensten, voeg een configuratie toe, vul de gevraagde dienstcredentials in en sla op. Kies de herkennings- en vertaaltaal.
3. Speel iets af en zet Live ondertitels aan onder Ondertitels. Je kunt ook starten vanuit het systeemeigen menu van het mimi-pictogram in de menubalk of het systeemvak. Op macOS 14.2+ ondersteunt het vastleggen van Alle apps of een gekozen app Alleen systeemgeluidsopname. Bestaande schermrechten worden hergebruikt zonder een aparte alleen-audioaanvraag. macOS 13–14.1 vereist Scherm- en systeemgeluidsopname.

Het systeemvakpictogram gebruikt het systeemmenu voor starten en stoppen van ondertitels, de weergavemodus, Instellingen en Stoppen; macOS biedt ook Toon in Dock. Stel diensten, talen, vergrendeling en de immersieve modus in via Instellingen. Ondersteunde Macs kunnen gratis lokale Apple-spraakherkenning gebruiken zonder API-sleutel; bereid de taalbronnen voor en kies tekstvertaling apart.

Clouddiensten hebben je eigen API-credentials nodig; gebruik kan kosten. Desktopcredentials staan in een privé tekstbestand dat door lokale bestandsrechten wordt beschermd.

Open op macOS, bij Windows-installatiekopieën en bij de Linux-AppImage Instellingen → Algemeen → Software-update. Mimi downloadt de update met voortgang en laat je die daarna installeren. Windows opent Mimi opnieuw na de installatie; macOS en de Linux-AppImage bieden een aparte actie om opnieuw te starten en de update af te ronden. Versies ouder dan v1.3.8 hebben één handmatige installatie nodig om updates in de app aan te zetten.

Zie [spraakdienst en taalparameters (Engels)](speech-language-setup.md#english) voor aangepaste WebSocket-voorbeelden, automatische detectie tegenover hints, en het huidige taalbereik van elke integratie.

### Platformen

- macOS 13+ (Apple silicon en Intel): kies `_aarch64.dmg` voor Apple silicon of `_x64.dmg` voor Intel. Intel-pakketten bestaan sinds v1.4.4; bouw- en ondertekeningscontroles zijn geslaagd, maar vastleggen en rechten op Intel-hardware blijven ongeverifieerd. DMG-installatieprogramma’s zijn niet door Apple genotariseerd. Als de eerste start wordt geblokkeerd, kies Toch openen in Systeeminstellingen → Privacy en beveiliging. Lees bij een upgrade vanaf een oudere build de rechtennotities hieronder.
- Windows x64: er zijn niet-ondertekende preview-installatieprogramma’s EXE / MSI en, sinds v1.4.3, een draagbare ZIP; SmartScreen kan waarschuwen. Pak `mimi_<version>_x64-portable.zip` uit en start `mimi.exe` zonder te installeren. WebView2 moet al geïnstalleerd zijn (dat is normaal zo op Windows 11). De ZIP verplaatst instellingen, credentials of geëxporteerde bestanden niet naar zijn map; instellingen en privécredentials blijven in de gebruikersmap van de app, en exports waar je ze hebt opgeslagen. Werk deze kopie bij door Mimi te sluiten en te vervangen door een nieuwe ZIP van Releases. De draagbare build voert de installatie-updater in de app niet uit.

- Linux x86_64-preview (basis Ubuntu 22.04+): gebruik het `.deb`-pakket of de AppImage. Vereist PulseAudio of PipeWire met `pipewire-pulse`, een werkend standaarduitvoerapparaat en toegang tot het privé credentialbestand. Systeemaudio gebruikt standaard de monitor van de huidige uitvoer; je kunt ook één afspeelstroom kiezen. Start de sessie opnieuw nadat je het standaarduitvoerapparaat wijzigt. X11 wordt aanbevolen; Wayland-compositors kunnen positie, altijd bovenaan en doorklikken beperken. Gebruik voor Wayland-sneltoetsen de opdrachten in Instellingen om systeemsneltoetsen te maken. Gebruik Instellingen als je bureaublad geen systeemvakpictogram toont. Minimaliseer het venster om ondertitels te laten doorlopen; sluiten stopt Mimi op Linux. Er zijn geen Linux ARM64-pakketten. Zie [Linux-installatie en verificatie (Engels)](development/linux.md).

### Rechten voor systeemaudio op macOS

Voor Alle apps en een gekozen app vragen nieuwe installaties op macOS 14.2+ Alleen systeemgeluidsopname. Om een bestaande installatie om te zetten: sluit Mimi, verwijder of schakel de vermelding Scherm- en systeemgeluidsopname uit in Systeeminstellingen → Privacy en beveiliging, open Mimi opnieuw en start ondertitels. Sta Alleen systeemgeluidsopname toe wanneer daarom wordt gevraagd, of schakel Mimi in die sectie in. Start Mimi opnieuw als macOS dat vraagt. Omschakelen is optioneel; een bestaande schermmachtiging blijft werken. Ontbreekt het audiorecht, open dan de privacypagina van het systeem vanuit de foutmelding, sta Mimi toe, volg eventuele herstartinstructies van het systeem en probeer opnieuw.

### macOS-rechten na een update

De releasepijplijn vereist één vast zelfondertekend certificaat voor alle macOS-builds. Releases tot en met v1.4.1 gebruikten ad-hocondertekening die per build veranderde; de eerste release met de vaste identiteit installeren kan één nieuwe opnamemachtiging vragen. Deze bronwijziging verandert een al geïnstalleerde app niet. Vaste ondertekening voorkomt identiteitswijzigingen per build; het belooft niet dat macOS nooit meer om toestemming vraagt. Een lokaal ondertekeningscertificaat verwijderen verandert de identiteit van de geïnstalleerde app niet en lost dit niet op. Houd de release-app op `/Applications/mimi.app`; gebruik `/Applications/mimi-dev.app` voor ontwikkeling. Elke app houdt zijn eigen ondertekeningspin en opnamemachtiging; een ontwikkelbuild mag de gewijzigde identiteit van de release-app niet overnemen.

Opname staat aan, maar Mimi meldt nog steeds dat toestemming is geweigerd: sluit Mimi eerst en open het opnieuw, en volg de gewone toestemmingsvraag. Als vastleggen nog wordt geweigerd:

1. Sluit de betreffende app. Kies in Systeeminstellingen → Privacy en beveiliging → Scherm- en systeemgeluidsopname (het label verschilt per macOS-versie) alleen de oude vermelding en verwijder die: **mimi** voor de release-app of **mimi-dev** voor ontwikkeling.
2. Gebruik + om de bijpassende `/Applications/mimi.app` of `/Applications/mimi-dev.app` toe te voegen, schakel het recht in en voltooi zelf de systeemauthenticatie. Laat de andere Mimi-app en niet-gerelateerde vermeldingen met rust.
3. Open diezelfde app opnieuw, start ondertitels met de sneltoets of de Start-knop, en speel audio met spraak af om te controleren dat ondertitels echt verschijnen. Een ingeschakelde schakelaar alleen bevestigt het herstel niet.

Dit verwijdert een oude opnamemachtiging, geen certificaat of API-sleutel. Helpt één poging niet, herhaal de reset dan niet en [meld de fout](https://github.com/yuxino/mimi/issues), met je macOS- en Mimi-versies en de installatiebron. Voeg geen API-sleutels of ondertiteltekst toe.

Desktopcredentials staan in een privé tekstbestand dat door bestandsrechten wordt beschermd. Bestaande OS-credentials worden één keer geïmporteerd en verwijderd nadat de opgeslagen kopie is gecontroleerd. Die import kan een machtiging van de oude opslag vragen; daarna gebruiken wisselen, opslaan en bijwerken alleen het bestand. Ontbrekende of beschadigde lokale credentials vallen niet terug op de Sleutelhanger. Een `codesign`-verzoek om een privésleutel voor ondertekening is een aparte prompt tijdens het bouwen.

## Dienstconfiguraties

Elke desktopdienstconfiguratie kan een paar herkennings- en vertaaltalen onthouden. Activeer de configuratie en kies de talen, open daarna de details in Instellingen → Modellen en diensten en gebruik **Huidige talen onthouden**. Gebruik expliciet **Bijwerken naar huidige talen** of **Opgeslagen paar verwijderen** om het opgeslagen paar te wijzigen of te verwijderen.

Overschakelen naar of opnieuw toepassen van een configuratie herstelt het opgeslagen paar. Tijdelijke taalwijzigingen overschrijven het niet. De zwevende bediening toont het opgeslagen paar onder de configuratienaam. Klik op de dienstinformatie in de ondertitelkop om de details van de huidige configuratie te openen.

<a id="saving"></a>

## Audio en opgeslagen sessies

De desktop gebruikt standaard systeemaudio. Kies in Instellingen of in de zwevende bediening systeemaudio, microfoon of beide. De microfoon gebruikt de standaardmicrofoon van het systeem en vraagt toestemming wanneer het vastleggen start, als dat nodig is. Bij beide heeft elke invoer een eigen herkenningsverbinding, eigen ondertitels en eigen dienstgebruik. Invoer wijzigen zet audio-opname uit; zet die zo nodig weer aan in Opslaan en exporteren.

<a id="desktop-audio"></a>Gebruik op macOS en Windows build 20348+ de appkiezer om de audio van een gekozen app te vertalen. Op Linux kiest dezelfde kiezer één afspeelstroom, getoond als applicatienaam · stroomnaam. Start het afspelen en vernieuw als de stroom ontbreekt; stromen van dezelfde app zijn aparte keuzes.

Kies onder Instellingen → Opslaan en exporteren of je ondertitels opslaat of de gekozen audio-invoer opneemt. Beide schakelaars staan standaard uit. Als ze aan staan, wordt inhoud stapsgewijs naar privé lokale sessiebestanden geschreven; systeem- en microfoonaudio blijven gescheiden. Een optie uitzetten wist de inhoud van de huidige sessie; opgeslagen sessies moeten expliciet worden verwijderd.

Zoek opgeslagen sessies op naam of filter op sessies met tekst of audio. Selecteer een sessie om de leesweergave te openen; Terug herstelt de lijstpositie. Zoek in de originele tekst en de vertaling, lees één taal of beide, en kopieer losse passages. De leesweergave heeft Exporteren en Meer; Meer bevat Hernoemen en Verwijderen voor opgeslagen sessies.

Gebruik Exporteren om TXT, Markdown of WAV te kiezen uit de beschikbare formaten. Tekstexports bevatten de hele gekozen sessie, ongeacht zoekresultaten: kies originele tekst, vertaling of beide, met optionele bevestigingstijden. Kies voor WAV de audiobron wanneer beide zijn opgenomen. Opgeslagen sessies kunnen worden geëxporteerd terwijl live ondertitels lopen; stop live ondertitels voordat je de huidige sessie exporteert.

Stop live ondertitels voordat je een opname afspeelt. Druk op Afspelen in de leesweergave om de audio te laden en af te spelen, pauzeer daarna, controleer verstreken en totale tijd, of sleep de voortgangsschuif om te zoeken. Probeer opnieuw als laden of afspelen mislukt. Een gestopte huidige sessie kan ook audio afspelen die nog beschikbaar is; gewoon Stoppen verplaatst die meestal naar de lijst met opgeslagen sessies.

Een andere desktopsessie starten houdt de al begrensde bevestigde ondertitels op het scherm. Wissen verwijdert ze. Dit zet het opslaan van transcripten niet aan, kopieert oude regels niet naar het opgeslagen transcript van de nieuwe sessie en herstelt niet-opgeslagen ondertitels niet nadat je de app afsluit.

Per sessie worden maximaal 10.000 bevestigde ondertitelparen of 2 MiB tekst opgeslagen, afhankelijk van welke grens het eerst wordt bereikt. Systeemgeluid en microfoon worden apart opgenomen en delen een limiet van 1 GiB. Alleen het opslaan van de betreffende inhoud stopt. De live ondertiteling gaat door.

Als je beide bronnen tegelijk en zonder onderbreking opneemt, kun je ongeveer 3 uur en 6 minuten opnemen bij 24 kHz of 4 uur en 39 minuten bij 16 kHz. Met één bron is dat ongeveer twee keer zo lang. Aan het einde van de sessie kan de omzetting naar WAV tijdelijk evenveel vrije schijfruimte vragen als de opname zelf inneemt. Bij ruimtegebrek kan de opname voortijdig stoppen of het opslaan mislukken.

De tijdstempels geven aan wanneer de ondertitels zijn bevestigd. Pauzes en onderbrekingen bij het opnieuw verbinden ontbreken in het WAV-bestand. De afspeeltijd komt daardoor niet rechtstreeks overeen met de tijdstempels.

<a id="subtitles"></a>

## Ondertitelweergave

Kies de interfacetaal van de desktop in Instellingen → Algemeen: vereenvoudigd Chinees, traditioneel Chinees, Engels, Japans, Duits, Koreaans, Frans, Thai, Russisch, Spaans, Braziliaans Portugees, Italiaans, Vietnamees, Indonesisch, Turks, Pools, Nederlands, Oekraïens, Arabisch of Maleis. De systeemoptie volgt de systeemtaal; de interfacetaal wijzigen behoudt de huidige bewerkingen en de ondertitelstatus. Herkennings- en vertaaltalen worden apart gekozen.

Kies in Instellingen een van de vijf kleurvlakken voor ondertitels (standaard wit), of gebruik het eigen kleurvlak erna om de kleurkiezer van de desktop te openen. Systeemaudio en microfoon hebben aparte kleurinstellingen. Het voorbeeld en de zwevende ondertitels worden meteen bijgewerkt, ook in de immersieve modus. In de tweetalige modus blijft het origineel visueel zachter dan de vertaling.

Tijd tonen staat in de ondertitelinstellingen en de zwevende bediening, en staat standaard uit. Ingeschakeld toont het de lokale bevestigingstijd (HH:mm:ss) naast bevestigde ondertitels van systeemaudio en microfoon, ook in de immersieve modus. Dit markeert wanneer de ondertitel is bevestigd, niet wanneer de spraak begon. Bewaarde microfoonregels houden een klein bronpictogram wanneer je terugschakelt naar systeemaudio. De zwevende bediening biedt ook pauzeren en hervatten.

Kies Alleen vertaling, Origineel + vertaling of Alleen origineel in Instellingen, het zwevende bedieningspaneel of het systeemvak. Wissel direct met ⌘⇧B op macOS of Ctrl+Shift+B op Windows/Linux X11. Koppel op Wayland `mimi --cycle-subtitle-display` in de bureaubladinstellingen. Dit verandert wat je ziet zonder de vertaling opnieuw te starten. De tweetalige modus koppelt bevestigde zinnen en toont het herkende origineel vooraf terwijl een vertaling nog onderweg is.

Vergrendel of ontgrendel de positie van het zwevende ondertitelvenster met ⌘⇧L op macOS of Ctrl+Shift+L op Windows/Linux X11. Koppel op Wayland `mimi --toggle-lock` in de bureaubladinstellingen.

Als Ondertitels eerder tonen aan staat, toont het venster concepten die nog kunnen veranderen. Zet het uit om op bevestigde resultaten te wachten; ononderbroken spraak kan langer duren voordat die verschijnt. Deze weergavekeuze maakt van een concept geen opgeslagen geschiedenis.

<a id="errors"></a>

## Herkenningsfouten

Herkenningsfouten blijven zichtbaar in het ondertitelvenster naast bestaande ondertitels. Open het zwevende bedieningspaneel voor de volledige uitleg en herstelacties. Een herkende configuratiefout biedt de instellingen van Modellen en diensten; tijdelijke verbindings- of dienstfouten bieden Opnieuw. De betreffende configuratie corrigeren of wisselen zet de mislukte sessie terug naar inactief zonder audio te starten. Zet Live ondertitels weer aan wanneer je klaar bent.

Instellingen → Diagnostiek toont een momentopname van geluidsinvoer, vertaalstatus, recente metingen en gebeurtenissen, met snelkoppelingen naar de bijbehorende instellingen. Vernieuw die of kopieer het rapport voor GitHub-feedback; bekijk het voordat je het verstuurt. Rapporten bevatten geen credentials en geen ondertiteltekst. Deze waarnemingen stellen geen oorzaak vast: gebeurtenistellingen zijn geen zintellingen, en metingen zijn niet de totale ondertitelvertraging.

## Meer documentatie

[Bijdragen](../.github/CONTRIBUTING.md) · [Beveiliging en privacy](../.github/SECURITY.md)
