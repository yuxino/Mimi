# Android third-party notices

The Rust shared subtitle core and JNI adapter use `jni` 0.21.1 and
`serde`/`serde_json`, with their transitive dependencies. The locked version
inventory and complete upstream license texts are in
[native-licenses/shared-core.txt](native-licenses/shared-core.txt). This file
is also packaged in every Android APK as `assets/shared-core.txt`.

## QR image import

The offline preset reader uses [quirc](https://github.com/dlbeer/quirc/tree/92ebeb5430247769c13c7836e6855fd75b75c850)
under the [ISC license](native-licenses/quirc.txt), packaged as `assets/quirc.txt`.
[REVISION](app/src/main/jni/quirc/REVISION) and [BLOBS](app/src/main/jni/quirc/BLOBS)
identify the original upstream sources. Mimi restricts `decode_payload` in
`lib/decode.c` to one byte segment with a valid terminator and padding.

## Icon attribution

The service cloud, language, caption and wave icons are adapted from Lucide 1.31.0 into Android vector drawables.

Provider brand marks reuse the existing desktop assets documented in
[provider-brand-assets.md](../docs/development/provider-brand-assets.md). SVG exports preserve the original artwork and colors; transparent padding is normalized for consistent Android display sizes.

The compatible text presets reuse the official vendor artwork documented in
[the provider source notice](../src/assets/providers/NOTICE.md). Native vectors
preserve path geometry, colors and proportions, including the supplied Kimi,
SiliconFlow, OpenRouter and LM Studio theme variants and LM Studio's original
gradient. SiliconFlow shares the source SVG's visible-artwork viewBox without
changing its paths. Qwen, Baidu AI Cloud and bilibili PNGs are copied unchanged;
no upscaled source files are generated. AI/ML API reuses its official white mark
in night mode and the same path filled black in day mode. Qianfan uses its cloud provider's mark,
and Index-Translate uses the official bilibili parent-brand avatar, rather than
inventing product-specific logos. Qwen and Ollama keep their original artwork on
a neutral white backing in dark mode; their colors are not inverted. All service
names and marks remain the property of their respective owners and imply no
endorsement.

The official Ollama SVG is distributed under the repository's MIT license
(Copyright (c) Ollama), from commit
`d44c2581904a98430e348d89cc2af1529b1808a0`. The complete notice is retained in
[native-licenses/ollama.txt](native-licenses/ollama.txt) and packaged through the
existing license-assets source directory as `assets/ollama.txt` in every APK.

ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
