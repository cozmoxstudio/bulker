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

## Fonts

- **Alan Sans** — SIL Open Font License 1.1, Google Fonts. Files: `assets/fonts/AlanSans-*.ttf`.
- **IBM Plex Sans Arabic** — SIL Open Font License 1.1, Google Fonts. Files: `assets/fonts/IBMPlexSansArabic-*.ttf`.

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
