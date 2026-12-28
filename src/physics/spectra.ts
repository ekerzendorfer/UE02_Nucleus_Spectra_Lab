import { CONSTANTS } from './constants';

export interface SpectraPreset {
  id: string;
  label: string;
  shortLabel: string;
  ni: number;
  nf: number;
  taskCode?: string;
  isUe02: boolean;
}

export const SPECTRA_PRESETS: SpectraPreset[] = [
  { id: 'ly-alpha', label: 'Ly-α (2→1)', shortLabel: 'Ly-α', ni: 2, nf: 1, isUe02: false },
  { id: 'h-beta', label: 'H-β (4→2)', shortLabel: 'H-β', ni: 4, nf: 2, isUe02: false },
  { id: 'pa-alpha', label: 'Pa-α (4→3)', shortLabel: 'Pa-α', ni: 4, nf: 3, isUe02: false },
  { id: 'h-gamma', label: 'H-γ (5→2, G2)', shortLabel: 'H-γ (G2)', ni: 5, nf: 2, taskCode: 'G2', isUe02: true },
  { id: 'h-alpha', label: 'H-α (3→2, H2)', shortLabel: 'H-α (H2)', ni: 3, nf: 2, taskCode: 'H2', isUe02: true },
];

export type SpectralRegion = 'UV' | 'Visible' | 'IR';
export type HydrogenSeries = 'Lyman' | 'Balmer' | 'Paschen' | 'Brackett' | 'Pfund';

export interface Fraction {
  numerator: number;
  denominator: number;
  decimal: number;
  text: string;
}

