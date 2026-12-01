# Readable bilingual switch and settings wording

Switching the overlay to original + translation while following live captions
must not leave only the tail of the current original at the top of the window.
Compact lanes stay bottom-aligned during streaming so the newest words remain
visible. That clip is wrong for a sentence that is already complete when the
display mode changes: the first line of the current sentence opens in full,
the timeline stays anchored at that sentence’s start, and the next caption
returns to ordinary tail following. Readers who have already scrolled up keep
their existing anchor. An explicit return to the live tail in the same render
still wins.

On Linux, the non-immersive timeline keeps the existing 6px scrollbar and uses
a higher-contrast thumb and track. Immersive mode still hides it. macOS and
Windows keep the existing thumb.

The subtitle-position lock stays the same command (`Ctrl+Shift+L` /
`mimi --toggle-lock`). Its switch sits with the other window controls at the
top of the default subtitles page, above the appearance preview.

Settings and the overlay both name the background control as opacity and show
the stored percent (default 80). The painted alpha does not change.
