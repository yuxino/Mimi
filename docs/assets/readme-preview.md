# Localized README images

Each desktop or landscape preview in the public README uses a matching image for each language: UI labels and translated subtitles follow the reader’s language. English shows Japanese speech translated into English; other locales show English speech translated into that locale. Do not reuse the Chinese image in English posts.

## GitHub delivery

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

- `readme-background.png` is a 1672 × 941 radio studio illustration made with the built-in imagegen tool on 2026-12-26.
- [stage.html](../../scripts/frontend/readme-images/stage.html) composes that background with a 760 × 300 logical-pixel overlay at 1.4 scale, centered horizontally 5.5% above the bottom of a 1920 × 1080 frame. The current images were captured in Ego Lite from the isolated Vite fixture built against Mimi 1.8.10 (`d3f056b94`).
- [overlay.html](../../scripts/frontend/readme-images/overlay.html) imports Mimi’s actual `OverlayWindow`, embedded controls, styles and localization. Native calls are stubbed and allowlisted; external requests are blocked. No product component or internal style is modified.
- Captions are fictional dialogue, not a live recognition run. The image does not measure native capture, provider connectivity or latency. No personal audio, transcripts, API credentials or recording session is used. History and audio saving remain off; latency is unavailable rather than invented.
- The retired video, poster and obsolete tour documentation have been removed. Do not re-add the old demo links or their explanatory paragraph to READMEs. A future video should be recorded anew from the current app, with matching UI/caption language and documented recording boundaries.

## Android screenshots

The Android images are separate from the desktop generator. The landscape previews use the native Mimi 1.8.10 preview service at `d3f056b94`. The portrait settings captures come from `681b55ee3`. Capture the app on an Android 15 emulator at 1× font scale, without audio permission, accounts or network access. Keep the full frame and the real controls.

- For `android/<locale>-overlay.webp`, use landscape (1440 × 810, 360 dpi) and the first pair of fictional lines from the matching [desktop fixture](../../scripts/frontend/readme-images/locales.json). The native preview service displays them over the same radio-studio illustration in a test activity. Use immersive captions at 23 sp, centered with horizontal offset 0 and vertical offset 30 dp, and encode the screenshot as WebP at quality 81.
- For `android/<locale>-style.webp`, use portrait (720 × 1600, 320 dpi). Open **Caption style** in the selected interface language, keeping the app’s own sample, 16 sp type and 92% width. Use lossless WebP. Tap either image in the README for the full resolution.
- Check both title directions and the fit of both lines in each language. Update the two relative paths and localized alternative text together. The website’s [Android home screen](https://mimi.yuxino.cn/en/?lang=en#android-setup) shows a separate screenshot for each of the 19 interface languages, taken on an Android 15 emulator using the Mimi 1.8.8 release and its built-in sample captions. These previews demonstrate layout and controls only. No speech service was involved.

## Illustration prompt

One striking original premium widescreen Japanese anime movie illustration for the hero of a live subtitle translation app. Use reference ONLY to identify Mimi, pale pink silky hair with a single curled strand, lavender M-shaped small hairpin, pink heart clip, lilac ribbon and very luminous violet eyes; same warm expression. Reimagine her as a young adult female radio host wearing large pearl-white over-ear headphones with violet trim and a thick ivory knit sweater. An intimate movie still in a midnight rooftop radio studio high over a glowing city at blue hour. Composition strictly 16:9 cinematic, fill edge to edge. A single character from chest up, large face placed at x=72%, y=43%, in three-quarter view looking left toward the viewer with a delighted open-mouth smile in the middle of a conversation, one hand holding one headphone. Breathtaking delicate fine linework and rich painterly shading, individual hair strands rimlit pink-peach, reflections in eyes. Right edge small vintage broadcast microphone, glowing red light no text. Background through a wide window to her left: layered teal blue rooftops, dazzling apricot street lights, mauve dusk clouds, faint comet, a few reflected luminous dust flecks. The LEFT 52 percent is quiet expansive midnight blue and muted indigo midtones without any foreground objects or bright detail, a clean field for a caption overlay added later. Asymmetrical, harmonious dark indigo, luminous pink, coral, lilac and icy mint color choreography, strong contrast. No subtitles, NO letters or words anywhere, no logos or watermarks, borders, black bars or panels. One polished image, not multiple views, subject is the radio host, no other people.
