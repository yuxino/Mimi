<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Субтитри з перекладом наживо для відео, трансляцій та онлайн-занять.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Останній реліз"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Усього завантажень"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Статус CI у main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Ліцензія MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Завантажити Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Вебсайт</a> · <a href="../usage.uk.md">Посібник користувача</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md"><strong>Українська</strong></a>
  </p>
</div>

**Субтитри з перекладом наживо без іще однієї підписки.** Mimi — безкоштовна альтернатива платним застосункам для субтитрів наживо з відкритим вихідним кодом. Підключіть власні служби розпізнавання мовлення та перекладу, щоб додавати субтитри до відео, трансляцій і онлайн-занять.

<!-- mimi-preview:start -->
![Mimi — англійський діалог з українськими субтитрами](../assets/readme-preview-uk.webp)
<!-- mimi-preview:end -->

## Можливості

- **Читайте двома мовами.** Переглядайте відео, трансляції та онлайн-заняття з двомовними субтитрами або відображайте лише переклад чи лише оригінал.
- **Не затуляйте зображення.** Переміщуйте субтитри та налаштовуйте розмір і колір тексту. Режим занурення приховує елементи керування, а пропускання кліків дає змогу взаємодіяти із застосунком під субтитрами.
- **Обирайте, що слухати.** На комп’ютері захоплюйте звук однієї програми в macOS / Windows 11 або окремого потоку відтворення в Linux.
- **Зберігайте на потім.** На комп’ютері увімкніть збереження субтитрів або запис аудіо, щоб експортувати субтитри у TXT / Markdown чи аудіо у WAV. Обидві функції вимкнені за замовчуванням.

## Початок роботи

Для хмарних служб потрібен власний API-ключ, а постачальник може стягувати плату за використання. Захоплене аудіо або розпізнаний текст надсилається до вибраної вами служби.

