# Korzystanie z Mimi

[Wróć do README](readme/pl.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Linki aktywacji, pola poświadczeń i aktualne modele są w [przewodniku konfiguracji usług (angielski)](provider-setup.md#services).

Czego potrzebujesz:

- [Instalacja i aktualizacja](#start)
- [Wyświetlanie napisów](#subtitles)
- [Dźwięk i zapisane sesje](#saving)
- [Błędy rozpoznawania](#errors)

Starsze wersje nazywają Modele i usługi „Mową i tłumaczeniem”.

<a id="start"></a>

## Instalacja i aktualizacja

**Android 10+** · W sekcji **Usługi** wybierz usługę rozpoznawania mowy i zapisz ustawienia. Następnie w sekcji **Napisy** wybierz wejście audio i języki. [Instrukcja dla Androida (angielski)](../android/README.md#start)

**macOS · Windows · Linux**

1. Pobierz DMG Apple silicon lub Intel dla macOS, EXE, MSI albo przenośny ZIP dla Windows x64, albo .deb / AppImage dla Linux x86_64 z [najnowszego wydania](https://github.com/yuxino/mimi/releases/latest) albo zbuduj ze źródeł.
2. <a id="desktop-service"></a>Otwórz Ustawienia → Modele i usługi, dodaj konfigurację, wpisz poświadczenia wymagane przez usługę i zapisz. Wybierz języki rozpoznawania i tłumaczenia.
3. Odtwórz coś i włącz Napisy na żywo w Napisach. Możesz też zacząć z natywnego menu ikony mimi na pasku menu lub w zasobniku. W macOS 14.2+ przechwytywanie Wszystkich aplikacji albo wybranej aplikacji obsługuje Tylko nagrywanie dźwięku systemowego. Istniejące uprawnienia ekranu są używane ponownie bez osobnej prośby tylko o dźwięk. macOS 13–14.1 wymaga Nagrywania ekranu i dźwięku systemowego.

Ikona zasobnika używa menu systemowego do uruchamiania i zatrzymywania napisów, trybu wyświetlania, Ustawień i Zakończenia; macOS oferuje też Pokaż w Docku. Usługi, języki, blokadę i tryb immersyjny konfigurujesz w Ustawieniach. Obsługiwane Maki mogą używać bezpłatnego lokalnego rozpoznawania mowy Apple bez klucza API; przygotuj zasoby językowe i osobno wybierz tłumaczenie tekstu.

Usługi chmurowe wymagają własnych poświadczeń API; użycie może być płatne. Poświadczenia pulpitu są w prywatnym pliku tekstowym chronionym uprawnieniami pliku lokalnego.

W macOS, w kopiach z instalatorem Windows i w AppImage dla Linuksa otwórz Ustawienia → Ogólne → Aktualizacja oprogramowania. Mimi pobiera aktualizację z postępem, a potem pozwala ją zainstalować. Windows ponownie otwiera Mimi po zakończeniu; macOS i AppImage dla Linuksa oferują osobną czynność ponownego uruchomienia i dokończenia aktualizacji. Wersje starsze niż v1.3.8 wymagają jednej ręcznej instalacji, aby włączyć aktualizacje w aplikacji.

Zobacz [konfigurację usługi mowy i parametry języka (angielski)](speech-language-setup.md#english), aby poznać przykłady własnego WebSocket, wykrywanie automatyczne wobec podpowiedzi oraz aktualny zakres języków każdej integracji.

### Platformy

- macOS 13+ (Apple silicon i Intel): wybierz `_aarch64.dmg` dla Apple silicon albo `_x64.dmg` dla Intel. Pakiety Intel są dostępne od v1.4.4; kontrole budowy i podpisu przeszły, ale zachowanie przechwytywania i uprawnień na sprzęcie Intel pozostaje niezweryfikowane. Instalatory DMG nie są poświadczone przez Apple. Jeśli pierwsze uruchomienie jest zablokowane, wybierz Otwórz mimo to w Ustawieniach systemowych → Prywatność i ochrona. Przy aktualizacji ze starszej kompilacji przeczytaj poniższe uwagi o uprawnieniach.
- Windows x64: dostępne są niepodpisane instalatory podglądu EXE / MSI oraz, od v1.4.3, przenośny ZIP; SmartScreen może ostrzegać. Rozpakuj `mimi_<version>_x64-portable.zip` i uruchom `mimi.exe` bez instalacji. WebView2 musi być już zainstalowany (zwykle jest w Windows 11). ZIP nie przenosi ustawień, poświadczeń ani wyeksportowanych plików do swojego folderu; ustawienia i prywatne poświadczenia zostają w katalogu użytkownika aplikacji, a eksporty tam, gdzie je zapisałeś. Zaktualizuj tę kopię, zamykając Mimi i zastępując ją nowym ZIP-em z Releases. Kompilacja przenośna nie uruchamia aktualizatora instalatora w aplikacji.

- Podgląd Linux x86_64 (baza Ubuntu 22.04+): użyj pakietu `.deb` albo AppImage. Wymaga PulseAudio albo PipeWire z `pipewire-pulse`, działającego domyślnego urządzenia wyjściowego i dostępu do prywatnego pliku poświadczeń. Domyślnie dźwięk systemowy używa monitora bieżącego wyjścia; możesz też wybrać jeden strumień odtwarzania. Uruchom sesję ponownie po zmianie domyślnego urządzenia wyjściowego. Zalecany jest X11; kompozytory Wayland mogą ograniczać pozycję, zawsze na wierzchu i przenikanie kliknięć. Dla skrótów Wayland użyj poleceń pokazanych w Ustawieniach, aby utworzyć skróty systemowe. Użyj Ustawień, jeśli pulpit nie pokazuje ikony zasobnika. Zminimalizuj, aby napisy działały dalej; zamknięcie kończy Mimi w Linuksie. Pakietów Linux ARM64 nie ma. Zobacz [konfigurację i weryfikację Linuksa (angielski)](development/linux.md).

### Uprawnienia dźwięku systemowego w macOS

Dla Wszystkich aplikacji i wybranej aplikacji w macOS 14.2+ nowe instalacje proszą o Tylko nagrywanie dźwięku systemowego. Aby przełączyć istniejącą instalację, zakończ Mimi, usuń lub wyłącz jej wpis Nagrywania ekranu i dźwięku systemowego w Ustawieniach systemowych → Prywatność i ochrona, otwórz Mimi ponownie i uruchom napisy. Zezwól na Tylko nagrywanie dźwięku systemowego, gdy zostanie o to poproszone, albo włącz Mimi w tej sekcji. Uruchom Mimi ponownie, jeśli macOS o to poprosi. Przełączenie jest opcjonalne; istniejące upoważnienie ekranu nadal działa. Jeśli brakuje uprawnienia dźwięku, otwórz stronę prywatności systemu z komunikatu błędu, zezwól Mimi, wykonaj instrukcje ponownego uruchomienia systemu i spróbuj ponownie.

### Uprawnienia macOS po aktualizacji

Potok wydania wymaga jednego stałego certyfikatu z podpisem własnym we wszystkich kompilacjach macOS. Wydania do v1.4.1 używały podpisów ad hoc zmieniających się z każdą kompilacją; instalacja pierwszego wydania ze stałą tożsamością może wymagać jednego nowego upoważnienia do nagrywania. Ta zmiana źródła nie zmienia już zainstalowanej aplikacji. Stały podpis zapobiega zmianom tożsamości zależnym od kompilacji; nie obiecuje, że macOS nigdy więcej nie poprosi o zgodę. Usunięcie lokalnego certyfikatu podpisu nie zmienia tożsamości zainstalowanej aplikacji ani tego nie naprawia. Trzymaj aplikację wydania w `/Applications/mimi.app`; do rozwoju używaj `/Applications/mimi-dev.app`. Każda aplikacja zachowuje własny pin podpisu i własne upoważnienie do nagrywania; kompilacja rozwojowa nie może odziedziczyć zmienionej tożsamości aplikacji wydania.

Nagrywanie jest włączone, ale Mimi nadal zgłasza odmowę uprawnienia: najpierw zakończ i otwórz Mimi ponownie oraz wykonaj zwykłe pytanie o uprawnienie. Jeśli przechwytywanie nadal jest odmawiane:

1. Zakończ dotkniętą aplikację. W Ustawieniach systemowych → Prywatność i ochrona → Nagrywanie ekranu i dźwięku systemowego (etykieta zależy od wersji macOS) wybierz i usuń tylko jej stary wpis: **mimi** dla aplikacji wydania albo **mimi-dev** dla rozwoju.
2. Użyj +, aby dodać pasujące `/Applications/mimi.app` albo `/Applications/mimi-dev.app`, włącz uprawnienie i sam dokończ uwierzytelnienie systemowe. Zostaw drugą aplikację Mimi i niepowiązane wpisy.
3. Otwórz ponownie tę samą aplikację, uruchom napisy skrótem albo kontrolką Start i odtwórz dźwięk z mową, aby sprawdzić, że napisy naprawdę się pojawiają. Sam włączony przełącznik nie potwierdza odzyskania.

To usuwa stare upoważnienie do nagrywania, a nie certyfikat ani klucz API. Jeśli jedna próba nie pomoże, przestań powtarzać reset i [zgłoś błąd](https://github.com/yuxino/mimi/issues), podając wersje macOS i Mimi oraz źródło instalacji. Nie dołączaj kluczy API ani treści napisów.

Poświadczenia pulpitu są w prywatnym pliku tekstowym chronionym uprawnieniami pliku. Istniejące poświadczenia systemu są importowane raz i usuwane po zweryfikowaniu zapisanej kopii. Ten import może wymagać upoważnienia starego magazynu; potem przełączanie, zapisywanie i aktualizowanie używają tylko pliku. Brakujące lub uszkodzone lokalne poświadczenia nie wracają do Pęku kluczy. Prośba `codesign` o prywatny klucz podpisu to osobny monit czasu budowy.

## Konfiguracje usług

Każda konfiguracja usługi pulpitu może zapamiętać parę języków rozpoznawania i tłumaczenia. Aktywuj konfigurację i wybierz języki, potem otwórz jej szczegóły w Ustawienia → Modele i usługi i użyj **Zapamiętaj bieżące języki**. Aby zmienić lub usunąć zapisaną parę, użyj jawnie **Zastąp bieżącymi językami** albo **Usuń zapisaną parę**.

Przełączenie na konfigurację albo ponowne jej zastosowanie przywraca zapisaną parę. Tymczasowe zmiany języka jej nie nadpisują. Pływające kontrolki pokazują zapisaną parę pod nazwą konfiguracji. Kliknij informacje o usłudze w nagłówku napisów, aby otworzyć szczegóły bieżącej konfiguracji.

<a id="saving"></a>

## Dźwięk i zapisane sesje

Pulpit domyślnie używa dźwięku systemowego. W Ustawieniach albo w pływających kontrolkach wybierz dźwięk systemowy, mikrofon albo oba. Mikrofon używa domyślnego mikrofonu systemu i prosi o uprawnienie przy starcie przechwytywania, jeśli jest potrzebne. Przy obu każde wejście ma własne połączenie rozpoznawania, napisy i użycie usługi. Zmiana wejść wyłącza nagrywanie dźwięku; włącz je ponownie w Zapis i eksport, jeśli jest potrzebne.

<a id="desktop-audio"></a>W macOS i Windows build 20348+ użyj wyboru aplikacji, aby tłumaczyć dźwięk wybranej aplikacji. W Linuksie ten sam wybór wskazuje jeden strumień odtwarzania, pokazany jako nazwa aplikacji · nazwa strumienia. Zacznij odtwarzanie i odśwież, jeśli go brakuje; strumienie tej samej aplikacji to osobne wybory.

W Ustawienia → Zapis i eksport wybierz, czy zapisywać napisy albo nagrywać wybrane wejścia dźwięku. Oba przełączniki są domyślnie wyłączone. Po włączeniu treść jest zapisywana przyrostowo do prywatnych lokalnych plików sesji; dźwięk systemowy i mikrofon pozostają osobno. Wyłączenie opcji czyści treść bieżącej sesji; zapisane sesje wymagają jawnego usunięcia.

Znajdź zapisane sesje po nazwie albo filtruj te z tekstem lub dźwiękiem. Wybierz sesję, aby otworzyć widok czytania; Wstecz przywraca pozycję listy. Szukaj tekstu oryginalnego i tłumaczenia, czytaj jeden język albo oba i kopiuj pojedyncze fragmenty. Widok czytania ma Eksportuj i Więcej; Więcej zawiera Zmień nazwę i Usuń dla zapisanych sesji.

Użyj Eksportuj, aby wybrać TXT, Markdown albo WAV spośród dostępnych formatów. Eksport tekstu obejmuje całą wybraną sesję, niezależnie od wyszukiwania: wybierz tekst oryginalny, tłumaczenie albo oba, z opcjonalnymi czasami potwierdzenia. Dla WAV wybierz źródło dźwięku, gdy nagrano oba. Zapisane sesje można eksportować przy działających napisach na żywo; zatrzymaj napisy na żywo przed eksportem bieżącej sesji.

Zatrzymaj napisy na żywo przed odtworzeniem nagrania. Naciśnij Odtwórz w widoku czytania, aby wczytać i odtworzyć dźwięk, potem wstrzymaj, sprawdź czas, który upłynął, i całkowity albo przeciągnij suwak postępu, aby przewinąć. Spróbuj ponownie, jeśli wczytywanie albo odtwarzanie się nie uda. Zatrzymana bieżąca sesja może też odtworzyć dźwięk, który nadal jest dostępny; zwykłe Zatrzymaj zwykle przenosi ją na listę zapisanych sesji.

Rozpoczęcie kolejnej sesji pulpitu zostawia na ekranie już ograniczone potwierdzone napisy. Wyczyść je usuwa. To nie włącza zapisu transkrypcji, nie kopiuje starych wierszy do zapisanej transkrypcji nowej sesji i nie przywraca niezapisanych napisów po wyjściu z aplikacji.

W jednej sesji można zapisać do 10 000 zatwierdzonych par napisów lub 2 MiB tekstu, zależnie od tego, który limit zostanie osiągnięty wcześniej. Dźwięk systemowy i mikrofon nagrywane są osobno i mają wspólny limit 1 GiB. Zatrzymuje się tylko zapis treści objętej limitem. Napisy na żywo nadal się wyświetlają.

Przy ciągłym nagrywaniu obu źródeł jednocześnie limit wystarcza na około 3 godziny i 6 minut przy 24 kHz lub 4 godziny i 39 minut przy 16 kHz. Przy jednym źródle nagranie może być około dwa razy dłuższe. Po zakończeniu sesji konwersja do WAV może tymczasowo wymagać tyle wolnego miejsca na dysku, ile zajmuje samo nagranie. Brak miejsca może spowodować wcześniejsze zakończenie nagrywania lub błąd zapisu.

Znaczniki czasu wskazują moment zatwierdzenia napisów. Plik WAV pomija pauzy i przerwy podczas ponownego łączenia, więc czas odtwarzania nie odpowiada bezpośrednio tym znacznikom.

<a id="subtitles"></a>

## Wyświetlanie napisów

Wybierz język interfejsu pulpitu w Ustawienia → Ogólne: chiński uproszczony, chiński tradycyjny, angielski, japoński, niemiecki, koreański, francuski, tajski, rosyjski, hiszpański, portugalski brazylijski, włoski, wietnamski, indonezyjski, turecki, polski, niderlandzki, ukraiński, arabski albo malajski. Opcja systemowa podąża za językiem systemu; zmiana języka interfejsu zachowuje bieżące edycje i stan napisów. Języki rozpoznawania i tłumaczenia wybiera się osobno.

W Ustawieniach wybierz jedną z pięciu próbek koloru napisów (domyślnie białą) albo użyj następującej próbki własnej, aby otworzyć systemowy wybór koloru. Dźwięk systemowy i mikrofon mają osobne ustawienia koloru. Podgląd i pływające napisy aktualizują się od razu, także w trybie immersyjnym. W trybie dwujęzycznym oryginał jest wizualnie łagodniejszy niż tłumaczenie.

Pokazuj czas jest w ustawieniach napisów i w pływających kontrolkach i jest domyślnie wyłączone. Po włączeniu pokazuje lokalny czas potwierdzenia (HH:mm:ss) obok potwierdzonych napisów z dźwięku systemowego i mikrofonu, także w trybie immersyjnym. Oznacza moment potwierdzenia napisu, a nie początek mowy. Zachowane wiersze mikrofonu trzymają małą ikonę źródła po powrocie do dźwięku systemowego. Pływające kontrolki dają też wstrzymanie i wznowienie.

Wybierz Tylko tłumaczenie, Oryginał + tłumaczenie albo Tylko oryginał w Ustawieniach, na pływającym panelu sterowania albo w zasobniku. Przełączaj natychmiast przez ⌘⇧B w macOS albo Ctrl+Shift+B w Windows/Linux X11. W Wayland przypisz `mimi --cycle-subtitle-display` w ustawieniach pulpitu. To zmienia to, co widzisz, bez ponownego uruchamiania tłumaczenia. Tryb dwujęzyczny łączy potwierdzone zdania w pary i pokazuje wcześniej rozpoznany oryginał, gdy tłumaczenie jest w toku.

Zablokuj albo odblokuj pozycję pływającego okna napisów przez ⌘⇧L w macOS albo Ctrl+Shift+L w Windows/Linux X11. W Wayland przypisz `mimi --toggle-lock` w ustawieniach pulpitu.

Gdy Pokazuj napisy wcześniej jest włączone, okno pokazuje szkice, które nadal mogą się zmienić. Wyłącz, aby czekać na potwierdzone wyniki; nieprzerwana mowa może pojawiać się dłużej. Ten wybór wyświetlania nie zamienia szkicu w zapisaną historię.

<a id="errors"></a>

## Błędy rozpoznawania

Błędy rozpoznawania pozostają widoczne w oknie napisów obok istniejących napisów. Otwórz pływający panel sterowania, aby zobaczyć pełne wyjaśnienie i działania odzyskiwania. Rozpoznany błąd konfiguracji oferuje ustawienia Modeli i usług; tymczasowe błędy połączenia albo usługi oferują Ponów. Poprawienie albo zmiana dotkniętej konfiguracji przywraca nieudaną sesję do bezczynności bez uruchamiania dźwięku. Włącz ponownie Napisy na żywo, gdy będziesz gotów.

Ustawienia → Diagnostyka pokazuje migawkę wejścia dźwięku, stanu tłumaczenia, ostatnich pomiarów i zdarzeń, ze skrótami do powiązanych ustawień. Odśwież ją albo skopiuj raport do opinii na GitHubie; przejrzyj przed wysłaniem. Raporty wykluczają poświadczenia i tekst napisów. Te obserwacje nie ustalają przyczyny: liczniki zdarzeń nie są licznikami zdań, a pomiary nie są całkowitym opóźnieniem napisów.

## Więcej dokumentacji

[Współtworzenie](../.github/CONTRIBUTING.md) · [Bezpieczeństwo i prywatność](../.github/SECURITY.md)
