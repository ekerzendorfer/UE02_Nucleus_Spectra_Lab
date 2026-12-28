import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import {
  ChartAxisMode,
  DecayStep,
  DecayType,
  Nuclide,
  STARTING_NUCLIDES,
  applyNuclearDecay,
  getNucleonQuarks,
  verifyConservation,
} from '../physics/nuclide';
import { NuclideNotation } from './NuclideLabel';

export const ChartTab: React.FC = () => {
  const [axisMode, setAxisMode] = useState<ChartAxisMode>('N-vs-Z');
  const [startIdx, setStartIdx] = useState<number>(0);
  const [steps, setSteps] = useState<DecayStep[]>([]);
  const [quarkDecayed, setQuarkDecayed] = useState<boolean>(false);

  const startNuclide = STARTING_NUCLIDES[startIdx];
  const currentNuclide: Nuclide = steps.length > 0 ? steps[steps.length - 1].to : startNuclide;
  const lastStep = steps.length > 0 ? steps[steps.length - 1] : null;
  const conservation = useMemo(() => (lastStep ? verifyConservation(lastStep) : null), [lastStep]);

  const handleSelectStart = (idx: number) => {
    setStartIdx(idx);
    setSteps([]);
  };

  const handleEmit = (type: DecayType) => {
    // Prevent stepping outside defined heavy-element chart range (Z: 80..96)
    if (type === 'alpha' && currentNuclide.Z <= 82) return;
    if (type === 'beta-minus' && currentNuclide.Z >= 95) return;
    if (steps.length >= 6) return;
    const step = applyNuclearDecay(currentNuclide, type);
    setSteps((prev) => [...prev, step]);
  };

  const handleResetChain = () => {
    setSteps([]);
  };

  // Compute dynamic SVG grid bounds around the trajectory so it's always crisp & centered
  const trajectoryNodes = useMemo(() => {
    const nodes: Nuclide[] = [startNuclide, ...steps.map((s) => s.to)];
    return nodes;
  }, [startNuclide, steps]);

  const gridBounds = useMemo(() => {
    const zVals = trajectoryNodes.map((n) => n.Z);
    const yVals = trajectoryNodes.map((n) => (axisMode === 'N-vs-Z' ? n.N : n.A));
    const minZ = Math.min(...zVals) - 2;
    const maxZ = Math.max(...zVals) + 2;
    const spanZ = Math.max(6, maxZ - minZ);
    const zStart = Math.round((minZ + maxZ - spanZ) / 2);
    const zEnd = zStart + spanZ;

    const minY = Math.min(...yVals) - 3;
    const maxY = Math.max(...yVals) + 2;
    const spanY = Math.max(7, maxY - minY);
    const yStart = Math.round((minY + maxY - spanY) / 2);
    const yEnd = yStart + spanY;

    return { zStart, zEnd, yStart, yEnd };
  }, [trajectoryNodes, axisMode]);

  const svgW = 460;
  const svgH = 290;
  const padL = 56;
  const padR = 24;
  const padT = 22;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const mapX = (z: number) =>
    padL + ((z - gridBounds.zStart) / (gridBounds.zEnd - gridBounds.zStart)) * plotW;
  const mapY = (val: number) =>
    padT + (1 - (val - gridBounds.yStart) / (gridBounds.yEnd - gridBounds.yStart)) * plotH;

  const yOf = (n: Nuclide) => (axisMode === 'N-vs-Z' ? n.N : n.A);

  const zTicks = useMemo(() => {
    const arr: number[] = [];
    for (let z = gridBounds.zStart; z <= gridBounds.zEnd; z++) arr.push(z);
    return arr;
  }, [gridBounds]);

  const yTicks = useMemo(() => {
    const arr: number[] = [];
    const step = gridBounds.yEnd - gridBounds.yStart > 10 ? 2 : 1;
    for (let y = gridBounds.yStart; y <= gridBounds.yEnd; y += step) arr.push(y);
    return arr;
  }, [gridBounds]);

  const nucleon = useMemo(() => getNucleonQuarks(quarkDecayed), [quarkDecayed]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left/Main: Nuclide Chart Axis Switcher (C1) */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              Nuclide Chart Axis Switcher
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare how α and β⁻ decay vectors tilt when swapping vertical axes.
            </p>
          </div>

          {/* Prominent Axis Switcher */}
          <div
            className="inline-flex p-1 bg-slate-100 rounded-xl self-start sm:self-auto"
            role="group"
            aria-label="Nuclide chart vertical axis"
          >
            <button
              type="button"
              onClick={() => setAxisMode('N-vs-Z')}
              aria-pressed={axisMode === 'N-vs-Z'}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                axisMode === 'N-vs-Z'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              N vs. Z (Exam)
            </button>
            <button
              type="button"
              onClick={() => setAxisMode('A-vs-Z')}
              aria-pressed={axisMode === 'A-vs-Z'}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                axisMode === 'A-vs-Z'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              A vs. Z (Alt)
            </button>
          </div>
        </div>

        {/* Starting nuclide selector + Step buttons */}
        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Starting nuclide">
            <span className="text-xs font-medium text-slate-500 mr-1">Start nuclide:</span>
            {STARTING_NUCLIDES.map((nuc, idx) => {
              const active = idx === startIdx;
              return (
                <button
                  key={`${nuc.A}-${nuc.symbol}`}
                  type="button"
                  onClick={() => handleSelectStart(idx)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-sm border transition-colors duration-150 ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <NuclideNotation
                    massNumber={nuc.A}
                    atomicNumber={nuc.Z}
                    symbol={nuc.symbol}
                    className={active ? '[&_span]:text-indigo-100' : ''}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleEmit('alpha')}
              disabled={steps.length >= 6 || currentNuclide.Z <= 82}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-40 transition-colors duration-150 whitespace-nowrap"
            >
              Emit α (⁴₂He)
            </button>
            <button
              type="button"
              onClick={() => handleEmit('beta-minus')}
              disabled={steps.length >= 6 || currentNuclide.Z >= 95}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-40 transition-colors duration-150 whitespace-nowrap"
            >
              Emit β⁻ (⁰₋₁e + ν̄ₑ)
            </button>
            <button
              type="button"
              onClick={handleResetChain}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Chain
            </button>
          </div>
        </div>

        {/* SVG Nuclide Mini-Grid */}
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2 overflow-hidden">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto block"
            role="img"
            aria-label={`Nuclide chart plotting ${axisMode === 'N-vs-Z' ? 'neutron number N versus proton number Z' : 'mass number A versus proton number Z'} currently at ${currentNuclide.A}-${currentNuclide.symbol}`}
          >
            <defs>
              <marker
                id="alpha-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#d97706" />
              </marker>
              <marker
                id="beta-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#e11d48" />
              </marker>
            </defs>

            {/* Grid lines */}
            {zTicks.map((z) => (
              <g key={`z-${z}`}>
                <line
                  x1={mapX(z)}
                  y1={padT}
                  x2={mapX(z)}
                  y2={svgH - padB}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={mapX(z)}
                  y={svgH - padB + 16}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#64748b"
                  fontFamily="IBM Plex Mono"
                >
                  {z}
                </text>
              </g>
            ))}

            {yTicks.map((yVal) => (
              <g key={`y-${yVal}`}>
                <line
                  x1={padL}
                  y1={mapY(yVal)}
                  x2={svgW - padR}
                  y2={mapY(yVal)}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padL - 10}
                  y={mapY(yVal) + 4}
                  textAnchor="end"
                  fontSize="10.5"
                  fill="#64748b"
                  fontFamily="IBM Plex Mono"
                >
                  {yVal}
                </text>
              </g>
            ))}

            {/* Axis Titles */}
            <text
              x={padL + plotW / 2}
              y={svgH - 6}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fill="#334155"
            >
              Proton number Z
            </text>
            <text
              x={16}
              y={padT + plotH / 2}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fill="#334155"
              transform={`rotate(-90 16 ${padT + plotH / 2})`}
            >
              {axisMode === 'N-vs-Z' ? 'Neutron number N = A − Z' : 'Mass number A = Z + N'}
            </text>

            {/* Trajectory vectors */}
            {steps.map((s, idx) => {
              const x1 = mapX(s.from.Z);
              const y1 = mapY(yOf(s.from));
              const x2 = mapX(s.to.Z);
              const y2 = mapY(yOf(s.to));
              const isAlpha = s.type === 'alpha';
              // Shorten endpoint slightly so arrowhead meets circle edge cleanly
              const dx = x2 - x1;
              const dy = y2 - y1;
              const len = Math.hypot(dx, dy) || 1;
              const ex = x2 - (dx / len) * 14;
              const ey = y2 - (dy / len) * 14;
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;

              return (
                <g key={idx}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={ex}
                    y2={ey}
                    stroke={isAlpha ? '#d97706' : '#e11d48'}
                    strokeWidth="2.8"
                    markerEnd={isAlpha ? 'url(#alpha-arrow)' : 'url(#beta-arrow)'}
                  />
                  <text
                    x={midX + (isAlpha ? -10 : 6)}
                    y={midY + (isAlpha ? -6 : -8)}
                    fontSize="11"
                    fontWeight="600"
                    fill={isAlpha ? '#b45309' : '#be123c'}
                    fontFamily="IBM Plex Mono"
                  >
                    {isAlpha ? 'α' : 'β⁻'}
                  </text>
                </g>
              );
            })}

            {/* Nuclide Nodes */}
            {trajectoryNodes.map((nuc, idx) => {
              const cx = mapX(nuc.Z);
              const cy = mapY(yOf(nuc));
              const isCurrent = idx === trajectoryNodes.length - 1;
              const nextStep = steps[idx];
              // Place label to the left if an outgoing beta-minus arrow moves right from this node
              const placeLeft = nextStep?.type === 'beta-minus';
              const offsetX = isCurrent ? 15 : 11;
              return (
                <g key={`${idx}-${nuc.Z}-${nuc.A}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isCurrent ? 11 : 7}
                    fill={isCurrent ? '#4f46e5' : '#ffffff'}
                    stroke={isCurrent ? '#312e81' : '#64748b'}
                    strokeWidth={isCurrent ? 2.5 : 1.8}
                  />
                  <text
                    x={placeLeft ? cx - offsetX : cx + offsetX}
                    y={cy + 4}
                    textAnchor={placeLeft ? 'end' : 'start'}
                    fontSize={isCurrent ? '12' : '10.5'}
                    fontWeight={isCurrent ? 700 : 500}
                    fill={isCurrent ? '#0f172a' : '#475569'}
                    fontFamily="IBM Plex Mono"
                  >
                    {nuc.A}
                    {nuc.symbol}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Axis direction callout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-amber-950">
            <div className="font-semibold text-amber-900">α-decay vector (ΔZ = −2, ΔN = −2, ΔA = −4)</div>
            <p className="mt-1 leading-relaxed">
              {axisMode === 'N-vs-Z'
                ? 'On N vs. Z: moves 2 left and 2 down (slope +1 diagonal down-left).'
                : 'On A vs. Z: moves 2 left and 4 down (twice as steep: slope +2 down-left!).'}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-rose-950">
            <div className="font-semibold text-rose-900">β⁻-decay vector (ΔZ = +1, ΔN = −1, ΔA = 0)</div>
            <p className="mt-1 leading-relaxed">
              {axisMode === 'N-vs-Z'
                ? 'On N vs. Z (Exam Chart): diagonal down-right (1 right, 1 down).'
                : 'On A vs. Z: flat horizontal right (A stays constant, ΔA = 0!).'}
            </p>
          </div>
        </div>

        {/* Conservation Verification Strip */}
        <div className="pt-4 border-t border-slate-100">
          {lastStep && conservation ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs sm:text-sm text-emerald-950">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="font-mono">
                  <NuclideNotation
                    massNumber={lastStep.from.A}
                    atomicNumber={lastStep.from.Z}
                    symbol={lastStep.from.symbol}
                  />{' '}
                  →{' '}
                  <NuclideNotation
                    massNumber={lastStep.to.A}
                    atomicNumber={lastStep.to.Z}
                    symbol={lastStep.to.symbol}
                  />{' '}
                  + {lastStep.type === 'alpha' ? '⁴₂He' : '⁰₋₁e + ν̄ₑ'}
                </span>
              </div>
              <div className="font-mono tabular-nums text-xs text-emerald-900">
                ∑A: {conservation.aBefore} = {lastStep.to.A} + {conservation.emittedA} · ∑Z:{' '}
                {conservation.zBefore} = {lastStep.to.Z} + ({conservation.emittedZ})
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Current nucleus:{' '}
              <NuclideNotation
                massNumber={currentNuclide.A}
                atomicNumber={currentNuclide.Z}
                symbol={currentNuclide.symbol}
                className="text-slate-900 mx-1"
              />{' '}
              (Z = {currentNuclide.Z}, N = {currentNuclide.N}, A = {currentNuclide.A}). Tap{' '}
              <strong>Emit α</strong> or <strong>Emit β⁻</strong> to plot steps and verify ∑A and ∑Z
              conservation.
            </div>
          )}
        </div>
      </section>

      {/* Right: Interactive Quark Transition Card (C2) */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-900">
            Inside β⁻ Decay: Quark Flavor Flip
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            One down quark flips to an up quark via the weak interaction (W⁻ boson), conserving electric
            charge.
          </p>
        </div>

        {/* Visual Nucleon SVG */}
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
          <svg
            viewBox="0 0 360 205"
            className="w-full h-auto block"
            role="img"
            aria-label={
              quarkDecayed
                ? 'Proton composed of two up quarks and one down quark, with emitted electron and electron antineutrino'
                : 'Neutron composed of one up quark and two down quarks before beta-minus decay'
            }
          >
            {/* Nucleon shell */}
            <circle
              cx="118"
              cy="102"
              r="76"
              fill={quarkDecayed ? '#eef2ff' : '#f1f5f9'}
              stroke={quarkDecayed ? '#4f46e5' : '#64748b'}
              strokeWidth="2.5"
              className="transition-colors duration-300"
            />
            <text
              x="118"
              y="196"
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="600"
              fill="#0f172a"
            >
              {nucleon.nucleonName} · Q = {nucleon.nucleonCharge > 0 ? '+1' : '0'}
            </text>

            {/* 3 Quark Spheres */}
            {/* Top quark: always u (+2/3) */}
            <g transform="translate(118, 64)">
              <circle r="22" fill="#4f46e5" />
              <text y="-2" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff" fontFamily="IBM Plex Mono">
                u
              </text>
              <text y="12" textAnchor="middle" fontSize="9.5" fill="#e0e7ff" fontFamily="IBM Plex Mono">
                +2/3
              </text>
            </g>

            {/* Bottom-left quark: always d (-1/3) */}
            <g transform="translate(82, 124)">
              <circle r="22" fill="#0f766e" />
              <text y="-2" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff" fontFamily="IBM Plex Mono">
                d
              </text>
              <text y="12" textAnchor="middle" fontSize="9.5" fill="#ccfbf1" fontFamily="IBM Plex Mono">
                −1/3
              </text>
            </g>

            {/* Bottom-right quark: flips d -> u */}
            <g transform="translate(154, 124)">
              <circle
                r="22"
                fill={quarkDecayed ? '#4f46e5' : '#0f766e'}
                stroke={quarkDecayed ? '#e11d48' : 'none'}
                strokeWidth={quarkDecayed ? 3 : 0}
                className="transition-all duration-300"
              />
              <text y="-2" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff" fontFamily="IBM Plex Mono">
                {quarkDecayed ? 'u' : 'd'}
              </text>
              <text y="12" textAnchor="middle" fontSize="9.5" fill="#ffffff" fontFamily="IBM Plex Mono">
                {quarkDecayed ? '+2/3' : '−1/3'}
              </text>
            </g>

            {/* Emitted W- -> e- + antineutrino */}
            <g
              className="transition-opacity duration-300"
              style={{ opacity: quarkDecayed ? 1 : 0.16 }}
            >
              {/* Wavy W- boson */}
              <path
                d="M 180 122 Q 194 112 206 122 T 232 122"
                fill="none"
                stroke="#e11d48"
                strokeWidth="2.4"
                strokeDasharray="3 2"
              />
              <text
                x="206"
                y="108"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#be123c"
                fontFamily="IBM Plex Mono"
              >
                W⁻
              </text>

              {/* Branch to e- */}
              <line x1="232" y1="122" x2="274" y2="82" stroke="#e11d48" strokeWidth="2.2" />
              <circle cx="294" cy="70" r="20" fill="#e11d48" />
              <text x="294" y="68" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff" fontFamily="IBM Plex Mono">
                e⁻
              </text>
              <text x="294" y="81" textAnchor="middle" fontSize="9" fill="#ffe4e6" fontFamily="IBM Plex Mono">
                −1
              </text>

              {/* Branch to antineutrino */}
              <line x1="232" y1="122" x2="274" y2="152" stroke="#64748b" strokeWidth="2" />
              <circle cx="294" cy="158" r="20" fill="#475569" />
              <text x="294" y="156" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff" fontFamily="IBM Plex Mono">
                ν̄ₑ
              </text>
              <text x="294" y="169" textAnchor="middle" fontSize="9" fill="#e2e8f0" fontFamily="IBM Plex Mono">
                0
              </text>
            </g>
          </svg>
        </div>

        {/* Trigger Button */}
        <button
          type="button"
          onClick={() => setQuarkDecayed((prev) => !prev)}
          className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            quarkDecayed
              ? 'bg-slate-900 text-white hover:bg-slate-800'
              : 'bg-rose-600 text-white hover:bg-rose-700'
          }`}
        >
          {quarkDecayed ? 'Reset to Neutron (udd)' : 'Trigger β⁻ Decay (n → p)'}
        </button>

        {/* Live Electric Charge Sum */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="text-xs font-semibold text-slate-700">Live Electric-Charge Conservation</div>
          <div className="font-mono text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl p-3.5 tabular-nums text-slate-800 space-y-1.5">
            <div className={!quarkDecayed ? 'font-semibold text-indigo-700' : 'text-slate-500'}>
              Before (n): (+2/3) + (−1/3) + (−1/3) = <strong>0</strong>
            </div>
            <div className={quarkDecayed ? 'font-semibold text-emerald-700' : 'text-slate-400'}>
              After (p + e⁻ + ν̄ₑ): [(+2/3) + (+2/3) + (−1/3)] + (−1) + 0 = (+1) + (−1) = <strong>0</strong>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            The electron is NOT sitting inside the nucleus beforehand—it is created at the moment a{' '}
            <span className="font-mono">d</span> quark converts to a <span className="font-mono">u</span>{' '}
            quark, accompanied by an electron antineutrino (<span className="font-mono">ν̄ₑ</span>) to
            conserve lepton number and momentum.
          </p>
        </div>
      </section>
    </div>
  );
};
