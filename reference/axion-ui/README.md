# Axion UI — written reference

Reference material only. Nothing in `src/` or `gallery/` imports these files and the
build does not read them (`build*.mjs` list their entry points explicitly, so a file
under `reference/` can never reach a bundle).

| File | What it is |
|---|---|
| `tokens.css` | Primitive + semantic tokens, measured off the user's reference image. Estimated values are marked `est.` in the comments. |
| `SPEC.md` | Usage rules: when each component is allowed, the type scale, spacing, motion, and a per-screen checklist. Section 5 lists what is estimated rather than measured. |
| `system.html` | Component gallery. Self-contained: only `#id` anchors and base64 data URIs, no network fonts or images. |
| `prototype.html` | Three screens at 390×844 in one file, Archivo and the images embedded as base64. |

## Provenance

Produced by the user's own analysis of a UI reference he sent, and handed over on
21 Dec 2026 as a written record of that visual identity. Photos are Unsplash, the
typeface is Archivo from Google Fonts; nothing in it is paid.

`SPEC.md` also points at a `shots/` folder (screenshots and the side-by-side
comparison). That folder was not part of the delivery, so it is not here.

## Two things to know before anyone builds from it

1. **It is a different identity from the Bulker brand guide, not an extension of it.**
   Ground `#0A1B27` vs Bulker's canvas `#1C1F22`; accent `#FF7420` vs `#E06D1F`;
   Archivo vs Alan Sans + JetBrains Mono; a signature "light field" glow inside the
   main card. Bulker's guide forbids glow and allows one accent. The two sets of rules
   cannot both be applied to the same screen. Which one wins is the user's call; this
   folder records Axion as it was written, unmerged.
2. **Its numbers are CSS values for the web.** Bulker's tokens are React Native
   numbers, and its type scale is 11/13/15/17/20/28/36/44/48 against Bulker's current
   scale. Treat these as a source to measure against, not values to paste.
