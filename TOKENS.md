# Captain tokens

One set of CSS variables for the three Captain components: the composer, the Captain sidebar and the transcript. When they share these names, an app themes all three at once, and they look like one family.

The source of truth is [`tokens/captain-tokens.css`](tokens/captain-tokens.css). This file is the spec for it. Version 1.0.1.

## Rules

1. **Names.** Every shared token starts with `--captain-`. A value that only one component uses gets its own prefix, such as `--captain-composer-width` or `--captain-sidebar-width`. Components never define their own copy of a shared value.
2. **Read tokens, not literals.** A component's CSS reads colour, type, space, radius, material and motion only through these variables. The only literals allowed are 0, 1px hairlines, and `currentColor`.
3. **Zero specificity.** `captain-tokens.css` wraps every selector in `:where()`. Any rule an app writes overrides a token, and no `!important` is ever needed.
4. **Themes.**
   - Light is the default.
   - Dark applies under `.dark` or `[data-theme="dark"]` on any ancestor. This is the same `.dark` class that shadcn and next-themes toggle.
   - `[data-theme="system"]` follows `prefers-color-scheme`.
   - The theme is chosen by a class, not a media query, so the server and the first client render match. That makes it safe for SSR.
5. **Dials.**
   - `--captain-glass` and `--captain-depth` are numbers from 0 to 1. `--captain-radius` is a length.
   - Other tokens derive from these three: the sink, the blur and the inner radii.
   - **Re-declare the derived tokens on the component root.** Every component does this, so a dial set on one instance reshapes that instance. A derived value is resolved where it is declared, so it would not change if it were only declared on `:root`.
6. **Contrast.** Every ink token passes WCAG AA (4.5:1) for 12px text on `surface`, `band` and `ground`, and on the `hover` tint over `surface` (a highlighted menu row), in both themes. Check any change with the numbers below.
7. **Motion.**
   - Durations and easings are tokens. Under `prefers-reduced-motion: reduce`, the durations become 0 and the springs become linear.
   - A component reads `var(--captain-duration)` rather than adding its own media query.
   - Motion that carries meaning must have a non-motion equivalent, such as text or state. A streaming caret is one example.
8. **No focus rings.** House rule: keyboard focus shows as the `hover` tint, or as a `rim-strong` rim on fields. It is never an outline or a box-shadow ring. Focus must still always be visible.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--captain-ground` | `#F6F7F9` | `#0E0F11` | page or app background behind the components |
| `--captain-surface` | `#FFFFFF` | `#24252B` | the composer shell, menus, popovers, cards |
| `--captain-band` | `#F3F4F6` | `#1B1C20` | secondary bands: composer footer, sidebar panel |
| `--captain-ink` | `#111214` | `#ECEDEF` | primary text and icons |
| `--captain-ink-2` | `#4F535B` | `#B0B4BC` | secondary text |
| `--captain-ink-3` | `#696E77` | `#989CA5` | tertiary text, placeholders, meta (AA on all grounds and on the hover tint) |
| `--captain-rim` | ink at 10% | white at 13% | hairline borders |
| `--captain-rim-strong` | ink at 18% | white at 20% | the rim of a focused field |
| `--captain-rim-soft` | ink at 6% | white at 5.5% | dividers inside a surface |
| `--captain-hover` | ink at 5% | white at 6% | hover and keyboard focus tint |
| `--captain-press` | ink at 8.5% | white at 10% | pressed state |
| `--captain-scrim` | ink at 32% | black at 55% | behind sheets and dialogs |
| `--captain-accent` | `#2E5BFF` | same | selection, links, the accent dial; set by the app |
| `--captain-accent-ink` | accent mixed toward black | accent mixed toward white | accent-coloured text, AA on surface |
| `--captain-accent-tint` | accent at 12% | accent at 24% | selected rows, tokens in the field |
| `--captain-primary` | `#111214` | `#ECEDEF` | the one filled button (send, ink block) |
| `--captain-primary-hover` | primary 86% over surface | same | send under a fine pointer or keyboard focus (set on the composer) |
| `--captain-send-quiet`, `--captain-send-quiet-ink` | ink 8%, ink 40% | same | send with nothing to send (set on the composer) |
| `--captain-primary-ink` | `#FFFFFF` | `#111214` | text and icons on `primary` |
| `--captain-danger` | `#C4321F` | `#FF8A75` | errors, failed agents, destructive actions |
| `--captain-success` | `#1A7A43` | `#3DBB6E` | done, passing |
| `--captain-warning` | `#985800` | `#E0A040` | budget near its limit, retrying |

### Agent types

Marks, lanes and swarm cells take their colour from the agent's type. An app can add its own type as `--captain-type-<name>`. These are fills for marks and cells, which need 3:1 against the ground (WCAG 1.4.11). They are not text colours: text in a type colour uses `ink` or `accent-ink`.

| Token | Value |
|---|---|
| `--captain-type-captain` | `#111214` (dark: `#ECEDEF`) |
| `--captain-type-build` | `#0E7C86` |
| `--captain-type-design` | `#C2410C` |
| `--captain-type-tests` | `#1E8A4C` |
| `--captain-type-review` | `#2E5BFF` |
| `--captain-type-research` | `#6B4BD6` |
| `--captain-type-security` | `#A63A9C` |
| `--captain-type-docs` | `#8A6A12` |
| `--captain-type-ship` | `#C98A0B` |

