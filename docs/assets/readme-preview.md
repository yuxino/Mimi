# Localized README images

Each desktop or landscape preview in the public README uses a matching image for each language: UI labels and translated subtitles follow the reader’s language. English shows Japanese speech translated into English; other locales show English speech translated into that locale. Do not reuse the Chinese image in English posts.

## GitHub delivery

Edit the English [README](../../README.md) at the repository root. Run `cp README.md README_EN.md` from the root to keep existing website links and bookmarks up to date. The image check also verifies that these files match. The [Simplified Chinese README](../readme/zh-CN.md) has its own screenshots.

Inline images use the public repository’s `main` files via jsDelivr. GitHub proxies those URLs through Camo. This avoids a burst of redirects to `raw.githubusercontent.com`, where intermittent 503 responses broke individual previews and badges. Keep the original files here. Each screenshot links to its branch-relative source so readers can still open it if the proxy fails or shows a cached version. Provider and platform badges keep their setup and download links.

When replacing artwork, check the repository file in the PR. The inline copy follows `main` after merge and cache refresh. Check the rendered README on GitHub again after publishing.

## Regenerate

```sh
npm run readme:images
npm run readme:images -- --locale en
npm run readme:images -- --check
```

Requires the repository’s supported Node version, installed npm dependencies, and Chrome or Chromium. Set `MIMI_DOCS_BROWSER` to the executable if it is not in a standard location. Generation bundles only the documentation fixture, uses an isolated headless browser over a pipe, and removes its temporary files and browser profile on exit. It starts no server, reads no `.env`, and downloads no browser or dependencies. Font rendering depends on the host; macOS has the fonts used for the committed images. On Linux, install fonts covering CJK, Thai and Cyrillic before rendering.

The command writes `readme-preview-<locale>.webp`, updates only the marked image blocks in the registered READMEs, and records image hashes, UI source revision and whether the UI had local changes in `readme-images.json`. `--check` checks locale coverage, desktop hashes, inline image paths and screenshot links; it does not prove images still match later UI edits. Rerender after changing the overlay.

## Add a language

1. Ensure Mimi’s UI already supports the language in `src/lib/i18n.ts`.
2. Add an entry to [locales.json](../../scripts/frontend/readme-images/locales.json): UI/source/target language codes, three original fictional lines and their translations, localized alt text, and the README paths. Use a different source language from the translation language.
3. Add the localized README with one `<!-- mimi-preview:start -->` / `<!-- mimi-preview:end -->` block where its image belongs. Update the README language navigation as appropriate.
4. Run `npm run readme:images`, inspect the output for glyphs, wrapping and readable subtitles, then run `npm run readme:images -- --check` and `git diff --check`.

The check rejects missing artwork configurations for new UI languages or new localized READMEs. Generation verifies the actual UI language codes, all three subtitle pairs and vertical clipping before saving an image. Long translations may require adjusting the shared fixture dimensions or font size; do not alter product components to fit promotional material.

## Sources and boundaries

- `readme-background.png` is a 1672 × 941 summer train illustration made with the built-in imagegen tool on 2026-12-26.
- [stage.html](../../scripts/frontend/readme-images/stage.html) composes that background with a 760 × 300 logical-pixel overlay at 1.23 scale, centered horizontally 3.5% above the bottom of a 1920 × 1080 frame. The first 19 images were captured in Ego Lite from the isolated Vite fixture built against Mimi 1.8.10 (`d3f056b94`).
- [overlay.html](../../scripts/frontend/readme-images/overlay.html) imports Mimi’s actual `OverlayWindow`, embedded controls, styles and localization. Native calls are stubbed and allowlisted; external requests are blocked. No product component or internal style is modified.
- Captions are fictional dialogue, not a live recognition run. The image does not measure native capture, provider connectivity or latency. No personal audio, transcripts, API credentials or recording session is used. History and audio saving remain off; latency is unavailable rather than invented.
- The retired video, poster and obsolete tour documentation have been removed. Do not re-add the old demo links or their explanatory paragraph to READMEs. A future video should be recorded anew from the current app, with matching UI/caption language and documented recording boundaries.

## Android screenshots

The Android images are separate from the desktop generator. The Malay desktop and Android images use the Mimi 1.8.14 development build, with the desktop fixture captured in Ego Lite. For the other languages, the landscape previews use the native Mimi 1.8.10 preview service at `d3f056b94`. Their portrait settings captures come from `681b55ee3`. Capture the app on an Android 15 emulator at 1× font scale, without audio permission, accounts or network access. Keep the full frame and the real controls.

