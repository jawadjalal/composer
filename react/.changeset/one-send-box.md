---
"@captain/composer": major
---

Send is one 32px box that never changes size or position, with the field well's corner radius.

- Empty, it is quiet (ink at 8%, the arrow at 40%) and `aria-disabled="true"` instead of `disabled`, so it stays in place and focusable. `getSendProps()` returns `aria-disabled` in place of `disabled`, and its `onClick` does nothing while there is nothing to send.
- With something to send it is the ink block; background and colour change over 150ms.
- While a turn runs it stays the ink block and its arrow crossfades into a 10px stop square (opacity, scale .9 to 1, blur 2px, 150ms, `--captain-ease-out`).
- Hover lightens the ink only on fine pointers; keyboard focus shows the same tint, with no ring. Press scales to .97.
- Enter sends with no animation. On coarse pointers the hit area is 44px; the box stays 32px.
- New tokens: `--captain-ease-out`, `--captain-duration-swap`, `--captain-duration-press`, and on the composer `--captain-send-quiet`, `--captain-send-quiet-ink`, `--captain-primary-hover`.
- The icons are drawn SVG: a 14px arrow with a 1.75px round stroke, and the stop square.
