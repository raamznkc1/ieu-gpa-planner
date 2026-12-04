import type { Tone } from '../types';

/** Rozet ve not seçici renkleri (açık/koyu mod). */
export const TONE_CLASSES: Record<Tone, string> = {
  green:
    'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-600/60 dark:bg-emerald-500/15 dark:text-emerald-300',
  yellow:
    'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-600/60 dark:bg-amber-500/15 dark:text-amber-300',
  orange:
    'border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-600/60 dark:bg-orange-500/15 dark:text-orange-300',
  red: 'border-red-300 bg-red-100 text-red-800 dark:border-red-600/60 dark:bg-red-500/15 dark:text-red-300',
  gray: 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
};
