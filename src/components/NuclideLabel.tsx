import React from 'react';

interface NuclideNotationProps {
  massNumber: number | string;
  atomicNumber?: number | string;
  symbol: string;
  className?: string;
}

/**
 * Renders proper stacked nuclear notation (e.g., ²¹⁰₈₄Po) using semantic HTML
 * with tabular numerals and aligned superscript/subscript indices.
 */
export const NuclideNotation: React.FC<NuclideNotationProps> = ({
  massNumber,
  atomicNumber,
  symbol,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center font-mono tabular-nums leading-none ${className}`}>
      <span className="inline-flex flex-col items-end justify-center mr-0.5 text-[0.68em] leading-[1.05]">
        <span>{massNumber}</span>
        {atomicNumber !== undefined && <span className="text-slate-500">{atomicNumber}</span>}
      </span>
      <span className="font-sans font-semibold tracking-tight">{symbol}</span>
    </span>
  );
};

interface SciNotationProps {
  mantissa: string;
  exponent: number;
  unit?: string;
  className?: string;
}

export const SciNotation: React.FC<SciNotationProps> = ({
  mantissa,
  exponent,
  unit,
  className = '',
}) => {
  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {mantissa} × 10<sup>{exponent}</sup>
      {unit ? <span className="ml-1 font-sans text-[0.88em] text-slate-600">{unit}</span> : null}
    </span>
  );
};
