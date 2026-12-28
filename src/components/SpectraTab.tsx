import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { CONSTANTS, formatSci } from '../physics/constants';
import {
  SPECTRA_PRESETS,
  calculateTransition,
  calculateWavelengthRatio,
  deduceRydbergFromWavelength,
  getHydrogenLevelEnergyEv,
} from '../physics/spectra';
import { SciNotation } from './NuclideLabel';

interface SpectraTabProps {
  unlockedUe02: boolean;
}

const LEVELS = [1, 2, 3, 4, 5, 6] as const;

// Non-linear compressed y-coordinates in SVG (viewBox 0 0 420 306)
// reflects -13.6 / n^2 convergence toward n = infinity while guaranteeing >= 17px spacing for legibility
const LEVEL_SVG_Y: Record<number, number> = {
  1: 280,
  2: 184,
  3: 132,
  4: 100,
  5: 76,
  6: 56,
};

function levelToSvgY(n: number): number {
  return LEVEL_SVG_Y[n] ?? 56;
}

// Map wavelength (nm) across 3-region spectral strip (UV: 90..380, Vis: 380..750, IR: 750..2000)
function wavelengthToStripPercent(wavelengthNm: number): number {
  if (wavelengthNm <= 380) {
    const clamped = Math.max(90, wavelengthNm);
    return ((clamped - 90) / (380 - 90)) * 28; // 0%..28%
  }
  if (wavelengthNm <= 750) {
    return 28 + ((wavelengthNm - 380) / (750 - 380)) * 44; // 28%..72%
  }
  const clamped = Math.min(2000, wavelengthNm);
  return 72 + ((clamped - 750) / (2000 - 750)) * 28; // 72%..100%
}

const REFERENCE_LINES = [
  { ni: 2, nf: 1, name: 'Ly-α' },
  { ni: 3, nf: 1, name: 'Ly-β' },
  { ni: 6, nf: 2, name: 'H-δ' },
  { ni: 5, nf: 2, name: 'H-γ' },
  { ni: 4, nf: 2, name: 'H-β' },
  { ni: 3, nf: 2, name: 'H-α' },
  { ni: 5, nf: 3, name: 'Pa-β' },
  { ni: 4, nf: 3, name: 'Pa-α' },
];

