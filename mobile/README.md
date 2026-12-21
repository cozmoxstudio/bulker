# Bulker on a phone

This folder is the app shell. The design system itself is one level up.

## Fastest free route: Expo Go, no account

The water gauge draws with `@shopify/react-native-skia` v2, and Expo Go ships v2's
native code. So a development build is **not** required, and neither is an Expo
account — just the Expo Go app from the Play Store.

```
cd mobile
npm install
npx expo start --tunnel
```

Then scan the QR code with Expo Go on the C51. `--tunnel` is there because the
phone and this machine are almost certainly not on the same network; if they are,
plain `npx expo start` is faster.

`expo-blur`, `react-native-svg`, `react-native-reanimated` and
`@shopify/react-native-skia` are all bundled in Expo Go, which is why nothing has
to be compiled for this route.

## When a standalone APK is needed

Expo Go is a host app: it runs the JS, it is not Bulker. For a real Bulker APK, the
free Expo plan includes 15 Android builds a month on a low-priority queue, and that
needs an Expo account (his, not ours):

```
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

`eas.json` already has a `preview` profile that produces an APK (not an AAB) with
internal distribution, so the build link can be opened on the phone directly.

## What is not set up yet

- No `expo-dev-client`: not needed while Expo Go carries the native modules.
- No EAS account, no build, nothing published.
- Only اليوم and المياه are wired in `App.tsx`; the rest of the screens live in
  `../gallery` and can be added the same way.
