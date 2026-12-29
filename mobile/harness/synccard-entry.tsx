/**
 * «احفظ بياناتك» in place, at the size the phone sees it.
 *
 * Two copies of the real حسابي screen, each in its own 390x844 frame: the first
 * with nothing linked yet, the second after the email was confirmed. The card is
 * the real component; only the server calls behind it are stubbed, so the states
 * are the ones the app shows and not a mock-up of them.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text } from 'react-native';
import { ProfileScreen } from '../gallery/profile';
import { SaveCard } from '../gallery/sync-card';
import { ThemeProvider } from '../lib/theme/ThemeProvider';

const idle = {
  sendCode: async () => ({ ok: true }),
  verifyCode: async () => ({ ok: true }),
  savedTo: async () => null,
};

const saved = {
  sendCode: async () => ({ ok: true }),
  verifyCode: async () => ({ ok: true }),
  savedTo: async () => 'mohamed@example.com',
};

const Frame = ({ id, api }: { id: string; api: typeof idle }) => (
  <View style={{ width: 390, height: 844, overflow: 'hidden', backgroundColor: '#0A0E13' }}>
    <View nativeID={`screen-${id}`} style={{ flex: 1 }}>
      <ProfileScreen syncCard={<SaveCard api={api} />} />
    </View>
  </View>
);

const App = () => (
  <ThemeProvider>
    <View style={{ flexDirection: 'row', gap: 24, padding: 24, backgroundColor: '#05070A' }}>
      <Frame id="profile-idle" api={idle} />
      <Frame id="profile-saved" api={saved} />
    </View>
  </ThemeProvider>
);

createRoot(document.getElementById('root')!).render(<App />);