- For `android/<locale>-overlay.webp`, use landscape (1440 × 810, 360 dpi) and the first pair of fictional lines from the matching [desktop fixture](../../scripts/frontend/readme-images/locales.json). The native preview service displays them over the same train illustration in a test activity. Use immersive captions at 23 sp, centered with horizontal offset 0 and vertical offset 30 dp, and encode the screenshot as WebP at quality 81.
- For `android/<locale>-style.webp`, use portrait (720 × 1600, 320 dpi). Open **Caption style** in the selected interface language, keeping the app’s own sample, 16 sp type and 92% width. Use lossless WebP. Tap either image in the README for the full resolution.
- Check both title directions and the fit of both lines in each language. Update the two relative paths and localized alternative text together. The website’s [Android home screen](https://mimi.yuxino.cn/en/?lang=en#android-setup) shows a separate screenshot for each of the 20 interface languages, taken on an Android 15 emulator using built-in sample captions. These previews demonstrate layout and controls only. No speech service was involved.

## Illustration prompts

Initial composition, using the Hachime scene as a proportion reference and the Mimi icon for her hair and accessories.

> Redesign our Mimi application's cover art DIRECTLY FROM THE FIRST REFERENCE. Treat the girl in its top panel as the character model sheet. I absolutely love this exact face, the innocent wide-eyed slightly absent-minded expression of wonder, lifted chin, tiny open mouth, little round cheeks, wide-set eyes with big irises, shape of the head, short windswept hair, proportions and the exact SIZE of the character inside the frame. Keep them! The new illustration should look like it is another scene painted by the same animation artist.
> Make ONE single full-bleed 16:9 landscape film frame, NOT stacked panels or a split screen. Change her hair from violet to strawberry milk pink, short loose fluffy little low twin bunches with lilac bows. Change the paper plane clips to a pink M heart hairpin from the second reference. Give her slim cream-and-lilac over-ear headphones. Three quarter profile facing up-left with THAT SAME dreamy dazed look of quiet surprise. Place her on the right third, chest up, tiny hand near her shoulder, long cream blouse sleeve and violet ribbon. Her entire head INCLUDING curl occupies about 54 percent of the frame HEIGHT, not a giant closeup. Top of head at 4 percent down and chin at 57 percent; eyes positioned at 76 percent across frame and 39 percent down. Leave room under her for real app subtitles. Dark fabric shadows along the bottom center. Single subject.
> A completely different, tasteful location for this girl: the quiet inside of a train at the end of a summer day. Beyond the train window, blurred bands of green rice fields and a soft distant rounded ridge, a tiny tilting telephone pole, and a single enormous peach cloud lit by the sun in a serene, expansive turquoise sky. Pale warm light coming from the left brushes her hair. An inviting sense of watching the world go by. Restrained painterly atmosphere, harmonious cool teal, warm amber and pink, exquisite rim light. Keep the LEFT half airy and the background simple and slightly blurred. Dark teal window ledge below the horizon. NO cherry blossoms, no stars, no sparkles, no floating objects, no busy scenery, no mountain peak, no text or labels, no borders or inset pics, no signage, no typography except the tiny M hair clip. One frame only.

Final edit of that train illustration.

> Edit this original Mimi cover illustration. Keep the exquisite image quality, the exact same sweet rounded character design, same age, same soft cheek line, small nose and face proportions, same pretty pink low twin short ponytails, M-heart hairpin, lavender headphones. Keep her on the RIGHT third at this scale, head fully in frame and chin above 59 percent. Preserve the moving summer landscape out the window with turquoise sky, golden clouds and warm sunlight.
The ONE major change is the emotional beat. She is no longer looking up at the sky or at the viewer. She has tilted her forehead slightly DOWN and closed both eyes to listen, entranced by a lovely voice through her headphones. A small gentle contented smile on her closed lips; exquisite curved closed eyelashes, relaxed rosy cheeks. Her near hand, coming up ON THE RIGHT SIDE OF THE PICTURE from her cream ruffled sleeve, gently rests over that headphone. Draw an anatomically natural small hand with fingers softly curved against its shell. A tiny, understated three-bar white sound-wave motif on the headphone's round outer plate. The other hand is out of frame. The specific tiny moment of quietly listening on a long ride home is Mimi's signature. Keep delicate finely shaded Japanese digital gouache illustration, crisp at full resolution, sunlit rim of pink hair. Don't darken it, add scenery, text, screen elements or extra details. No new items in sky or lower third. One single 16:9 wide illustration.
