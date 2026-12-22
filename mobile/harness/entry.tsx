/**
 * The app itself, in a browser.
 *
 * This mounts `mobile/App.tsx` — not the gallery — so the click-through test presses
 * the same buttons a phone does. Every native module is aliased to the preview shims
 * in gallery/shim, exactly like the gallery build.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';

createRoot(document.getElementById('root')!).render(<App />);
