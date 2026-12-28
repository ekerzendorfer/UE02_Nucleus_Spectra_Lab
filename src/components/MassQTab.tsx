import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { CONSTANTS, formatSci } from '../physics/constants';
import { MASS_Q_PRESETS, calculateMassQ } from '../physics/massQ';
import { NuclideNotation, SciNotation } from './NuclideLabel';

interface MassQTabProps {
  unlockedUe02: boolean;
}

export const MassQTab: React.FC<MassQTabProps> = ({ unlockedUe02 }) => {
  const [selectedId, setSelectedId] = useState<string>('u238-alpha');
  const [compareOpen, setCompareOpen] = useState<boolean>(false);

  const visiblePresets = useMemo(
    () => MASS_Q_PRESETS.filter((p) => !p.isUe02 || unlockedUe02),
    [unlockedUe02]
  );

  // Fall back gracefully if anti-spoiler toggle is turned off while viewing a UE 02 preset
  const activePreset = useMemo(() => {
    const found = visiblePresets.find((p) => p.id === selectedId);
    return found ?? visiblePresets[0];
  }, [visiblePresets, selectedId]);

  const calc = useMemo(() => calculateMassQ(activePreset), [activePreset]);
  const deltaMKgSci = useMemo(() => formatSci(calc.deltaMKg, 4), [calc.deltaMKg]);
  const qJSci = useMemo(() => formatSci(calc.qSiJoules, 3), [calc.qSiJoules]);

  // Magnified mass-defect bar width (always clearly visible even when Δm / m ~ 0.002%)
  const defectBarPct = Math.min(28, Math.max(12, (calc.deltaMU / 0.02) * 24));
  const productsBarPct = 100 - defectBarPct;

  return (
    <div className="space-y-6">
      {/* Preset selector bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
              Mass Defect, Q-Value Bridge &amp; Recoil Energy Split
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Reaction: <strong className="font-mono text-slate-900">{activePreset.title}</strong> ·
              Exoergic release (<span className="font-mono">Δm = m<sub>before</sub> − m<sub>after</sub> &gt; 0</span>)
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0" role="group" aria-label="Nuclear reaction presets">
            {visiblePresets.map((preset) => {
              const active = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedId(preset.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap border ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : preset.isUe02
                      ? 'bg-amber-50/70 text-amber-950 border-amber-200 hover:bg-amber-100/70'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Mass Balance SVG + Momentum-Conservation Recoil Split */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-6">
          {/* 1. Mass Balance Bar (SVG) */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">Mass Balance (Magnified Δm)</h3>
              <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                Δm = {calc.deltaMU.toFixed(activePreset.massPrecision)} u
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <svg
                viewBox="0 0 420 132"
                className="w-full h-auto block"
                role="img"
                aria-label={`Mass balance comparing reactants ${calc.mBeforeU.toFixed(5)} u against products ${calc.mAfterU.toFixed(5)} u plus magnified mass defect ${calc.deltaMU.toFixed(5)} u`}
              >
                {/* Reactants bar */}
                <text x="4" y="16" fontSize="11" fontWeight="600" fill="#334155">
                  Reactants (m_before)
                </text>
                <text
                  x="416"
                  y="16"
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill="#0f172a"
                  fontFamily="IBM Plex Mono"
                >
                  {calc.mBeforeU.toFixed(activePreset.massPrecision)} u
                </text>
                <rect x="4" y="24" width="412" height="26" rx="6" fill="#475569" />
                <text
                  x="210"
                  y="41"
                  textAnchor="middle"
                  fontSize="11"
                  fill="#f8fafc"
                  fontFamily="IBM Plex Mono"
                >
                  {activePreset.reactants.map((r) => `${r.label} (${r.massU.toFixed(activePreset.massPrecision)} u)`).join(' + ')}
                </text>

                {/* Products + Magnified Δm bar */}
                <text x="4" y="76" fontSize="11" fontWeight="600" fill="#334155">
                  Products (m_after) + Δm → Q
                </text>
                <text
                  x="416"
                  y="76"
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill="#059669"
                  fontFamily="IBM Plex Mono"
                >
                  {calc.mAfterU.toFixed(activePreset.massPrecision)} u + Δm
                </text>
                <rect
                  x="4"
                  y="84"
                  width={(412 * productsBarPct) / 100 - 3}
                  height="26"
                  rx="6"
                  fill="#4f46e5"
                />
                <text
                  x={4 + ((412 * productsBarPct) / 100 - 3) / 2}
                  y="101"
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#ffffff"
                  fontFamily="IBM Plex Mono"
                >
                  {activePreset.heavyProduct.label} + {activePreset.lightProduct.label}
                </text>

                {/* Magnified residual Δm */}
                <rect
                  x={4 + (412 * productsBarPct) / 100 + 2}
                  y="84"
                  width={(412 * defectBarPct) / 100 - 2}
                  height="26"
                  rx="6"
                  fill="#059669"
                />
                <text
                  x={4 + (412 * productsBarPct) / 100 + 2 + ((412 * defectBarPct) / 100 - 2) / 2}
                  y="101"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#ffffff"
                  fontFamily="IBM Plex Mono"
                >
                  Δm
                </text>

                <text x="4" y="126" fontSize="10" fill="#64748b">
                  * Δm segment magnified for visibility (actual Δm / m ≈ {((calc.deltaMU / calc.mBeforeU) * 100).toFixed(3)}%)
                </text>
              </svg>
            </div>

            {/* Individual species mass table */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono tabular-nums text-slate-700 pt-1">
              <div className="space-y-1">
                <div className="font-sans font-semibold text-slate-500">
                  Before (m<sub>before</sub>)
                </div>
                {activePreset.reactants.map((r) => (
                  <div key={r.label} className="flex justify-between gap-2">
                    <span>
                      <NuclideNotation
                        massNumber={r.massNumber ?? ''}
                        atomicNumber={r.atomicNumber}
                        symbol={r.symbol}
                      />
                    </span>
                    <span>{r.massU.toFixed(activePreset.massPrecision)} u</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <div className="font-sans font-semibold text-slate-500">
                  After (m<sub>after</sub>)
                </div>
                <div className="flex justify-between gap-2">
                  <span>{activePreset.heavyProduct.label}</span>
                  <span>{activePreset.heavyProduct.massU.toFixed(activePreset.massPrecision)} u</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{activePreset.lightProduct.label}</span>
                  <span>{activePreset.lightProduct.massU.toFixed(activePreset.massPrecision)} u</span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Use <strong>neutral atomic masses</strong> consistently—electron masses cancel when ∑Z is
                conserved. Never mix bare nuclear and neutral atomic masses.
              </span>
            </div>
          </div>

          {/* 3. Momentum-Conservation Kinetic Energy Split Bar */}
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Momentum-Conservation Kinetic Energy Split
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">
                E<sub>light</sub> / E<sub>heavy</sub> ≈ m<sub>heavy</sub> / m<sub>light</sub> (|p<sub>light</sub>| = |p<sub>heavy</sub>|, E = p²/2m)
              </p>
            </div>

            <div className="h-11 rounded-xl overflow-hidden flex border border-slate-200 font-mono text-xs font-semibold tabular-nums">
              <div
                className="bg-indigo-600 text-white flex items-center justify-center px-2 transition-[width] duration-150 overflow-hidden whitespace-nowrap"
                style={{ width: `${calc.lightSharePercent}%` }}
              >
                {activePreset.lightProduct.label}: {calc.lightSharePercent.toFixed(1)}%
              </div>
              <div
                className="bg-amber-400 text-slate-950 flex items-center justify-center px-1.5 transition-[width] duration-150 overflow-hidden whitespace-nowrap"
                style={{ width: `${calc.heavySharePercent}%` }}
                title={`${activePreset.heavyProduct.label}: ${calc.heavySharePercent.toFixed(1)}%`}
              >
                {calc.heavySharePercent >= 14 ? `${calc.heavySharePercent.toFixed(1)}%` : ''}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-slate-500">
                  Light product ({activePreset.lightProduct.label})
                </div>
                <div className="font-mono text-lg font-semibold text-indigo-700 tabular-nums">
                  {calc.lightEnergyMeV.toFixed(2)} MeV{' '}
                  <span className="text-xs font-normal text-slate-500">
                    ({calc.lightSharePercent.toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">
                  Heavy recoil ({activePreset.heavyProduct.label})
                </div>
                <div className="font-mono text-lg font-semibold text-amber-700 tabular-nums">
                  {calc.heavyEnergyMeV.toFixed(2)} MeV{' '}
                  <span className="text-xs font-normal text-slate-500">
                    ({calc.heavySharePercent.toFixed(1)}%)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Dual Conversion Bridge + Collapsible Decay vs Fusion */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Dual Conversion Bridge (Both Routes Agree)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verify that the MeV/u shortcut and full SI Einstein equation produce the exact same Q-value.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            {/* Shortcut Route */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-indigo-800">Route A · Shortcut (MeV/u)</div>
              <div className="font-mono text-xs text-slate-700 space-y-1.5 tabular-nums">
                <div>1. Δm = {calc.deltaMU.toFixed(activePreset.massPrecision)} u</div>
                <div>2. × 931.494 MeV/u</div>
              </div>
              <div className="pt-2 border-t border-indigo-200/60">
                <div className="text-xs text-slate-500">Q-value</div>
                <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {calc.qShortcutMeV.toFixed(2)} MeV
                </div>
              </div>
            </div>

            {/* SI Route */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-800">Route B · Full SI (E = Δm·c²)</div>
              <div className="font-mono text-xs text-slate-700 space-y-1.5 tabular-nums">
                <div>
                  1. × {CONSTANTS.u.toExponential(4)} kg/u →{' '}
                  <SciNotation mantissa={deltaMKgSci.mantissa} exponent={deltaMKgSci.exponent} unit="kg" />
                </div>
                <div>
                  2. × c² →{' '}
                  <SciNotation mantissa={qJSci.mantissa} exponent={qJSci.exponent} unit="J" />
                </div>
                <div>
                  3. × 10¹² → <strong>{calc.qSiPicoJoules.toFixed(2)} pJ</strong>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <div className="text-xs text-slate-500">÷ (1.6022 × 10⁻¹³ J/MeV)</div>
                <div className="font-mono text-xl font-semibold text-emerald-700 tabular-nums">
                  {calc.qSiMeV.toFixed(2)} MeV
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible Comparison Card: Decay vs. Fusion */}
          <div className="pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCompareOpen((prev) => !prev)}
              aria-expanded={compareOpen}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left py-2.5 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              <span className="text-sm font-semibold text-slate-800">
                Decay vs. Fusion: Barrier, Spontaneity &amp; Reactor Power
              </span>
              {compareOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              )}
            </button>

            {compareOpen && (
              <div className="mt-3 space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed px-1">
                <p>
                  <strong className="text-slate-900">Why both release energy:</strong> Heavy α-decay
                  (e.g., ²¹⁰Po) and light fusion (D + T) both move nucleons toward higher binding energy
                  per nucleon (closer to the iron-56 peak), so the products have lower total rest mass
                  than the reactants (<span className="font-mono">Δm &gt; 0</span>).
                </p>
                <p>
                  <strong className="text-slate-900">Why α-decay is spontaneous while fusion is not:</strong>{' '}
                  Inside a heavy nucleus, an α-cluster repeatedly strikes the nuclear wall and can escape
                  via quantum tunneling without external heating. In D–T fusion, two positively charged
                  nuclei must first be driven close enough (millions of K / keV kinetic energy) to
                  overcome or tunnel through their mutual electrostatic Coulomb repulsion.
                </p>
                <p>
                  <strong className="text-slate-900">MeV per event ≠ reactor power:</strong> Total power
                  equals <em>energy per reaction × reaction rate</em> (<span className="font-mono">P = Q · R</span>).
                  A single fusion event yields 17.59 MeV (~2.82 pJ), so macroscopic power depends on
                  sustaining huge reaction rates, confinement time, and neutron capture efficiency—not Q
                  alone.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
