import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

// Values taken from the design file (تصميم تطبيق me.html).
const light = {
  bg: '#F6F5F1',
  card: '#FFFFFF',
  text: '#1F2421',
  sub: '#6B6F6A',
  sub2: '#4F5450',
  faint: '#A3A8A4',
  line: '#EFEDE8',
  border: '#E7E5DF',
  track: '#D9DDD7',
  seg: '#EAE8E2',
  input: '#FBFAF8',
  primary: '#4F6F5C',
  primaryDark: '#3B5646',
  primarySoft: '#E4ECE6',
  doneBg: '#EEF4EF',
  doneBorder: '#D4E3D8',
  ink: '#1F2421', // dark buttons / active chips
  onInk: '#FFFFFF',
  danger: '#A03B2A',
  warn: '#B08A3E',
  // section accents: fg (text/badges), bg (soft tint), bar (strong fill)
  acc: {
    study: { fg: '#2F5A86', dark: '#1F3F63', bg: '#E7EEF7', bar: '#2F5A86' },
    work: { fg: '#54478A', dark: '#3E3470', bg: '#ECE9F6', bar: '#54478A' },
    health: { fg: '#8E4228', dark: '#5E2A18', bg: '#F6E9E4', bar: '#B5573A' },
    me: { fg: '#7D3C5C', dark: '#5C2A43', bg: '#F3E8EE', bar: '#7D3C5C' },
    worship: { fg: '#6E521A', dark: '#6E521A', bg: '#F4EEDD', bar: '#B08A3E' },
    green: { fg: '#3B5646', dark: '#3B5646', bg: '#E4ECE6', bar: '#4F6F5C' },
    neutral: { fg: '#4F5450', dark: '#4F5450', bg: '#EFEDE8', bar: '#6B6F6A' },
  },
};

// JOB — premium dark (the default look of the app).
const dark: typeof light = {
  bg: '#080A09',
  card: '#171B18',
  text: '#F4F6F3',
  sub: '#929A94',
  sub2: '#B9BEB9',
  faint: '#626B64',
  line: '#232825',
  border: '#262B28',
  track: '#2E3430',
  seg: '#1D231F',
  input: '#101311',
  primary: '#34D399',
  primaryDark: '#6EE7B7',
  primarySoft: '#13291F',
  doneBg: '#13291F',
  doneBorder: '#1E4532',
  ink: '#F4F6F3',
  onInk: '#080A09',
  danger: '#FB7185',
  warn: '#F59E0B',
  acc: {
    study: { fg: '#7FB0F5', dark: '#B5CDE8', bg: '#14213A', bar: '#3B82F6' },
    work: { fg: '#C4B5FD', dark: '#DDD6FE', bg: '#221D38', bar: '#A78BFA' },
    health: { fg: '#FDA4AF', dark: '#FECDD3', bg: '#2E1A1F', bar: '#FB7185' },
    me: { fg: '#F9A8D4', dark: '#FBCFE8', bg: '#2E1A27', bar: '#EC4899' },
    worship: { fg: '#FCD34D', dark: '#FDE68A', bg: '#2C2412', bar: '#F59E0B' },
    green: { fg: '#6EE7B7', dark: '#A7F3D0', bg: '#13291F', bar: '#34D399' },
    neutral: { fg: '#B9BEB9', dark: '#B9BEB9', bg: '#1D231F', bar: '#929A94' },
  },
};

/** JOB accent colours (emerald, lime, blue, violet, amber, orange, rose). */
export const JOB = {
  bg: '#080A09',
  bg2: '#101311',
  card: '#171B18',
  elevated: '#1D231F',
  text: '#F4F6F3',
  sub: '#929A94',
  faint: '#626B64',
  em: '#34D399',
  lime: '#A3E635',
  blue: '#3B82F6',
  violet: '#A78BFA',
  amber: '#F59E0B',
  orange: '#FB923C',
  rose: '#FB7185',
  red: '#FF453A',
};

/** Gradient sets for project cards: [light, deep, ink, accent]. */
export const PROJECT_GRADIENTS: [string, string, string, string][] = [
  ['#2de6a4', '#0e9a6b', '#04271a', '#34D399'],
  ['#a98bff', '#6232e0', '#ffffff', '#A78BFA'],
  ['#38b6ff', '#1763e6', '#ffffff', '#3B82F6'],
  ['#ffdd3a', '#f5a300', '#2b1d00', '#F59E0B'],
  ['#3ef0e2', '#0a93b4', '#032a30', '#22D3EE'],
  ['#ff8aa0', '#e0335a', '#ffffff', '#FB7185'],
];

export type Palette = typeof light;
export type Accent = keyof Palette['acc'];
export type Mode = 'light' | 'dark';

export const font = {
  light: 'IBMPlexSansArabic_300Light',
  regular: 'IBMPlexSansArabic_400Regular',
  medium: 'IBMPlexSansArabic_500Medium',
  semibold: 'IBMPlexSansArabic_600SemiBold',
  bold: 'IBMPlexSansArabic_700Bold',
};

export const radius = { sm: 11, md: 14, lg: 20, xl: 24, pill: 999 };

/** Task / tag category → accent (design tags: مذاكرة blue, شغل purple, صحة terracotta, me plum). */
export const categoryAccent: Record<string, Accent> = { study: 'study', work: 'work', health: 'health', personal: 'green', me: 'me' };

type Ctx = { mode: Mode; c: Palette; setMode: (m: Mode) => void };
const ThemeCtx = createContext<Ctx>({ mode: 'dark', c: dark, setMode: () => {} });
const KEY = 'me.theme';

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>('dark');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v === 'light' && setModeState('light')).catch(() => {});
  }, []);
  const value = useMemo<Ctx>(
    () => ({
      mode,
      c: mode === 'dark' ? dark : light,
      setMode: (m) => {
        setModeState(m);
        AsyncStorage.setItem(KEY, m).catch(() => {});
      },
    }),
    [mode],
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
export const palettes = { light, dark };
