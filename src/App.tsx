import React, { useState } from 'react';
import {
  Activity,
  Compass,
  GraduationCap,
  Hourglass,
  Lock,
  Scale,
  Unlock,
} from 'lucide-react';
import { SpectraTab } from './components/SpectraTab';
import { DecayTab } from './components/DecayTab';
import { ChartTab } from './components/ChartTab';
import { MassQTab } from './components/MassQTab';
import { CoachTab } from './components/CoachTab';

type TabId = 'spectra' | 'decay' | 'chart' | 'mass-q' | 'coach';

interface TabConfig {
  id: TabId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const TABS: TabConfig[] = [
  { id: 'spectra', label: 'Spectra', icon: Activity },
  { id: 'decay', label: 'Decay', icon: Hourglass },
  { id: 'chart', label: 'Chart', icon: Compass },
  { id: 'mass-q', label: 'Mass/Q', icon: Scale },
  { id: 'coach', label: 'Coach', icon: GraduationCap },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('spectra');
  const [unlockedUe02, setUnlockedUe02] = useState<boolean>(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Slate-900 Academic Header */}
      <header className="bg-slate-900 text-slate-50 border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="min-w-0 flex items-center">
            <h1 className="text-[12.5px] sm:text-base font-semibold tracking-tight text-white whitespace-nowrap">
              PCII_Nucleus_Spectra_Lab
            </h1>
          </div>

          <nav
            aria-label="Course navigation"
            className="flex items-center gap-2.5 sm:gap-6 text-[11.5px] sm:text-sm font-medium text-slate-300 shrink-0"
          >
            <a
              href="index.html"
              className="hover:text-white transition-colors underline-offset-4 hover:underline whitespace-nowrap shrink-0 py-2"
            >
              ← Course Hub
            </a>
            <a
              href="unit02_nucleus_spectra.html"
              className="hover:text-white transition-colors underline-offset-4 hover:underline whitespace-nowrap shrink-0 py-2"
            >
              UE 02 Sheet
            </a>
          </nav>
        </div>
      </header>

      {/* Workspace Strip: Unit context, Desktop Tab Bar & Anti-Spoiler Toggle */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Desktop 5-Tab Bar (hidden on mobile where fixed bottom tab bar is used) */}
          <div
            role="tablist"
            aria-label="Laboratory modules"
            className="hidden md:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile compact unit label */}
          <div className="md:hidden text-xs text-slate-500">
            UE 02 · The Nucleus &amp; Atomic Spectra · FH IMC Krems
          </div>

          {/* Subtle Anti-Spoiler Toggle Switch */}
          <div className="flex items-center justify-between md:justify-end gap-3">
            <span
              id="ue02-toggle-label"
              className="text-xs sm:text-sm text-slate-700 flex items-center gap-1.5"
            >
              {unlockedUe02 ? (
                <Unlock className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              )}
              <span>Unlock UE 02 presets (after paper work)</span>
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={unlockedUe02}
              aria-labelledby="ue02-toggle-label"
              onClick={() => setUnlockedUe02((prev) => !prev)}
              className="min-h-[44px] min-w-[52px] inline-flex items-center justify-end shrink-0 focus-visible:outline-none"
            >
              <span
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  unlockedUe02 ? 'bg-amber-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    unlockedUe02 ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12">
        <div role="tabpanel" aria-label={TABS.find((t) => t.id === activeTab)?.label}>
          {activeTab === 'spectra' && <SpectraTab unlockedUe02={unlockedUe02} />}
          {activeTab === 'decay' && <DecayTab unlockedUe02={unlockedUe02} />}
          {activeTab === 'chart' && <ChartTab />}
          {activeTab === 'mass-q' && <MassQTab unlockedUe02={unlockedUe02} />}
          {activeTab === 'coach' && <CoachTab />}
        </div>
      </main>

      {/* Quiet Academic Reference Footer (Desktop & Mobile above bottom bar) */}
      <footer className="border-t border-slate-200 bg-white pb-20 md:pb-6 pt-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-slate-700">
              UE 02 – The Nucleus and Atomic Spectra
            </span>
            <span aria-hidden="true">·</span>
            <span>Physical Chemistry II · FH IMC Krems (Bachelor Applied Chemistry)</span>
          </div>
          <div className="font-mono tabular-nums text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
            <span>c = 2.99792458×10⁸ m s⁻¹</span>
            <span>h = 6.62607015×10⁻³⁴ J s</span>
            <span>1 eV = 1.602176634×10⁻¹⁹ J</span>
            <span>1 u = 1.66053907×10⁻²⁷ kg = 931.4941 MeV/c²</span>
            <span>R̃_H = 1.09678×10⁷ m⁻¹</span>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (5 equal destinations, 64px height <= 8% viewport) */}
      <nav
        aria-label="Mobile laboratory modules"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={`mobile-${tab.id}`}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-indigo-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} aria-hidden="true" />
              <span className="text-[11px] leading-none whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