export const SpectraTab: React.FC<SpectraTabProps> = ({ unlockedUe02 }) => {
  const [ni, setNi] = useState<number>(4);
  const [nf, setNf] = useState<number>(2);
  const [ratioOpen, setRatioOpen] = useState<boolean>(false);

  const visiblePresets = useMemo(
    () => SPECTRA_PRESETS.filter((p) => !p.isUe02 || unlockedUe02),
    [unlockedUe02]
  );

  const transition = useMemo(() => calculateTransition(ni, nf), [ni, nf]);
  const nuSci = useMemo(() => formatSci(transition.wavenumberM, 4), [transition.wavenumberM]);
  const energyJSci = useMemo(() => formatSci(transition.energyJ, 3), [transition.energyJ]);

  const ratioExample = useMemo(
    () => calculateWavelengthRatio({ ni: 3, nf: 2 }, { ni: 5, nf: 2 }),
    []
  );
  const deduced434 = useMemo(() => deduceRydbergFromWavelength(434, 5, 2), []);
  const deducedSci = useMemo(() => formatSci(deduced434.rounded3SigFigs, 3), [deduced434]);
  const rawDeducedSci = useMemo(() => formatSci(deduced434.rawValue, 6), [deduced434]);

  const referenceLinesComputed = useMemo(
    () =>
      REFERENCE_LINES.map((line) => {
        const res = calculateTransition(line.ni, line.nf);
        return {
          ...line,
          wavelengthNm: res.wavelengthNm,
          colorHex: res.colorHex,
          posPct: wavelengthToStripPercent(res.wavelengthNm),
        };
      }),
    []
  );

  const handleSelectNi = (nextNi: number) => {
    if (nextNi === nf) {
      // Swap cleanly so n_i != n_f always holds without dead clicks
      setNf(ni);
    }
    setNi(nextNi);
  };

  const handleSelectNf = (nextNf: number) => {
    if (nextNf === ni) {
      setNi(nf);
    }
    setNf(nextNf);
  };

  const yStart = levelToSvgY(ni);
  const yEnd = levelToSvgY(nf);
  const isEmission = transition.direction === 'emission';
  const arrowX = 212;
  const arrowColor = transition.colorHex;
  const activeStripPct = wavelengthToStripPercent(transition.wavelengthNm);

  return (
    <div className="space-y-6">
      {/* Intro line & Quick Presets */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
              Hydrogen Energy Levels &amp; Rydberg Route
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select initial <span className="font-mono text-slate-800">n<sub>i</sub></span> and final{' '}
              <span className="font-mono text-slate-800">n<sub>f</sub></span> levels to trace the exact fraction,
              wavenumber, and reciprocal wavelength step by step.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0" role="group" aria-label="Hydrogen transition presets">
            {visiblePresets.map((preset) => {
              const active = preset.ni === ni && preset.nf === nf;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setNi(preset.ni);
                    setNf(preset.nf);
                  }}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 border ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : preset.isUe02
                      ? 'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100/70'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Two large touch-friendly level selectors */}
        <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700">
                Initial level <span className="font-mono">n<sub>i</sub></span>
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                E({ni}) = {getHydrogenLevelEnergyEv(ni).toFixed(2)} eV
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Initial level n_i">
              {LEVELS.map((n) => {
                const selected = n === ni;
                const isOther = n === nf;
                return (
                  <button
                    key={`ni-${n}`}
                    type="button"
                    onClick={() => handleSelectNi(n)}
                    aria-pressed={selected}
                    aria-label={`Set initial level n_i to ${n}`}
                    className={`min-h-[44px] rounded-xl font-mono text-sm font-semibold tabular-nums transition-colors duration-150 border ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : isOther
                        ? 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200 hover:text-slate-700'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700">
                Final level <span className="font-mono">n<sub>f</sub></span>
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                E({nf}) = {getHydrogenLevelEnergyEv(nf).toFixed(2)} eV
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Final level n_f">
              {LEVELS.map((n) => {
                const selected = n === nf;
                const isOther = n === ni;
                return (
                  <button
                    key={`nf-${n}`}
                    type="button"
                    onClick={() => handleSelectNf(n)}
                    aria-pressed={selected}
                    aria-label={`Set final level n_f to ${n}`}
                    className={`min-h-[44px] rounded-xl font-mono text-sm font-semibold tabular-nums transition-colors border ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : isOther
                        ? 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200 hover:text-slate-700'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-column scientific stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Energy-Level Diagram + Spectral Band Strip */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Energy-Level Diagram</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                E<sub>n</sub> = −13.6 eV / n² · {transition.series} series ·{' '}
                {transition.lineName ? `${transition.lineName} · ` : ''}
                {transition.region}
              </p>
            </div>
            <span
              className={`text-xs font-semibold whitespace-nowrap ${
                isEmission ? 'text-indigo-700' : 'text-emerald-700'
              }`}
            >
              {isEmission ? '↓ Emission (photon out)' : '↑ Absorption (photon in)'}
            </span>
          </div>

          <div className="w-full overflow-hidden rounded-xl bg-slate-50 border border-slate-100 p-2">
            <svg
              viewBox="0 0 420 306"
              className="w-full h-auto block"
              role="img"
              aria-label={`Hydrogen energy level diagram showing ${transition.direction} from n=${ni} to n=${nf}`}
            >
              <defs>
                <marker
                  id="spectra-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={arrowColor} />
                </marker>
              </defs>

              {/* Ionization limit n = infinity */}
              <line
                x1="76"
                y1="26"
                x2="344"
                y2="26"
                stroke="#94a3b8"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <text x="68" y="30" textAnchor="end" fontSize="11" fill="#64748b" fontFamily="IBM Plex Mono">
                n = ∞
              </text>
              <text x="352" y="30" textAnchor="start" fontSize="11" fill="#64748b" fontFamily="IBM Plex Mono">
                0.00 eV
              </text>

              {/* Quantized levels n=1..6 */}
              {LEVELS.map((n) => {
                const y = levelToSvgY(n);
                const isStart = n === ni;
                const isEnd = n === nf;
                const isActive = isStart || isEnd;
                const energy = getHydrogenLevelEnergyEv(n);
                return (
                  <g key={n}>
                    <line
                      x1="76"
                      y1={y}
                      x2="344"
                      y2={y}
                      stroke={isActive ? '#0f172a' : '#cbd5e1'}
                      strokeWidth={isActive ? 2.4 : 1.4}
                    />
                    <text
                      x="68"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11.5"
                      fontWeight={isActive ? 600 : 400}
                      fill={isActive ? '#0f172a' : '#64748b'}
                      fontFamily="IBM Plex Mono"
                    >
                      n = {n}
                    </text>
                    <text
                      x="352"
                      y={y + 4}
                      textAnchor="start"
                      fontSize="11"
                      fontWeight={isActive ? 600 : 400}
                      fill={isActive ? '#0f172a' : '#64748b'}
                      fontFamily="IBM Plex Mono"
                    >
                      {energy.toFixed(2)} eV
                    </text>
                  </g>
                );
              })}

              {/* Transition arrow */}
              <line
                x1={arrowX}
                y1={yStart}
                x2={arrowX}
                y2={yEnd}
                stroke={arrowColor}
                strokeWidth="3.2"
                markerEnd="url(#spectra-arrow)"
                className="transition-all duration-200"
              />
              {/* Start node indicator */}
              <circle
                cx={arrowX}
                cy={yStart}
                r="5"
                fill="#ffffff"
                stroke={arrowColor}
                strokeWidth="2.5"
                className="transition-all duration-200"
              />

              {/* Photon wavy squiggle */}
              <g
                transform={`translate(${arrowX + 16}, ${(yStart + yEnd) / 2})`}
                className="transition-transform duration-200"
              >
                <path
                  d={
                    isEmission
                      ? 'M 0 0 Q 6 -7 12 0 T 24 0 T 36 0'
                      : 'M 36 0 Q 30 -7 24 0 T 12 0 T 0 0'
                  }
                  fill="none"
                  stroke={arrowColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <text
                  x="44"
                  y="-4"
                  fontSize="11"
                  fontWeight="600"
                  fill="#0f172a"
                  fontFamily="IBM Plex Mono"
                >
                  {transition.wavelengthNm.toFixed(1)} nm
                </text>
                <text x="44" y="11" fontSize="10.5" fill="#475569" fontFamily="IBM Plex Mono">
                  {transition.energyEv.toFixed(2)} eV
                </text>
              </g>
            </svg>
          </div>

          {/* Spectral Band Strip (UV / Visible / IR) */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-baseline justify-between mb-2">
              <h4 className="text-sm font-semibold text-slate-900">
                Spectral Band Strip (UV · Visible · IR)
              </h4>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                λ = {transition.wavelengthNm.toFixed(1)} nm ({transition.region})
              </span>
            </div>

            <div className="relative h-14 rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
              {/* Subtle visible rainbow band 28%..72% */}
              <div
                className="absolute inset-y-0 opacity-25"
                style={{
                  left: '28%',
                  width: '44%',
                  background:
                    'linear-gradient(90deg, #6d28d9 0%, #2563eb 18%, #06b6d4 35%, #22c55e 52%, #eab308 68%, #f97316 80%, #dc2626 100%)',
                }}
              />
              {/* Region dividers */}
              <div className="absolute inset-y-0 left-[28%] border-l border-slate-700/80" />
              <div className="absolute inset-y-0 left-[72%] border-l border-slate-700/80" />

              {/* Faint reference hydrogen lines */}
              {referenceLinesComputed.map((line) => (
                <div
                  key={line.name}
                  className="absolute inset-y-2 w-[1.5px] opacity-35"
                  style={{
                    left: `${line.posPct}%`,
                    backgroundColor: line.colorHex,
                  }}
                  title={`${line.name}: ${line.wavelengthNm.toFixed(1)} nm`}
                />
              ))}

              {/* Active selected spectral line */}
              <div
                className="absolute inset-y-0 w-1 transition-all duration-200"
                style={{
                  left: `calc(${activeStripPct}% - 2px)`,
                  backgroundColor: arrowColor,
                  boxShadow: `0 0 10px ${arrowColor}`,
                }}
              />

              {/* Region labels */}
              <span className="absolute top-1.5 left-2.5 text-[11px] font-medium text-slate-300">
                Lyman (UV &lt; 380 nm)
              </span>
              <span className="absolute top-1.5 left-1/2 -translate-x-1/2 text-[11px] font-medium text-slate-200">
                Balmer (Visible 380–750 nm)
              </span>
              <span className="absolute top-1.5 right-2.5 text-[11px] font-medium text-slate-300">
                Paschen (IR)
              </span>
            </div>

            <div className="mt-1.5 flex justify-between text-[11px] font-mono tabular-nums text-slate-500 px-0.5">
              <span>90 nm</span>
              <span>380 nm</span>
              <span>750 nm</span>
              <span>2000 nm</span>
            </div>
          </div>
        </section>

        {/* Right column: 3-Step Rydberg Route Breakdown */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">3-Step Rydberg Route</h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              ν̃ = R̃<sub>H</sub> · |1/n<sub>f</sub>² − 1/n<sub>i</sub>²| · R̃<sub>H</sub> = 1.09678 × 10⁷ m⁻¹
            </p>
          </div>

          {/* Step 1 */}
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-semibold text-indigo-700">
              Step 1 · Dimensionless Quantum Factor
            </div>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <div className="font-mono text-sm text-slate-700 tabular-nums">
                |1/{nf}² − 1/{ni}²| = |1/{nf * nf} − 1/{ni * ni}|
              </div>
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {transition.factor.text}{' '}
                <span className="text-sm font-normal text-slate-500">
                  (= {transition.factor.decimal.toFixed(5)})
                </span>
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-indigo-700">
              Step 2 · Wavenumber ν̃ &amp; Photon Energy E<sub>γ</sub>
            </div>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-xs text-slate-500">Wavenumber ν̃</div>
                <div className="mt-0.5 text-base font-semibold text-slate-900">
                  <SciNotation mantissa={nuSci.mantissa} exponent={nuSci.exponent} unit="m⁻¹" />
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                  = {Math.round(transition.wavenumberCm).toLocaleString('en-US')} cm⁻¹
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">
                  Photon energy E<sub>γ</sub> = h·c·ν̃
                </div>
                <div className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-900">
                  {transition.energyEv.toFixed(2)} eV
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  = <SciNotation mantissa={energyJSci.mantissa} exponent={energyJSci.exponent} unit="J" />
                </div>
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-indigo-700">
              Step 3 · Invert Wavenumber to Get Wavelength
            </div>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-mono text-sm text-slate-700">λ = 1 / ν̃</span>
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {transition.wavelengthNm.toFixed(1)}{' '}
                <span className="text-sm font-sans font-medium text-slate-600">nm</span>
              </span>
            </div>

            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold">Common exam error:</span> stopping at ν̃ (m⁻¹) instead
                of taking the reciprocal <span className="font-mono">λ = 1 / ν̃</span> and converting m → nm
                (× 10⁹).
              </div>
            </div>
          </div>

          {/* Collapsible Box: Ratios & Sig-Fig Check */}
          <div className="pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRatioOpen((prev) => !prev)}
              aria-expanded={ratioOpen}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              <span className="text-sm font-semibold text-slate-800">
                Removing R̃<sub>H</sub> by Taking Ratios &amp; Sig-Fig Check
              </span>
              {ratioOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              )}
            </button>

            {ratioOpen && (
              <div className="mt-3 space-y-3 text-sm text-slate-700 px-1">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    1. Constant Cancellation by Ratio
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Because <span className="font-mono">λ = [R̃<sub>H</sub> · |1/n<sub>f</sub>² − 1/n<sub>i</sub>²|]⁻¹</span>, comparing
                    two hydrogen lines cancels <span className="font-mono">R̃<sub>H</sub></span> completely:
                  </p>
                  <div className="mt-2 font-mono text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 tabular-nums text-slate-900 overflow-x-auto">
                    λ(H-α) / λ(H-γ) = (1/4 − 1/25) / (1/4 − 1/9) = ({ratioExample.f2.text}) / (
                    {ratioExample.f1.text}) = <strong>{ratioExample.exactRatio.toFixed(3)}</strong>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-800">
                    2. Significant-Figure Discipline (434 nm example)
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Using a rounded 3-sig-fig value <span className="font-mono">λ = 434 nm</span> for H-γ
                    (5→2, factor <span className="font-mono">21/100</span>) gives raw{' '}
                    <SciNotation mantissa={rawDeducedSci.mantissa} exponent={rawDeducedSci.exponent} unit="m⁻¹" />.
                    Since 434 nm has only 3 significant figures, report{' '}
                    <strong className="text-slate-900">
                      <SciNotation mantissa={deducedSci.mantissa} exponent={deducedSci.exponent} unit="m⁻¹" />
                    </strong>{' '}
                    — never 6 digits! (Theoretical H-γ with{' '}
                    <span className="font-mono">R̃<sub>H</sub> = {CONSTANTS.R_H.toExponential(5)}</span> is 434.2 nm.)
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Model limit notice (clean unboxed text with subtle divider) */}
          <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <span className="font-semibold text-slate-700">Model limit:</span> Bohr/Rydberg works cleanly
              for 1-electron H-like systems only—multi-electron atoms require quantum screening and selection
              rules.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