## Type

| Token | Value | Use |
|---|---|---|
| `--captain-font` | Instrument Sans, then the system sans | everything |
| `--captain-font-mono` | ui-monospace, SF Mono, Menlo, Consolas | code, diffs, paths, ids |
| `--captain-text-xs` | 12px | meta, counts, captions |
| `--captain-text-sm` | 13px | controls, menu rows |
| `--captain-text-md` | 14px | body, thread text |
| `--captain-text-lg` | 15px | the composer field |
| `--captain-text-xl` | 17px | headings inside components |
| `--captain-leading` | 1.45 | body |
| `--captain-leading-tight` | 1.25 | controls, one-line rows |
| `--captain-weight` | 400 | body |
| `--captain-weight-strong` | 500 | names, active items, buttons (no 600 or 700) |
| `--captain-tracking` | .003em | controls |

Components load no font. The app loads Instrument Sans (or sets `--captain-font` to its own).

## Space

A 4px scale. Components use these steps and nothing between them.

| Token | Value |
|---|---|
| `--captain-space-1` | 4px |
| `--captain-space-2` | 8px |
| `--captain-space-3` | 12px |
| `--captain-space-4` | 16px |
| `--captain-space-5` | 24px |
| `--captain-space-6` | 32px |

| Token | Value | Use |
|---|---|---|
| `--captain-control` | 30px | the height of a control on a pointer device |
| `--captain-control-touch` | 44px | the height of a control under `(pointer: coarse)` |

## Radius

`--captain-radius` is the dial; it sets the outer shell. The inner radii step down from it, so nested corners stay concentric.

| Token | Value | Use |
|---|---|---|
| `--captain-radius` | 12px | the outer shell: composer, sidebar panel |
| `--captain-radius-inner` | radius − 4px, at least 3px | the field well, inner cards |
| `--captain-radius-chip` | radius − 7px, at least 2px | controls, chips, rows |
| `--captain-radius-menu` | radius − 1px, at least 4px | menus and popovers |

## Material: glass and depth

| Token | Value | Use |
|---|---|---|
| `--captain-glass` | 0..1, default .6 | how much surfaces frost what is behind them |
| `--captain-blur` | glass × 24px | `backdrop-filter: blur(var(--captain-blur))` |
| `--captain-depth` | 0..1, default .6 | how deep wells and pickers sit in the surface |
| `--captain-sink` | derived from depth | fill of an inset well |
| `--captain-sink-shadow` | derived from depth | inner shadow and lower highlight of a well |
| `--captain-raise` | fixed per theme | a raised control (thumb, selected segment) |
| `--captain-highlight` | fixed per theme | the top edge light of a raised surface |
| `--captain-shadow` | fixed per theme | a floating surface (the composer shell, the sidebar) |
| `--captain-shadow-menu` | fixed per theme | menus, popovers, sheets |

Glass is optional. At `--captain-glass: 0`, surfaces are solid, with no blur cost. Use 0 when rendering without a GPU.

## Motion

| Token | Value | Use |
|---|---|---|
| `--captain-duration-fast` | 120ms | hover, press, colour |
| `--captain-duration` | 200ms | menus opening, rows entering |
| `--captain-duration-slow` | 320ms | sheets, layout changes |
| `--captain-duration-swap` | 150ms | send: colour and the arrow to stop crossfade |
| `--captain-duration-press` | 160ms | send: press scale |
| `--captain-ease` | `cubic-bezier(.2,.7,.2,1)` | everything that eases out |
| `--captain-ease-spring` | `cubic-bezier(.3,1.4,.5,1)` | small overshoot: press release, thumbs |
| `--captain-ease-out` | `cubic-bezier(.23,1,.32,1)` | send: icon crossfade and press |
| `--captain-spring` | a `linear()` spring | larger settles: panels, list moves |

All durations are 0 under reduced motion.

## Layers

| Token | Value |
|---|---|
| `--captain-z-menu` | 1000 |
| `--captain-z-sheet` | 1100 |

## Using the tokens

Plain CSS:

```css
@import "./captain-tokens.css";

:root { --captain-accent: #C98A0B; --captain-radius: 6px; }
```

Tailwind v4, so utilities such as `bg-captain-surface` and `text-captain-ink-2` read the same variables:

```css
@import "tailwindcss";
@import "./captain-tokens.css";

@theme inline {
  --color-captain-ground: var(--captain-ground);
  --color-captain-surface: var(--captain-surface);
  --color-captain-band: var(--captain-band);
  --color-captain-ink: var(--captain-ink);
  --color-captain-ink-2: var(--captain-ink-2);
  --color-captain-ink-3: var(--captain-ink-3);
  --color-captain-rim: var(--captain-rim);
  --color-captain-accent: var(--captain-accent);
  --color-captain-primary: var(--captain-primary);
  --color-captain-danger: var(--captain-danger);
  --font-captain: var(--captain-font);
  --radius-captain: var(--captain-radius);
}
```

