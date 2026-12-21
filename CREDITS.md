# Sources and licences

Every component in this library was **written here**, in React Native + TypeScript.
No component was copied from a source library. What came from the sources is the
*design language* and, where noted, the interaction pattern: the layout, states and
motion were read on the live site and rebuilt with Bulker's tokens.

Verified 21 December 2026, on the sites' own licence pages.

| Source | Licence, as read on the site | Free source available? | Used for |
|---|---|---|---|
| boardui.com | Free source published on GitHub under **MIT** (`boardui.com/license`, updated 2 Dec 2026). Pro source is paid and forbids redistribution. | Yes, for the free set only | Visual language for dashboard cards, stat tiles, charts. Pro-only components ignored. |
| beautifului.dev | **MIT**, Copyright (c) 2026 Shane Levine (`beautifului.dev/license`) | Yes | Visual language for agent-facing primitives: approval cards, thinking traces, streaming text, loaders. |
| bencho.dev | **Paid.** Free tier = 44 blocks viewable live; "Full source code" is a Pro feature at €79/year (`bencho.dev/pricing`). No licence text grants reuse of the free blocks. | No | Interaction patterns only (drag sliders, reveal, vote, gauge). Nothing copied. |
| transitions.dev | Free set viewable; several transitions marked **Pro only** (`transitions.dev`). Client-rendered, no source files to download. | No | Motion timing and feel. Every transition re-implemented from scratch with Animated. |
| uiverse.io | Reported by another agent as MIT per element. **Not verified here** — its terms page did not load. | Not verified | Nothing used yet. |

## What this means for shipping Bulker

- Nothing in this repo is copied code, so no licence text needs to travel with it beyond this record.
- Do not paste BoardUI Pro or Bencho Pro source into this repo later: both forbid it.
- If we ever do copy MIT source (BoardUI free set, Beautiful UI), the MIT notice goes in this file and in the file's header.

## Icons

- **Lucide** — ISC licence. Path data taken from `lucide-static` v0.469.0
  (`unpkg.com/lucide-static@0.469.0/icons/…`), vendored as five components in
  `src/primitives/nav-icons.tsx` and drawn with the library's own react-native-svg
  primitives: house, dumbbell, calendar-days, trending-up, user. The geometry is
  Lucide's; the stroke weight, colour and size are ours.
  Not added as an npm dependency: installing the package hung this sandbox's
  filesystem for several minutes and the five paths are ~3 KB of path data, so
  they are copied here with the licence instead of pulled in at build time.
  Lucide's licence notice, as published:

  ```
  ISC License

  Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of
  Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

  Permission to use, copy, modify, and/or distribute this software for any purpose
  with or without fee is hereby granted, provided that the above copyright notice and
  this permission notice appear in all copies.

  THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
  REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
  FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT,
  OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA
  OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
  ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
  ```

## Fonts

- **Alan Sans** — SIL Open Font License 1.1, Google Fonts. Files: `assets/fonts/AlanSans-*.ttf`.
- **IBM Plex Sans Arabic** — SIL Open Font License 1.1, Google Fonts. Files: `assets/fonts/IBMPlexSansArabic-*.ttf`.
- **JetBrains Mono** — SIL Open Font License 1.1, JetBrains. File: `assets/fonts/JetBrainsMono-Medium.ttf` (the guide's 500 metrics).

## Brand guide (read 21 Dec 2026)

`Bulker Brand Style Guide` (Google Doc, in the Bulker Drive folder) states:

- Palette: Cast Iron `#1C1F22`, Calibration Amber `#E06D1F` (accent highlights,
  divider rules, progression bars, category labels), Steel Slate `#3B4954`,
  Chalk White `#F4F5F6`, Raw Concrete `#B8BEC4`.
- "Do not use neon accents, glowing sci-fi overlays, exaggerated fitness-hype staging."
- Type: Space Grotesk 700 headings, Inter 400 body, JetBrains Mono 500 metrics.

The library currently ships Alan Sans + IBM Plex Sans Arabic (per the current brief)
and an acid-lime accent. Both are held pending Mohamed's confirmation; see the
batch-2 report. Space Grotesk and Inter carry no Arabic, so the guide's type
system cannot set an Arabic RTL app on its own.

## Palette decision (21 Dec 2026)

The accent is now the guide's Calibration Amber `#E06D1F`, canvas Cast Iron `#1C1F22`,
structure Steel Slate `#3B4954`, text Chalk White `#F4F5F6`, muted text Raw Concrete
`#B8BEC4`. The acid-lime accent and the older `#FF7A18` are both gone. There is one
accent: semantic colours are muted and the chart ramp is the accent plus steel and
concrete greys.

## Drawing

Charts and rings use **react-native-svg** (MIT, npm) which draws natively on iOS and
Android. The gallery preview maps the same component names to DOM SVG through
`gallery/shim/react-native-svg.tsx`; that shim is preview-only and never ships.

## Where each category's visual language came from (final, 21 Dec 2026)

Nothing is copied code. This is what was *read on the live site* and rebuilt:

| Category | Pattern source | What was taken |
|---|---|---|
| cards, stat tiles, KPI blocks, tables, chart layouts | boardui.com (MIT free set; licence read, source not read) | composition: metric card with label/value/unit, split stat, comparison bars, table toolbar + pagination, chart card framing |
| modal, bottom sheet, confirm dialog, toasts, skeletons | beautifului.dev (MIT, licence read) | agent-facing surfaces: approval dialog shape, loading and skeleton rhythm |
| sliders, value selector, wheel picker, star rating, press feedback | bencho.dev (paid; patterns only) | interaction feel of drag sliders and stepped value pickers |
| fade, slide, stagger, count-up, shimmer | transitions.dev (66 transitions, some Pro-only, no source) | timing and easing feel only; every curve is Bulker's own constant |
| buttons, inputs, toggles, nav, calendar, media, pickers | none | written from scratch for Bulker |

No component is a direct translation of source code from any of these libraries,
because no library's component source was read: BoardUI's free set is React plus
Tailwind and every line would be rewritten for React Native regardless.

## Digits

Latin digits, one formatter (`src/i18n/format.ts`). A grep for Arabic-Indic
codepoints finds two hits, both in that file's own conversion table. The digits
that looked Arabic-Indic in early gallery screenshots were the font's Arabic
`locl` substitution, not the data; the numeral style now pins `locl` off.

## Icons

Drawn from Views in `src/primitives/glyphs.tsx`: plus, minus, check, chevron,
close, search, home, plan, progress, settings, user, back, dumbbell. No icon font
is a dependency. If Bulker needs a wide icon set later, an icon font or SVG set
is the right upgrade; these cover the app as it stands.

## Runtime dependencies added

| Package | Version | Licence | Why |
|---|---|---|---|
| expo-blur | 15.0.7 | MIT (read from the package's `license` field, 21 Dec 2026) | Real backdrop blur for `GlassPanel`, `GlassChip` and `GlassTabBar`. Native blur on iOS/Android; the package's own web build (CSS `backdrop-filter`) in the gallery. Nothing hand-rolls a blur. |
