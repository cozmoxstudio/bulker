/** Web shim: the browser has no status bar to tint. */
import React from 'react';

export const StatusBar = (_props: { barStyle?: string; backgroundColor?: string; hidden?: boolean }) => null;
export default { StatusBar };
