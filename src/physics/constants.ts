export const CONSTANTS = {
  /** Speed of light in vacuum [m s⁻¹] */
  c: 299792458,
  /** Planck constant [J s] */
  h: 6.62607015e-34,
  /** Elementary charge / electronvolt in Joules [J eV⁻¹] */
  eV: 1.602176634e-19,
  /** Atomic mass unit [kg u⁻¹] */
  u: 1.6605390666e-27,
  /** Energy equivalent of 1 atomic mass unit [MeV u⁻¹] */
  uToMeV: 931.49410242,
  /** Hydrogen Rydberg constant [m⁻¹] */
  R_H: 1.09678e7,
  /** Hydrogen ground-state binding energy [eV] */
  E1_eV: -13.6,
} as const;

export function formatSci(value: number, sigFigs = 4): { mantissa: string; exponent: number; text: string } {
  if (value === 0) {
    return { mantissa: '0', exponent: 0, text: '0' };
  }
  const absVal = Math.abs(value);
  const exp = Math.floor(Math.log10(absVal));
  const scaled = value / Math.pow(10, exp);
  const mantissa = scaled.toFixed(Math.max(0, sigFigs - 1));
  // Handle rounding overflow (e.g. 9.999 -> 10.00)
  if (Math.abs(Number(mantissa)) >= 10) {
    const newExp = exp + 1;
    const newMantissa = (value / Math.pow(10, newExp)).toFixed(Math.max(0, sigFigs - 1));
    return {
      mantissa: newMantissa,
      exponent: newExp,
      text: `${newMantissa} × 10^${newExp}`,
    };
  }
  return {
    mantissa,
    exponent: exp,
    text: `${mantissa} × 10^${exp}`,
  };
}
