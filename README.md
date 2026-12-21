# Bulker UI

React Native (TypeScript) component library for Bulker. Dark theme, RTL-first,
Arabic-first typography. Tokens, not hardcoded hex.

## Fonts

- **Alan Sans** — display and numerals. `AlanSans` (Black 900) for headlines,
  `AlanSans-Bold` (700) for counters and tabular figures.
- **IBM Plex Sans Arabic** — body, labels, captions (Regular / Medium / SemiBold / Bold).

Register once at app start:

```ts
import { fontAssets } from '@bulker/ui/theme/fonts';
// expo: const [loaded] = useFonts(fontAssets);
// bare: react-native.config.js -> assets: ['./assets/fonts'], then npx react-native-asset
```

## Direction

Bulker is RTL. On native, set `I18nManager.allowRTL(true); I18nManager.forceRTL(true)`
at boot (it needs one app restart to take effect). On web, set `dir="rtl"` on `<html>`.

Components never hardcode left or right: they use `flexDirection: 'row'` and let the
platform flip it, and they align text through `textAlign(direction)` from `src/rtl.ts`.
Do **not** use `row-reverse` for RTL: React Native already reverses `row` under RTL,
so `row-reverse` flips it back. That bug is documented in `src/rtl.ts`.

## Usage

```tsx
import { ThemeProvider } from '@bulker/ui';
import { PrimaryButton } from '@bulker/ui/components/actions';

<ThemeProvider direction="rtl">
  <PrimaryButton label="ابدأ التمرين" />
</ThemeProvider>
```

## Gallery

`npm run gallery` bundles `gallery/` with esbuild and renders every component 1:1
through react-native-web. Serve `gallery/` over http and open `index.html`.

`npm run shot` screenshots it at phone width (430pt, 2x) into `shots/`.
