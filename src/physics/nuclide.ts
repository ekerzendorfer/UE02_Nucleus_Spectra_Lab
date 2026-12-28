export interface Nuclide {
  Z: number;
  A: number;
  N: number;
  symbol: string;
}

export type DecayType = 'alpha' | 'beta-minus';
export type ChartAxisMode = 'N-vs-Z' | 'A-vs-Z';

export interface DecayStep {
  from: Nuclide;
  to: Nuclide;
  type: DecayType;
  deltaZ: number;
  deltaN: number;
  deltaA: number;
}

const ELEMENTS: Record<number, string> = {
  1: 'H',
  2: 'He',
  80: 'Hg',
  81: 'Tl',
  82: 'Pb',
  83: 'Bi',
  84: 'Po',
  85: 'At',
  86: 'Rn',
  87: 'Fr',
  88: 'Ra',
  89: 'Ac',
  90: 'Th',
  91: 'Pa',
  92: 'U',
  93: 'Np',
  94: 'Pu',
  95: 'Am',
  96: 'Cm',
};

export function getElementSymbol(Z: number): string {
  return ELEMENTS[Z] ?? `E${Z}`;
}

export function makeNuclide(Z: number, A: number): Nuclide {
  return {
    Z,
    A,
    N: A - Z,
    symbol: getElementSymbol(Z),
  };
}

export const STARTING_NUCLIDES: Nuclide[] = [
  makeNuclide(92, 238), // 238U
  makeNuclide(90, 234), // 234Th
  makeNuclide(88, 226), // 226Ra
];

export function applyNuclearDecay(current: Nuclide, type: DecayType): DecayStep {
  if (type === 'alpha') {
    const next = makeNuclide(current.Z - 2, current.A - 4);
    return {
      from: current,
      to: next,
      type,
      deltaZ: -2,
      deltaN: -2,
      deltaA: -4,
    };
  }
  const next = makeNuclide(current.Z + 1, current.A);
  return {
    from: current,
    to: next,
    type,
    deltaZ: +1,
    deltaN: -1,
    deltaA: 0,
  };
}

export interface ConservationCheck {
  aBefore: number;
  aAfter: number;
  zBefore: number;
  zAfter: number;
  emittedA: number;
  emittedZ: number;
  conserved: boolean;
}

export function verifyConservation(step: DecayStep): ConservationCheck {
  const emittedA = step.type === 'alpha' ? 4 : 0;
  const emittedZ = step.type === 'alpha' ? 2 : -1;
  const aBefore = step.from.A;
  const aAfter = step.to.A + emittedA;
  const zBefore = step.from.Z;
  const zAfter = step.to.Z + emittedZ;
  return {
    aBefore,
    aAfter,
    zBefore,
    zAfter,
    emittedA,
    emittedZ,
    conserved: aBefore === aAfter && zBefore === zAfter,
  };
}

export interface QuarkState {
  id: string;
  flavor: 'u' | 'd';
  chargeText: '+2/3' | '−1/3';
  chargeNum: number; // in units of 1/3 e
}

export function getNucleonQuarks(decayedToProton: boolean): {
  nucleonName: 'Neutron (n)' | 'Proton (p)';
  quarks: QuarkState[];
  nucleonCharge: number;
  emittedCharge: number;
  totalCharge: number;
} {
  if (!decayedToProton) {
    return {
      nucleonName: 'Neutron (n)',
      quarks: [
        { id: 'q1', flavor: 'u', chargeText: '+2/3', chargeNum: 2 },
        { id: 'q2', flavor: 'd', chargeText: '−1/3', chargeNum: -1 },
        { id: 'q3', flavor: 'd', chargeText: '−1/3', chargeNum: -1 },
      ],
      nucleonCharge: 0,
      emittedCharge: 0,
      totalCharge: 0,
    };
  }
  return {
    nucleonName: 'Proton (p)',
    quarks: [
      { id: 'q1', flavor: 'u', chargeText: '+2/3', chargeNum: 2 },
      { id: 'q2', flavor: 'u', chargeText: '+2/3', chargeNum: 2 },
      { id: 'q3', flavor: 'd', chargeText: '−1/3', chargeNum: -1 },
    ],
    nucleonCharge: 1,
    emittedCharge: -1,
    totalCharge: 0,
  };
}
