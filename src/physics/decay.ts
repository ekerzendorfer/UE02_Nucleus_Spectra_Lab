export type DecayMode = 'forward' | 'reverse';

export interface DecayPreset {
  id: string;
  nuclideSymbol: string;
  massNumber: number;
  atomicNumber: number;
  label: string;
  halfLife: number;
  unit: 'y' | 'd';
  mode: DecayMode;
  /** Elapsed time in `unit` (used for forward presets) */
  elapsedTime?: number;
  /** Remaining activity percentage 0..100 (used for reverse presets) */
  remainingPercent?: number;
  taskCode?: string;
  isUe02: boolean;
}

export const DECAY_PRESETS: DecayPreset[] = [
  {
    id: 'co60',
    nuclideSymbol: 'Co',
    massNumber: 60,
    atomicNumber: 27,
    label: '⁶⁰Co (t₁/₂ = 5.27 y, t = 10.0 y)',
    halfLife: 5.27,
    unit: 'y',
    mode: 'forward',
    elapsedTime: 10.0,
    isUe02: false,
  },
  {
    id: 'c14',
    nuclideSymbol: 'C',
    massNumber: 14,
    atomicNumber: 6,
    label: '¹⁴C (t₁/₂ = 5730 y, 60.0% rem)',
    halfLife: 5730,
    unit: 'y',
    mode: 'reverse',
    remainingPercent: 60.0,
    isUe02: false,
  },
  {
    id: 'i131',
    nuclideSymbol: 'I',
    massNumber: 131,
    atomicNumber: 53,
    label: '¹³¹I (R2: t₁/₂ = 8.0 d, t = 20 d)',
    halfLife: 8.0,
    unit: 'd',
    mode: 'forward',
    elapsedTime: 20.0,
    taskCode: 'R2',
    isUe02: true,
  },
  {
    id: 'cs137',
    nuclideSymbol: 'Cs',
    massNumber: 137,
    atomicNumber: 55,
    label: '¹³⁷Cs (H1: t₁/₂ = 30.2 y, 35.2% rem)',
    halfLife: 30.2,
    unit: 'y',
    mode: 'reverse',
    remainingPercent: 35.2,
    taskCode: 'H1',
    isUe02: true,
  },
];

export interface DecayStateCalculation {
  halfLivesElapsed: number;
  remainingFraction: number;
  remainingPercent: number;
  elapsedTime: number;
  decayConstant: number;
  /** Illustrative wrong result if log10 is used instead of ln */
  wrongLog10Age: number;
}

export interface PlausibilityBracket {
  lowHalfLives: number;
  highHalfLives: number;
  highPercent: number; // corresponds to lowHalfLives (larger remaining %)
  lowPercent: number; // corresponds to highHalfLives (smaller remaining %)
  lowTime: number;
  highTime: number;
  exactMilestone: boolean;
}

export function calculateForwardDecay(halfLivesElapsed: number, halfLife: number): DecayStateCalculation {
  const clampedN = Math.max(0, halfLivesElapsed);
  const remainingFraction = Math.pow(0.5, clampedN);
  const remainingPercent = remainingFraction * 100;
  const elapsedTime = clampedN * halfLife;
  const decayConstant = Math.LN2 / halfLife;
  const wrongLog10Age =
    remainingFraction > 0 ? (halfLife / Math.LN2) * Math.log10(1 / remainingFraction) : 0;

  return {
    halfLivesElapsed: clampedN,
    remainingFraction,
    remainingPercent,
    elapsedTime,
    decayConstant,
    wrongLog10Age,
  };
}

export function calculateReverseDecay(remainingPercent: number, halfLife: number): DecayStateCalculation {
  const clampedPct = Math.min(99.9, Math.max(0.5, remainingPercent));
  const remainingFraction = clampedPct / 100;
  const halfLivesElapsed = Math.log(1 / remainingFraction) / Math.LN2;
  const elapsedTime = (halfLife / Math.LN2) * Math.log(1 / remainingFraction);
  const decayConstant = Math.LN2 / halfLife;
  const wrongLog10Age = (halfLife / Math.LN2) * Math.log10(1 / remainingFraction);

  return {
    halfLivesElapsed,
    remainingFraction,
    remainingPercent: clampedPct,
    elapsedTime,
    decayConstant,
    wrongLog10Age,
  };
}

export function getPlausibilityBracket(
  remainingPercent: number,
  halfLife: number
): PlausibilityBracket {
  const frac = Math.min(1, Math.max(1e-4, remainingPercent / 100));
  const n = Math.log(1 / frac) / Math.LN2;
  const nearestInt = Math.round(n);
  if (Math.abs(n - nearestInt) < 1e-3) {
    const pct = Math.pow(0.5, nearestInt) * 100;
    return {
      lowHalfLives: nearestInt,
      highHalfLives: nearestInt,
      highPercent: pct,
      lowPercent: pct,
      lowTime: nearestInt * halfLife,
      highTime: nearestInt * halfLife,
      exactMilestone: true,
    };
  }
  const lowHalfLives = Math.floor(n);
  const highHalfLives = lowHalfLives + 1;
  return {
    lowHalfLives,
    highHalfLives,
    highPercent: Math.pow(0.5, lowHalfLives) * 100,
    lowPercent: Math.pow(0.5, highHalfLives) * 100,
    lowTime: lowHalfLives * halfLife,
    highTime: highHalfLives * halfLife,
    exactMilestone: false,
  };
}

/**
 * Step a stochastic ensemble of N nuclei forward by `deltaHalfLives`.
 * Each undecayed nucleus decays independently with probability p = 1 - 0.5^(deltaHalfLives).
 * Accepts an injectable RNG for deterministic unit testing.
 */
export function stepNucleiEnsemble(
  states: boolean[],
  deltaHalfLives: number,
  rng: () => number = Math.random
): boolean[] {
  const decayProb = 1 - Math.pow(0.5, Math.max(0, deltaHalfLives));
  return states.map((isParent) => {
    if (!isParent) return false;
    return rng() >= decayProb;
  });
}

export function createInitialEnsemble(count = 200): boolean[] {
  return Array.from({ length: count }, () => true);
}

export function formatTimeValue(value: number, halfLife: number): string {
  if (halfLife >= 500) {
    return Math.round(value).toString();
  }
  return value.toFixed(1);
}