shadcn: to follow an existing shadcn theme, point the tokens at its variables:

```css
:root {
  --captain-surface: var(--background);
  --captain-ink: var(--foreground);
  --captain-ink-3: var(--muted-foreground);
  --captain-rim: var(--border);
  --captain-accent: var(--primary);
  --captain-radius: var(--radius);
}
```

## Moving to the tokens

| Composer 0.5 (`--ck-*`) | Sidebar 0.1 (`--cs-*` and others) | Captain token |
|---|---|---|
| `--ck-ground` | `--cs-bg` | `--captain-ground` |
| `--ck-surface` | `--cs-pop` | `--captain-surface` |
| `--ck-band` | `--cs-bg` (panel) | `--captain-band` |
| `--ck-ink` | `--cs-ink` | `--captain-ink` |
| `--ck-ink-2` | `--cs-i3` | `--captain-ink-2` |
| `--ck-ink-3` | `--cs-i2` | `--captain-ink-3` |
| `--ck-rim` | `--cs-ln`, `--cs-tk` | `--captain-rim` |
| `--ck-rim-focus` | | `--captain-rim-strong` |
| `--ck-rim-soft` | `--cs-w2` | `--captain-rim-soft` |
| `--ck-hover` | `--cs-hv` | `--captain-hover` |
| `--ck-press` | | `--captain-press` |
| `--ck-accent` | `--a`, `--at` | `--captain-accent` |
| `--ck-accent-tint` | | `--captain-accent-tint` |
| `--ck-accent-ink` | | `--captain-accent-ink` |
| `--ck-send`, `--ck-send-ink` | `--inv` | `--captain-primary`, `--captain-primary-ink` |
| `--ck-danger` | `--red` | `--captain-danger` |
| | `--grn` | `--captain-success` |
| | `--amb` | `--captain-warning` |
| `--ck-sink`, `--ck-sink-r` | `--cs-wl` | `--captain-sink` |
| `--ck-sink-shadow`, `--ck-sink-shadow-r` | `--cs-w1` | `--captain-sink-shadow` |
| `--ck-raise` | | `--captain-raise` |
| `--ck-hl` | `--cs-s1` | `--captain-highlight` |
| `--ck-shadow` | `--cs-s2`, `--cs-s3` | `--captain-shadow` |
| `--ck-menu-shadow` | | `--captain-shadow-menu` |
| `--ck-r` | | `--captain-radius` |
| `--ck-r-in`, `--ck-r-chip`, `--ck-r-menu` | | `--captain-radius-inner`, `-chip`, `-menu` |
| `--ck-glass`, `--ck-depth` | | `--captain-glass`, `--captain-depth` |
| `--ck-font`, `--ck-mono` | `--cs-font` | `--captain-font`, `--captain-font-mono` |
| `--ck-size` | | `--captain-text-lg` |
| `--ck-pad` | | `--captain-space-2` |
| | `--spr` | `--captain-spring` |
| | `--bnc` | `--captain-ease-spring` |

During the move, a component may keep its old names as aliases, for example `--ck-ink: var(--captain-ink)`. Drop the aliases in its next major version.

## Contrast, measured

The WCAG contrast ratio of each ink on each ground. Every ratio must be 4.5 or more.

| Ink | on surface | on band | on ground | on hover |
|---|---|---|---|---|
| light `ink-2` `#4F535B` | 7.72 | 7.01 | 7.2 | 6.96 |
| light `ink-3` `#696E77` | 5.13 | 4.66 | 4.78 | 4.62 |
| dark `ink-2` `#B0B4BC` | 7.35 | 8.19 | 9.22 | 6.14 |
| dark `ink-3` `#989CA5` | 5.55 | 6.19 | 6.97 | 4.64 |
| light `accent` `#2E5BFF` | 5.18 | 4.7 | 4.83 | 4.67 |
| light `danger` `#C4321F` | 5.49 | 4.99 | 5.12 | 4.95 |
| dark `danger` `#FF8A75` | 6.65 | 7.41 | 8.35 | 5.56 |
| light `success` `#1A7A43` | 5.37 | 4.88 | 5.01 | 4.84 |
| light `warning` `#985800` | 5.63 | 5.11 | 5.25 | 5.07 |
| dark `success` `#3DBB6E` | 6.21 | 6.92 | 7.79 | 5.19 |
| dark `warning` `#E0A040` | 6.75 | 7.52 | 8.47 | 5.64 |

"On hover" is the `hover` tint composited over `surface`: `#F3F3F3` in light, `#313238` in dark.

Some old values failed this check, so they changed here:
- The composer's `ink-3`: `#767B84` was 4.25 on white, and `#868A93` was 4.42 on the dark surface.
- 1.0.1: `ink-3` moved from `#6B7079` / `#8F939C` to `#696E77` / `#989CA5`. The old values were 4.49 and 4.15 on a highlighted menu row; axe caught it in the composer's browser tests.
- The sidebar's `--grn` `#1E8A4C` was 4.38 on white.
- The sidebar's `--amb` `#A86200` was 4.32 on the band.
