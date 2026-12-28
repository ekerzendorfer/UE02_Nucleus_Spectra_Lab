import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTransition,
  calculateWavelengthRatio,
  deduceRydbergFromWavelength,
  rydbergFactorFraction,
} from './spectra';
import {
  calculateForwardDecay,
  calculateReverseDecay,
  createInitialEnsemble,
  getPlausibilityBracket,
  stepNucleiEnsemble,
} from './decay';
import { applyNuclearDecay, getNucleonQuarks, makeNuclide, verifyConservation } from './nuclide';
import { calculateMassQ, MASS_Q_PRESETS } from './massQ';

test('Spectra checkpoints: H-alpha (3->2), H-beta (4->2), H-gamma (5->2)', () => {
  const hAlpha = calculateTransition(3, 2);
  assert.equal(hAlpha.factor.text, '5/36');
  assert.equal(hAlpha.direction, 'emission');
  assert.equal(Number(hAlpha.wavelengthNm.toFixed(1)), 656.5);
  assert.equal(Number((hAlpha.wavenumberM / 1e6).toFixed(3)), 1.523);
  assert.equal(Number(hAlpha.energyEv.toFixed(2)), 1.89);

  const hBeta = calculateTransition(4, 2);
  assert.equal(hBeta.factor.text, '3/16');
  assert.equal(hBeta.region, 'Visible');

  const hGamma = calculateTransition(5, 2);
  assert.equal(hGamma.factor.text, '21/100');
  assert.equal(Number(hGamma.wavelengthNm.toFixed(1)), 434.2);
  assert.equal(Number(hGamma.energyEv.toFixed(2)), 2.86);

  const deduced = deduceRydbergFromWavelength(434, 5, 2);
  assert.equal(deduced.rounded3SigFigs, 1.1e7);

  const ratio = calculateWavelengthRatio({ ni: 3, nf: 2 }, { ni: 5, nf: 2 });
  assert.equal(Number(ratio.exactRatio.toFixed(3)), 1.512);

  // Absorption direction check
  const absorption = calculateTransition(2, 4);
  assert.equal(absorption.direction, 'absorption');
  assert.equal(rydbergFactorFraction(2, 4).text, '3/16');
});

test('Decay checkpoints: 60Co, 14C, 131I (R2), 137Cs (H1) and stochastic ensemble', () => {
  // 60Co: t1/2 = 5.27 y, t = 10.0 y -> 1.90 half-lives, 26.8%
  const co60 = calculateForwardDecay(10.0 / 5.27, 5.27);
  assert.equal(Number(co60.halfLivesElapsed.toFixed(2)), 1.9);
  assert.equal(Number(co60.remainingPercent.toFixed(1)), 26.8);

  // 14C: t1/2 = 5730 y, 60.0% rem -> 4223 y
  const c14 = calculateReverseDecay(60.0, 5730);
  assert.equal(Math.round(c14.elapsedTime), 4223);

  // 131I (R2): t1/2 = 8.0 d, t = 20 d -> 2.50 half-lives, 17.7%
  const i131 = calculateForwardDecay(20 / 8.0, 8.0);
  assert.equal(Number(i131.halfLivesElapsed.toFixed(2)), 2.5);
  assert.equal(Number(i131.remainingPercent.toFixed(1)), 17.7);

  // 137Cs (H1): t1/2 = 30.2 y, 35.2% rem -> 45.5 y
  const cs137 = calculateReverseDecay(35.2, 30.2);
  assert.equal(Number(cs137.elapsedTime.toFixed(1)), 45.5);
  assert.equal(Number(cs137.wrongLog10Age.toFixed(1)), 19.8);

  const bracket = getPlausibilityBracket(35.2, 30.2);
  assert.equal(bracket.lowHalfLives, 1);
  assert.equal(bracket.highHalfLives, 2);
  assert.equal(Number(bracket.lowTime.toFixed(1)), 30.2);
  assert.equal(Number(bracket.highTime.toFixed(1)), 60.4);

  // Deterministic stochastic step check
  const ensemble = createInitialEnsemble(200);
  let call = 0;
  const alternatingRng = () => (call++ % 2 === 0 ? 0.25 : 0.75);
  const afterOneHalfLife = stepNucleiEnsemble(ensemble, 1, alternatingRng);
  const remainingCount = afterOneHalfLife.filter(Boolean).length;
  assert.equal(remainingCount, 100);
});

test('Nuclide chart steps, conservation checks, and quark beta-minus charge balance', () => {
  const u238 = makeNuclide(92, 238);
  const alphaStep = applyNuclearDecay(u238, 'alpha');
  assert.equal(alphaStep.to.Z, 90);
  assert.equal(alphaStep.to.A, 234);
  assert.equal(alphaStep.to.N, 144);
  assert.equal(alphaStep.to.symbol, 'Th');
  assert.equal(verifyConservation(alphaStep).conserved, true);

  const betaStep = applyNuclearDecay(alphaStep.to, 'beta-minus');
  assert.equal(betaStep.to.Z, 91);
  assert.equal(betaStep.to.A, 234);
  assert.equal(betaStep.to.N, 143);
  assert.equal(betaStep.to.symbol, 'Pa');
  assert.equal(verifyConservation(betaStep).conserved, true);

  const neutron = getNucleonQuarks(false);
  const proton = getNucleonQuarks(true);
  assert.equal(neutron.totalCharge, 0);
  assert.equal(proton.nucleonCharge, 1);
  assert.equal(proton.emittedCharge, -1);
  assert.equal(proton.totalCharge, 0);
});

test('Mass/Q checkpoints: 238U alpha, 210Po alpha (G1), D-T fusion (R1)', () => {
  const u238 = calculateMassQ(MASS_Q_PRESETS.find((p) => p.id === 'u238-alpha')!);
  assert.equal(Number(u238.deltaMU.toFixed(5)), 0.00459);
  assert.equal(Number(u238.qShortcutMeV.toFixed(2)), 4.28);
  assert.equal(Number(u238.lightEnergyMeV.toFixed(2)), 4.2);
  assert.equal(Number(u238.heavyEnergyMeV.toFixed(2)), 0.07);

  const po210 = calculateMassQ(MASS_Q_PRESETS.find((p) => p.id === 'po210-alpha')!);
  assert.equal(Number(po210.deltaMU.toFixed(5)), 0.00581);
  assert.equal(Number(po210.qShortcutMeV.toFixed(2)), 5.41);
  assert.equal(Number(po210.lightEnergyMeV.toFixed(2)), 5.31);
  assert.equal(Number(po210.heavyEnergyMeV.toFixed(2)), 0.1);
  assert.equal(Number(po210.lightSharePercent.toFixed(1)), 98.1);
  assert.equal(Number(po210.heavySharePercent.toFixed(1)), 1.9);

  const dt = calculateMassQ(MASS_Q_PRESETS.find((p) => p.id === 'dt-fusion')!);
  assert.equal(Number(dt.deltaMU.toFixed(9)), 0.01888289);
  assert.equal(Number(dt.qShortcutMeV.toFixed(2)), 17.59);
  assert.equal(Number(dt.qSiMeV.toFixed(2)), 17.59);
  assert.equal(Number(dt.qSiPicoJoules.toFixed(2)), 2.82);
  assert.equal(Number(dt.lightEnergyMeV.toFixed(2)), 14.05);
  assert.equal(Number(dt.heavyEnergyMeV.toFixed(2)), 3.54);
  assert.equal(Number(dt.lightSharePercent.toFixed(1)), 79.9);
  assert.equal(Number(dt.heavySharePercent.toFixed(1)), 20.1);
});