На підтримуваних комп’ютерах Mac із чипом Apple і macOS 26+ після завантаження потрібних мовних ресурсів також можна використовувати [локальні служби Apple (англійською)](../provider-setup.md#apple-speech) без API-ключів.

**Розпізнавання мовлення OpenRouter:** OpenRouter — окремий варіант постачальника в групі «Хмарні сервіси», зі своєю фірмовою піктограмою поруч з OpenAI, Gemini, xAI, Azure та іншими. Він доступний у цій групі на комп’ютері та в Android. Введіть свій API-ключ OpenRouter; модель за замовчуванням — `openai/whisper-1`. Кінцева точка фіксована: `https://openrouter.ai/api/v1`, а аудіо надсилається як JSON із base64 на `/api/v1/audio/transcriptions`. Розпізнаний текст перекладається окремою службою перекладу тексту (наявний текстовий пресет OpenRouter і далі працює для перекладу).

1. **Завантажте та встановіть.** Виберіть пакет для своєї системи на [сторінці завантаження](https://github.com/yuxino/mimi/releases/latest): DMG для macOS 13+ (Apple Silicon або Intel), EXE для Windows x64 або AppImage / DEB для Linux x86_64. Для Android 10+ дотримуйтесь [посібника зі встановлення (англійською)](../../android/README.md#start).
2. **Налаштуйте службу.** Відкрийте «Налаштування → Моделі та служби», додайте OpenAI, Gemini, xAI або іншу підтримувану службу, введіть облікові дані та збережіть. [Посібник із налаштування (англійською)](../provider-setup.md#choose) пояснює, де їх отримати та що вводити.
3. **Виберіть аудіо й мови.** Відкрийте «Аудіо та мови» й виберіть мову мовлення та мову перекладу. За замовчуванням вибрано звук комп’ютера. Виберіть Мікрофон, щоб перекладати власне мовлення, або ввімкніть обидва джерела.
4. **Запустіть субтитри.** Увімкніть «Субтитри наживо» на сторінці «Субтитри», надайте запитані дозволи та запустіть відтворення відео, трансляції або іншого контенту з мовленням.

## Потрібна допомога?

[Посібник користувача](../usage.uk.md) охоплює встановлення, дозволи, відображення та збереження. Якщо субтитри не з’являються, почніть із розділу [«Помилки розпізнавання»](../usage.uk.md#errors). Ви також можете [повідомити про проблему](https://github.com/yuxino/mimi/issues).

## Участь у розробці

Ми вітаємо pull request’и та внески за допомогою ШІ. Щоб почати, перегляньте [посібник для учасників (англійською та китайською)](../../.github/CONTRIBUTING.md).

<details>
<summary>Учасники та спільнота</summary>

## Учасники

Дякуємо всім, хто пише код, повідомляє про помилки, пробує Mimi або ділиться ним (๑•̀ㅂ•́)و✧

Особлива подяка [@yebuwudong](https://github.com/yebuwudong) за [застосунок для Android](https://github.com/yuxino/mimi/pull/37), а також [@LLLin000](https://github.com/LLLin000) за [анімацію субтитрів](https://github.com/yuxino/mimi/pull/67) та [покращення аудіо у Windows](https://github.com/yuxino/mimi/pull/89).

Також дякуємо [@Chtholly000](https://github.com/Chtholly000) за покращення [безперервних субтитрів Gemini та запланованої ротації з’єднань](https://github.com/yuxino/Mimi/pull/176).

Дякуємо [@EmmetZ](https://github.com/EmmetZ) за виправлення [елементів керування оверлеєм Wayland](https://github.com/yuxino/Mimi/pull/242), а також додавання [захоплення окремих потоків відтворення в Linux](https://github.com/yuxino/Mimi/pull/275) та [піктограм застосунків для потоків відтворення](https://github.com/yuxino/Mimi/pull/304).

Дякуємо [@wangmian0](https://github.com/wangmian0) за [вимкнення режиму міркувань під час перекладу субтитрів наживо в DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Дякуємо [@hubumulity](https://github.com/hubumulity) за [налаштування кількості відображуваних субтитрів](https://github.com/yuxino/Mimi/pull/303).

Дякуємо [@ryannyui](https://github.com/ryannyui) за [виправлення графічної сумісності Linux AppImage та оновлення інструментарію збірки](https://github.com/yuxino/Mimi/pull/312).

Дякуємо [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) за запит на підтримку розпізнавання мовлення OpenRouter та посилання на документацію API.

<p>
  <a href="https://github.com/yuxino"><img src="../assets/contributors/yuxino.svg" width="40" height="40" alt="@yuxino"></a>
  <a href="https://github.com/LLLin000"><img src="../assets/contributors/LLLin000.svg" width="40" height="40" alt="@LLLin000"></a>
  <a href="https://github.com/yebuwudong"><img src="../assets/contributors/yebuwudong.svg" width="40" height="40" alt="@yebuwudong"></a>
  <a href="https://github.com/Chtholly000"><img src="../assets/contributors/Chtholly000.svg" width="40" height="40" alt="@Chtholly000"></a>
  <a href="https://github.com/inhome"><img src="../assets/contributors/inhome.svg" width="40" height="40" alt="@inhome"></a>
  <a href="https://github.com/EmmetZ"><img src="../assets/contributors/EmmetZ.svg" width="40" height="40" alt="@EmmetZ"></a>
  <a href="https://github.com/wangmian0"><img src="../assets/contributors/wangmian0.svg" width="40" height="40" alt="@wangmian0"></a>
  <a href="https://github.com/hubumulity"><img src="../assets/contributors/hubumulity.svg" width="40" height="40" alt="@hubumulity"></a>
  <a href="https://github.com/ryannyui"><img src="../assets/contributors/ryannyui.svg" width="40" height="40" alt="@ryannyui"></a>
  <a href="https://github.com/djdjfjfkeocj"><img src="../assets/contributors/djdjfjfkeocj.svg" width="40" height="40" alt="@djdjfjfkeocj"></a>
</p>

[Усі учасники](https://github.com/yuxino/mimi/graphs/contributors)

## Спільнота

Дякуємо учасникам [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) та [Eleduck](https://eleduck.com/) за те, що пробують Mimi, діляться відгуками та розповідають про нього.

</details>

[MIT](../../LICENSE) © 2026 yuxino
