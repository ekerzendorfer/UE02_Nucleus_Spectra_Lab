import { CONSTANTS } from './constants';

export interface ReactionSpecies {
  label: string;
  massNumber?: number;
  atomicNumber?: number;
  symbol: string;
  massU: number;
}

export interface MassQPreset {
  id: string;
  title: string;
  shortLabel: string;
  kind: 'alpha-decay' | 'fusion';
  taskCode?: string;
  isUe02: boolean;
  reactants: ReactionSpecies[];
  /** products[0] is heavier product, products[1] is lighter product */
  heavyProduct: ReactionSpecies;
  lightProduct: ReactionSpecies;
  massPrecision: number;
}

export const MASS_Q_PRESETS: MassQPreset[] = [
  {
    id: 'u238-alpha',
    title: '²³⁸U → ²³⁴Th + ⁴He',
    shortLabel: '²³⁸U α-decay',
    kind: 'alpha-decay',
    isUe02: false,
    reactants: [
      { label: '²³⁸U', massNumber: 238, atomicNumber: 92, symbol: 'U', massU: 238.05079 },
    ],
    heavyProduct: {
      label: '²³⁴Th',
      massNumber: 234,
      atomicNumber: 90,
      symbol: 'Th',
      massU: 234.0436,
    },
    lightProduct: {
      label: '⁴He (α)',
      massNumber: 4,
      atomicNumber: 2,
      symbol: 'He',
      massU: 4.0026,
    },
    massPrecision: 5,
  },
  {
    id: 'po210-alpha',
    title: '²¹⁰Po → ²⁰⁶Pb + ⁴He',
    shortLabel: '²¹⁰Po α-decay (G1)',
    kind: 'alpha-decay',
    taskCode: 'G1',
    isUe02: true,
    reactants: [
      { label: '²¹⁰Po', massNumber: 210, atomicNumber: 84, symbol: 'Po', massU: 209.98287 },
    ],
    heavyProduct: {
      label: '²⁰⁶Pb',
      massNumber: 206,
      atomicNumber: 82,
      symbol: 'Pb',
      massU: 205.97446,
    },
    lightProduct: {
      label: '⁴He (α)',
      massNumber: 4,
      atomicNumber: 2,
      symbol: 'He',
      massU: 4.0026,
    },
    massPrecision: 5,
  },
  {
    id: 'dt-fusion',
    title: '²H + ³H → ⁴He + n',
    shortLabel: 'D–T fusion (R1)',
    kind: 'fusion',
    taskCode: 'R1',
    isUe02: true,
    reactants: [
      { label: '²H (D)', massNumber: 2, atomicNumber: 1, symbol: 'H', massU: 2.014101778 },
      { label: '³H (T)', massNumber: 3, atomicNumber: 1, symbol: 'H', massU: 3.016049282 },
    ],
    heavyProduct: {
      label: '⁴He',
      massNumber: 4,
      atomicNumber: 2,
      symbol: 'He',
      massU: 4.002603254,
    },
    lightProduct: {
      label: 'n',
      massNumber: 1,
      atomicNumber: 0,
      symbol: 'n',
      massU: 1.008664916,
    },
    massPrecision: 9,
  },
];

export interface MassQCalculation {
  mBeforeU: number;
  mAfterU: number;
  deltaMU: number;
  deltaMKg: number;
  qShortcutMeV: number;
  qSiJoules: number;
  qSiPicoJoules: number;
  qSiMeV: number;
  lightEnergyMeV: number;
  heavyEnergyMeV: number;
  lightSharePercent: number;
  heavySharePercent: number;
}

export function calculateMassQ(preset: MassQPreset): MassQCalculation {
  const mBeforeU = preset.reactants.reduce((acc, r) => acc + r.massU, 0);
  const mAfterU = preset.heavyProduct.massU + preset.lightProduct.massU;
  const deltaMU = mBeforeU - mAfterU;

  // Shortcut route
  const qShortcutMeV = deltaMU * CONSTANTS.uToMeV;

  // SI route
  const deltaMKg = deltaMU * CONSTANTS.u;
  const qSiJoules = deltaMKg * CONSTANTS.c * CONSTANTS.c;
  const qSiPicoJoules = qSiJoules * 1e12;
  const qSiMeV = qSiJoules / (CONSTANTS.eV * 1e6);

  // Two-body momentum conservation (p_light = -p_heavy => E_light / E_heavy = m_heavy / m_light)
  const totalProductMass = preset.heavyProduct.massU + preset.lightProduct.massU;
  const lightShare = preset.heavyProduct.massU / totalProductMass;
  const heavyShare = preset.lightProduct.massU / totalProductMass;

  return {
    mBeforeU,
    mAfterU,
    deltaMU,
    deltaMKg,
    qShortcutMeV,
    qSiJoules,
    qSiPicoJoules,
    qSiMeV,
    lightEnergyMeV: qShortcutMeV * lightShare,
    heavyEnergyMeV: qShortcutMeV * heavyShare,
    lightSharePercent: lightShare * 100,
    heavySharePercent: heavyShare * 100,
  };
}
