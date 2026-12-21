import React, { createContext, useContext, useMemo } from 'react';
import { tokens as defaultTokens, type Tokens } from './tokens';

export type Direction = 'rtl' | 'ltr';

export interface Theme {
  tokens: Tokens;
  direction: Direction;
}

const ThemeContext = createContext<Theme>({ tokens: defaultTokens, direction: 'rtl' });

export interface ThemeProviderProps {
  children: React.ReactNode;
  direction?: Direction;
  tokens?: Tokens;
}

/** Bulker is RTL by default. Wrap the app once, at the root. */
export function ThemeProvider({ children, direction = 'rtl', tokens }: ThemeProviderProps) {
  const value = useMemo<Theme>(() => ({ tokens: tokens ?? defaultTokens, direction }), [tokens, direction]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export function useTokens(): Tokens {
  return useContext(ThemeContext).tokens;
}