export interface TransitionResult {
  ni: number;
  nf: number;
  direction: 'emission' | 'absorption';
  nLow: number;
  nHigh: number;
  factor: Fraction;
  wavenumberM: number; // m^-1
  wavenumberCm: number; // cm^-1
  wavelengthM: number; // m
  wavelengthNm: number; // nm
  energyJ: number; // J
  energyEv: number; // eV
  series: HydrogenSeries;
  region: SpectralRegion;
  colorHex: string;
  lineName: string | null;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function rydbergFactorFraction(ni: number, nf: number): Fraction {
  const nLow = Math.min(ni, nf);
  const nHigh = Math.max(ni, nf);
  const rawNum = nHigh * nHigh - nLow * nLow;
  const rawDen = nLow * nLow * nHigh * nHigh;
  const divisor = gcd(rawNum, rawDen);
  const numerator = rawNum / divisor;
  const denominator = rawDen / divisor;
  return {
    numerator,
    denominator,
    decimal: numerator / denominator,
    text: `${numerator}/${denominator}`,
  };
}

export function getHydrogenLevelEnergyEv(n: number): number {
  return CONSTANTS.E1_eV / (n * n);
}

export function getHydrogenSeries(nLow: number): HydrogenSeries {
  switch (nLow) {
    case 1:
      return 'Lyman';
    case 2:
      return 'Balmer';
    case 3:
      return 'Paschen';
    case 4:
      return 'Brackett';
    default:
      return 'Pfund';
  }
}

export function getSpectralRegion(wavelengthNm: number): SpectralRegion {
  if (wavelengthNm < 380) return 'UV';
  if (wavelengthNm <= 750) return 'Visible';
  return 'IR';
}

export function getStandardLineName(nLow: number, nHigh: number): string | null {
  const greek = ['α', 'β', 'γ', 'δ', 'ε'];
  const idx = nHigh - nLow - 1;
  if (idx < 0 || idx >= greek.length) return null;
  if (nLow === 1) return `Ly-${greek[idx]}`;
  if (nLow === 2) return `H-${greek[idx]}`;
  if (nLow === 3) return `Pa-${greek[idx]}`;
  if (nLow === 4) return `Br-${greek[idx]}`;
  if (nLow === 5) return `Pf-${greek[idx]}`;
  return null;
}

/**
 * Physically motivated RGB approximation for visible wavelengths (380–750 nm),
 * plus distinct academic tones for UV (<380 nm) and IR (>750 nm).
 */
export function wavelengthToColorHex(wavelengthNm: number): string {
  if (wavelengthNm < 380) return '#6d28d9'; // Deep UV violet indicator
  if (wavelengthNm > 750) return '#9f1239'; // Deep IR crimson indicator

  let r = 0;
  let g = 0;
  let b = 0;

  if (wavelengthNm >= 380 && wavelengthNm < 440) {
    r = -(wavelengthNm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (wavelengthNm >= 440 && wavelengthNm < 490) {
    r = 0;
    g = (wavelengthNm - 440) / (490 - 440);
    b = 1;
  } else if (wavelengthNm >= 490 && wavelengthNm < 510) {
    r = 0;
    g = 1;
    b = -(wavelengthNm - 510) / (510 - 490);
  } else if (wavelengthNm >= 510 && wavelengthNm < 580) {
    r = (wavelengthNm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (wavelengthNm >= 580 && wavelengthNm < 645) {
    r = 1;
    g = -(wavelengthNm - 645) / (645 - 580);
    b = 0;
  } else {
    r = 1;
    g = 0;
    b = 0;
  }

  let intensity = 1;
  if (wavelengthNm >= 380 && wavelengthNm < 420) {
    intensity = 0.45 + (0.55 * (wavelengthNm - 380)) / (420 - 380);
  } else if (wavelengthNm > 700 && wavelengthNm <= 750) {
    intensity = 0.45 + (0.55 * (750 - wavelengthNm)) / (750 - 700);
  }

  const gamma = 0.8;
  const toByte = (c: number) =>
    Math.min(255, Math.max(0, Math.round(255 * Math.pow(c * intensity, gamma))));

  const hex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${hex(toByte(r))}${hex(toByte(g))}${hex(toByte(b))}`;
}

export function calculateTransition(ni: number, nf: number): TransitionResult {
  if (ni === nf) {
    throw new Error('Initial and final principal quantum numbers must differ.');
  }
  const nLow = Math.min(ni, nf);
  const nHigh = Math.max(ni, nf);
  const direction = ni > nf ? 'emission' : 'absorption';
  const factor = rydbergFactorFraction(ni, nf);
  const wavenumberM = CONSTANTS.R_H * factor.decimal;
  const wavenumberCm = wavenumberM / 100;
  const wavelengthM = 1 / wavenumberM;
  const wavelengthNm = wavelengthM * 1e9;
  const energyJ = CONSTANTS.h * CONSTANTS.c * wavenumberM;
  const energyEv = energyJ / CONSTANTS.eV;
  const series = getHydrogenSeries(nLow);
  const region = getSpectralRegion(wavelengthNm);
  const colorHex = wavelengthToColorHex(wavelengthNm);
  const lineName = getStandardLineName(nLow, nHigh);

  return {
    ni,
    nf,
    direction,
    nLow,
    nHigh,
    factor,
    wavenumberM,
    wavenumberCm,
    wavelengthM,
    wavelengthNm,
    energyJ,
    energyEv,
    series,
    region,
    colorHex,
    lineName,
  };
}

/**
 * Exact ratio lambda_1 / lambda_2 = factor_2 / factor_1 (independent of R_H).
 */
export function calculateWavelengthRatio(
  t1: { ni: number; nf: number },
  t2: { ni: number; nf: number }
): { exactRatio: number; f1: Fraction; f2: Fraction } {
  const f1 = rydbergFactorFraction(t1.ni, t1.nf);
  const f2 = rydbergFactorFraction(t2.ni, t2.nf);
  return {
    exactRatio: f2.decimal / f1.decimal,
    f1,
    f2,
  };
}

/**
 * Deduce R_H from an observed rounded wavelength (in nm) and quantum transition.
 */
export function deduceRydbergFromWavelength(wavelengthNm: number, ni: number, nf: number): {
  rawValue: number;
  rounded3SigFigs: number;
} {
  const factor = rydbergFactorFraction(ni, nf);
  const rawValue = 1 / (wavelengthNm * 1e-9 * factor.decimal);
  const rounded3SigFigs = Number(rawValue.toPrecision(3));
  return { rawValue, rounded3SigFigs };
}
