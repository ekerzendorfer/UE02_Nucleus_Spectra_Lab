import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Pause, Play, RotateCcw } from 'lucide-react';
import {
  DECAY_PRESETS,
  DecayMode,
  DecayPreset,
  calculateForwardDecay,
  calculateReverseDecay,
  createInitialEnsemble,
  formatTimeValue,
  getPlausibilityBracket,
  stepNucleiEnsemble,
} from '../physics/decay';

interface DecayTabProps {
  unlockedUe02: boolean;
}

const TOTAL_NUCLEI = 200;

export const DecayTab: React.FC<DecayTabProps> = ({ unlockedUe02 }) => {
  // Card 1: Stochastic 200-particle hourglass state
  const [nuclei, setNuclei] = useState<boolean[]>(() => createInitialEnsemble(TOTAL_NUCLEI));
  const [simHalfLives, setSimHalfLives] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Card 2: Exponential curve & Age reversal state
  const [mode, setMode] = useState<DecayMode>('forward');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('co60');
  const [halfLife, setHalfLife] = useState<number>(5.27);
  const [timeUnit, setTimeUnit] = useState<'y' | 'd'>('y');
  const [nuclideName, setNuclideName] = useState<string>('⁶⁰Co');
  const [sliderHalfLives, setSliderHalfLives] = useState<number>(10.0 / 5.27);
  const [sliderRemPct, setSliderRemPct] = useState<number>(60.0);

  const visiblePresets = useMemo(
    () => DECAY_PRESETS.filter((p) => !p.isUe02 || unlockedUe02),
    [unlockedUe02]
  );

  // Auto-play timer for the stochastic hourglass
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSimHalfLives((prev) => {
        if (prev >= 5.0) {
          setIsPlaying(false);
          return prev;
        }
        return Number((prev + 0.25).toFixed(2));
      });
      setNuclei((prev) => stepNucleiEnsemble(prev, 0.25));
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const handleStepHourglass = (delta: number) => {
    setNuclei((prev) => stepNucleiEnsemble(prev, delta));
    setSimHalfLives((prev) => Number((prev + delta).toFixed(2)));
  };

  const handleResetHourglass = () => {
    setIsPlaying(false);
    setNuclei(createInitialEnsemble(TOTAL_NUCLEI));
    setSimHalfLives(0);
  };

  const remainingNuclei = useMemo(() => nuclei.filter(Boolean).length, [nuclei]);
  const theoreticalNuclei = TOTAL_NUCLEI * Math.pow(0.5, simHalfLives);
  const actualPct = (remainingNuclei / TOTAL_NUCLEI) * 100;
  const theoreticalPct = Math.pow(0.5, simHalfLives) * 100;

  const applyPreset = (preset: DecayPreset) => {
    setSelectedPresetId(preset.id);
    setHalfLife(preset.halfLife);
    setTimeUnit(preset.unit);
    setNuclideName(`${preset.massNumber === 60 ? '⁶⁰' : preset.massNumber === 14 ? '¹⁴' : preset.massNumber === 131 ? '¹³¹' : '¹³⁷'}${preset.nuclideSymbol}`);
    setMode(preset.mode);
    if (preset.mode === 'forward' && preset.elapsedTime !== undefined) {
      setSliderHalfLives(preset.elapsedTime / preset.halfLife);
    } else if (preset.mode === 'reverse' && preset.remainingPercent !== undefined) {
      setSliderRemPct(preset.remainingPercent);
    }
  };

  const decayCalc = useMemo(() => {
    if (mode === 'forward') {
      return calculateForwardDecay(sliderHalfLives, halfLife);
    }
    return calculateReverseDecay(sliderRemPct, halfLife);
  }, [mode, sliderHalfLives, sliderRemPct, halfLife]);

  const bracket = useMemo(
    () => getPlausibilityBracket(decayCalc.remainingPercent, halfLife),
    [decayCalc.remainingPercent, halfLife]
  );

  // Build smooth SVG decay curve coordinates (x: 0..4 t1/2, y: 0..100%)
  const svgW = 460;
  const svgH = 230;
  const padL = 46;
  const padR = 44;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const toX = (n: number) => padL + (Math.min(4.2, Math.max(0, n)) / 4) * plotW;
  const toY = (pct: number) => padT + (1 - pct / 100) * plotH;

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const n = (i / 80) * 4;
      const pct = Math.pow(0.5, n) * 100;
      pts.push(`${i === 0 ? 'M' : 'L'} ${toX(n).toFixed(1)} ${toY(pct).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const milestones = [
    { n: 1, pct: 50, label: '50%' },
    { n: 2, pct: 25, label: '25%' },
    { n: 3, pct: 12.5, label: '12.5%' },
    { n: 4, pct: 6.25, label: '6.25%' },
  ];

  const pointN = Math.min(4, decayCalc.halfLivesElapsed);
  const pointX = toX(pointN);
  const pointY = toY(decayCalc.remainingPercent);
  const unitLabel = timeUnit === 'y' ? 'y' : 'd';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Card 1: Interactive 200-Nucleus Particle Hourglass */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              Particle Hourglass (N₀ = 200)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Probabilistic decay per nucleus: p = 1 − 0.5^Δn
            </p>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-sm font-semibold text-indigo-700">{simHalfLives.toFixed(2)} t₁/₂</div>
            <div className="text-xs text-slate-500">elapsed</div>
          </div>
        </div>

        {/* 200-dot grid (20 columns x 10 rows) */}
        <div
          className="rounded-xl bg-slate-50 border border-slate-100 p-3"
          data-testid="hourglass-grid"
          aria-label={`Particle hourglass showing ${remainingNuclei} parent nuclei remaining out of ${TOTAL_NUCLEI}`}
        >
          <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1 sm:gap-1.5">
            {nuclei.map((isParent, idx) => (
              <span
                key={idx}
                className={`aspect-square rounded-full transition-colors duration-150 ${
                  isParent ? 'bg-indigo-600' : 'bg-amber-400/90'
                }`}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" aria-hidden="true" />
              Parent ({remainingNuclei})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" aria-hidden="true" />
              Daughter ({TOTAL_NUCLEI - remainingNuclei})
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => handleStepHourglass(0.5)}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors font-mono whitespace-nowrap"
          >
            +0.5 t₁/₂
          </button>
          <button
            type="button"
            onClick={() => handleStepHourglass(1.0)}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors font-mono whitespace-nowrap"
          >
            +1 t₁/₂
          </button>
          <button
            type="button"
            onClick={handleResetHourglass}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Actual vs Theoretical comparison */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-slate-500">Actual random count</div>
            <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {remainingNuclei} / {TOTAL_NUCLEI}
            </div>
            <div className="text-xs font-mono tabular-nums text-indigo-700">
              {actualPct.toFixed(1)}% remaining
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Theory N₀·(1/2)^(t/t₁/₂)</div>
            <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {theoreticalNuclei.toFixed(1)} / {TOTAL_NUCLEI}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600">
              {theoreticalPct.toFixed(1)}% expected
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Individual nuclei decay randomly, so finite ensembles fluctuate slightly around the smooth
          exponential curve. As N₀ approaches Avogadro-scale samples, relative noise vanishes.
        </p>
      </section>

      {/* Card 2: Exponential Decay Curve & "Estimate First" Bracket */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              Exponential Curve &amp; Estimate-First Bracket
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active nuclide: <strong className="text-slate-800">{nuclideName}</strong> · t₁/₂ ={' '}
              <span className="font-mono tabular-nums">
                {halfLife} {unitLabel}
              </span>
            </p>
          </div>

          {/* Mode switch */}
          <div
            className="inline-flex p-1 bg-slate-100 rounded-xl self-start sm:self-auto"
            role="group"
            aria-label="Decay calculation mode"
          >
            <button
              type="button"
              onClick={() => {
                setMode('forward');
                setSliderHalfLives(Math.min(4, Number(decayCalc.halfLivesElapsed.toFixed(2))));
              }}
              aria-pressed={mode === 'forward'}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'forward'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Forward: find %
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reverse');
                setSliderRemPct(
                  Math.min(95, Math.max(5, Number(decayCalc.remainingPercent.toFixed(1))))
                );
              }}
              aria-pressed={mode === 'reverse'}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'reverse'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Reverse: find age
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Isotope decay presets">
          {visiblePresets.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                aria-pressed={active}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium transition-colors border text-left ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : preset.isUe02
                    ? 'bg-amber-50/70 text-amber-950 border-amber-200 hover:bg-amber-100/70'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Interactive slider */}
        <div className="pt-2">
          {mode === 'forward' ? (
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="decay-halflife-slider" className="text-xs font-semibold text-slate-700">
                  Elapsed half-lives <span className="font-mono">t / t₁/₂</span>
                </label>
                <span className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                  {decayCalc.halfLivesElapsed.toFixed(2)} t₁/₂ (t ={' '}
                  {formatTimeValue(decayCalc.elapsedTime, halfLife)} {unitLabel})
                </span>
              </div>
              <input
                id="decay-halflife-slider"
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={Math.min(4, sliderHalfLives)}
                onChange={(e) => {
                  setSelectedPresetId('custom');
                  setSliderHalfLives(parseFloat(e.target.value));
                }}
                className="w-full lab-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>0 t₁/₂</span>
                <span>1 t₁/₂</span>
                <span>2 t₁/₂</span>
                <span>3 t₁/₂</span>
                <span>4 t₁/₂</span>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="decay-percent-slider" className="text-xs font-semibold text-slate-700">
                  Measured remaining activity <span className="font-mono">A(t) / A₀</span>
                </label>
                <span className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                  {decayCalc.remainingPercent.toFixed(1)}% remaining
                </span>
              </div>
              <input
                id="decay-percent-slider"
                type="range"
                min={5}
                max={95}
                step={0.1}
                value={sliderRemPct}
                onChange={(e) => {
                  setSelectedPresetId('custom');
                  setSliderRemPct(parseFloat(e.target.value));
                }}
                className="w-full lab-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>5%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>95%</span>
              </div>
            </div>
          )}
        </div>

        {/* SVG Decay Curve */}
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2 overflow-hidden">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto block"
            role="img"
            aria-label={`Exponential decay curve showing ${decayCalc.remainingPercent.toFixed(1)}% remaining at ${decayCalc.halfLivesElapsed.toFixed(2)} half-lives`}
          >
            {/* Horizontal grid lines */}
            {[100, 50, 25, 0].map((pct) => (
              <g key={pct}>
                <line
                  x1={padL}
                  y1={toY(pct)}
                  x2={svgW - padR}
                  y2={toY(pct)}
                  stroke={pct === 0 ? '#94a3b8' : '#e2e8f0'}
                  strokeWidth={pct === 0 ? 1.2 : 1}
                />
                <text
                  x={padL - 8}
                  y={toY(pct) + 4}
                  textAnchor="end"
                  fontSize="10.5"
                  fill="#64748b"
                  fontFamily="IBM Plex Mono"
                >
                  {pct}%
                </text>
              </g>
            ))}

            {/* Vertical grid lines for 0..4 t1/2 */}
            {[0, 1, 2, 3, 4].map((n) => (
              <g key={n}>
                <line
                  x1={toX(n)}
                  y1={padT}
                  x2={toX(n)}
                  y2={svgH - padB}
                  stroke={n === 0 ? '#94a3b8' : '#e2e8f0'}
                  strokeWidth={n === 0 ? 1.2 : 1}
                />
                <text
                  x={toX(n)}
                  y={svgH - 12}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#64748b"
                  fontFamily="IBM Plex Mono"
                >
                  {n} t₁/₂
                </text>
              </g>
            ))}

            {/* Shaded plausibility bracket band */}
            {!bracket.exactMilestone && bracket.highHalfLives <= 4 && (
              <rect
                x={toX(bracket.lowHalfLives)}
                y={padT}
                width={toX(bracket.highHalfLives) - toX(bracket.lowHalfLives)}
                height={plotH}
                fill="#4f46e5"
                opacity="0.07"
              />
            )}

            {/* Theoretical exponential curve */}
            <path d={curvePath} fill="none" stroke="#4f46e5" strokeWidth="2.5" />

            {/* Milestone markers */}
            {milestones.map((m) => (
              <g key={m.n}>
                <circle
                  cx={toX(m.n)}
                  cy={toY(m.pct)}
                  r="4"
                  fill="#ffffff"
                  stroke="#64748b"
                  strokeWidth="1.8"
                />
                <text
                  x={m.n === 4 ? toX(m.n) - 4 : toX(m.n) + 6}
                  y={m.n === 4 ? toY(m.pct) - 10 : toY(m.pct) - 6}
                  textAnchor={m.n === 4 ? 'middle' : 'start'}
                  fontSize="10"
                  fill="#475569"
                  fontFamily="IBM Plex Mono"
                >
                  {m.label}
                </text>
              </g>
            ))}

            {/* Active state crosshairs & marker */}
            <line
              x1={padL}
              y1={pointY}
              x2={pointX}
              y2={pointY}
              stroke="#d97706"
              strokeWidth="1.4"
              strokeDasharray="4 3"
            />
            <line
              x1={pointX}
              y1={pointY}
              x2={pointX}
              y2={svgH - padB}
              stroke="#d97706"
              strokeWidth="1.4"
              strokeDasharray="4 3"
            />
            <circle cx={pointX} cy={pointY} r="6" fill="#d97706" stroke="#ffffff" strokeWidth="2" />
          </svg>
        </div>

        {/* Live numerical readout strip */}
        <div className="grid grid-cols-3 gap-3 pt-1">
          <div>
            <div className="text-xs text-slate-500">Half-lives (t/t₁/₂)</div>
            <div className="font-mono text-base sm:text-lg font-semibold text-slate-900 tabular-nums">
              {decayCalc.halfLivesElapsed.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Remaining A(t)/A₀</div>
            <div className="font-mono text-base sm:text-lg font-semibold text-indigo-700 tabular-nums">
              {decayCalc.remainingPercent.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Elapsed time t</div>
            <div className="font-mono text-base sm:text-lg font-semibold text-slate-900 tabular-nums">
              {formatTimeValue(decayCalc.elapsedTime, halfLife)} {unitLabel}
            </div>
          </div>
        </div>

        {/* Plausibility Bracket Banner */}
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs sm:text-sm text-indigo-950">
          <div className="font-semibold text-indigo-900">Estimate-First Plausibility Bracket</div>
          <p className="mt-1 leading-relaxed">
            {bracket.exactMilestone ? (
              <>
                <span className="font-mono font-semibold">{decayCalc.remainingPercent.toFixed(1)}%</span>{' '}
                sits right on milestone{' '}
                <span className="font-mono font-semibold">{bracket.lowHalfLives} t₁/₂</span> → age equals{' '}
                <span className="font-mono font-semibold">
                  {formatTimeValue(bracket.lowTime, halfLife)} {unitLabel}
                </span>
                .
              </>
            ) : (
              <>
                <span className="font-mono font-semibold">{decayCalc.remainingPercent.toFixed(1)}%</span>{' '}
                lies between{' '}
                <span className="font-mono font-semibold">
                  {bracket.highPercent.toFixed(1).replace(/\.0$/, '')}% ({bracket.lowHalfLives} t₁/₂)
                </span>{' '}
                and{' '}
                <span className="font-mono font-semibold">
                  {bracket.lowPercent.toFixed(1).replace(/\.0$/, '')}% ({bracket.highHalfLives} t₁/₂)
                </span>{' '}
                → age MUST lie between{' '}
                <span className="font-mono font-semibold">
                  {formatTimeValue(bracket.lowTime, halfLife)}
                </span>{' '}
                and{' '}
                <span className="font-mono font-semibold">
                  {formatTimeValue(bracket.highTime, halfLife)} {unitLabel}
                </span>
                !
              </>
            )}
          </p>
        </div>

        {/* Step-by-step Logarithm Formula Card for Reverse Mode */}
        {mode === 'reverse' && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="text-xs font-semibold text-slate-800">
              Step-by-Step Reverse Age Formula
            </div>
            <div className="font-mono text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 tabular-nums text-slate-800 overflow-x-auto">
              <div>t = (t₁/₂ / ln 2) · ln(A₀ / Aₜ)</div>
              <div>
                t = ({halfLife} {unitLabel} / 0.6931) · ln(100 / {decayCalc.remainingPercent.toFixed(1)})
              </div>
              <div className="font-semibold text-slate-950">
                t = {formatTimeValue(decayCalc.elapsedTime, halfLife)} {unitLabel}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/75 p-3 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold">Calculator pitfall:</span> Use natural log{' '}
                <span className="font-mono font-semibold">ln</span>, NOT{' '}
                <span className="font-mono font-semibold">log₁₀</span>, and divide by{' '}
                <span className="font-mono">ln 2</span> (≈ 0.693), do not multiply! (Pressing{' '}
                <span className="font-mono">log₁₀</span> here would give{' '}
                <span className="font-mono font-semibold">
                  {formatTimeValue(decayCalc.wrongLog10Age, halfLife)} {unitLabel}
                </span>
                , which fails the plausibility bracket immediately.)
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
