import type { ThemeMode } from '../types/appState';

export interface ThemeMeta {
  id: ThemeMode;
  label: string;
  shortLabel: string;
  description: string;
  swatches: [string, string, string];
  isDark: boolean;
}

export const THEME_OPTIONS: readonly ThemeMeta[] = [
  {
    id: 'paper',
    label: 'Paper & Book',
    shortLabel: 'Paper',
    description: 'Warm parchment, ivory cards, and espresso ink',
    swatches: ['#F7F3E9', '#FFFDF7', '#3F5E4D'],
    isDark: false,
  },
  {
    id: 'forest',
    label: 'Forest & Warm White',
    shortLabel: 'Forest',
    description: 'Soft botanical off-white with deep evergreen',
    swatches: ['#F6F8F5', '#FFFFFF', '#234E3F'],
    isDark: false,
  },
  {
    id: 'slate',
    label: 'Slate & Ink',
    shortLabel: 'Slate',
    description: 'Balanced charcoal-grey dark mode (no pure black)',
    swatches: ['#1C1E21', '#26292E', '#4F6DF5'],
    isDark: true,
  },
  {
    id: 'terracotta',
    label: 'Terracotta Library',
    shortLabel: 'Terracotta',
    description: 'Warm oat backdrop with terracotta & olive tones',
    swatches: ['#F9F4EE', '#FFFBF6', '#B4533C'],
    isDark: false,
  },
];

export function getThemeMeta(theme: ThemeMode): ThemeMeta {
  return THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
}
