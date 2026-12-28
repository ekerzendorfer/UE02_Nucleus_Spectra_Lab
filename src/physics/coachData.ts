export interface CoachQuestion {
  id: string;
  number: number;
  topic: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

export const COACH_QUESTIONS: CoachQuestion[] = [
  {
    id: 'wavenumber-trap',
    number: 1,
    topic: 'Wavenumber Trap',
    prompt:
      'A student calculates the H-α transition (3→2) and gets 1.52 × 10⁶. Why is this definitely NOT the wavelength in nm?',
    options: [
      {
        id: 'a',
        text: 'They forgot the final reciprocal λ = 1 / ν̃; 1.52 × 10⁶ m⁻¹ is the wavenumber ν̃.',
      },
      {
        id: 'b',
        text: 'They used the wrong sign for the Bohr energy levels.',
      },
      {
        id: 'c',
        text: 'Hydrogen H-α is an ultraviolet line, so the wavelength must exceed 10⁶ nm.',
      },
    ],
    correctOptionId: 'a',
    explanation:
      'The Rydberg equation outputs wavenumber ν̃ in m⁻¹ (here 1.523 × 10⁶ m⁻¹), not wavelength. Taking the reciprocal gives λ = 1 / ν̃ = 6.565 × 10⁻⁷ m = 656.5 nm in the visible red region.',
  },
  {
    id: 'sig-fig-judgment',
    number: 2,
    topic: 'Sig-Fig Judgment',
    prompt:
      'Given a rounded wavelength of 434 nm (3 significant figures) for H-γ, how many significant figures should you report for the deduced R̃_H?',
    options: [
      {
        id: 'a',
        text: '6 significant figures (1.09721 × 10⁷ m⁻¹) because the quantum numbers 5 and 2 are exact.',
      },
      {
        id: 'b',
        text: '3 significant figures (1.10 × 10⁷ m⁻¹), limited by the 3-sig-fig input 434 nm.',
      },
      {
        id: 'c',
        text: '1 significant figure (1 × 10⁷ m⁻¹) because of unit conversion from nm to m.',
      },
    ],
    correctOptionId: 'b',
    explanation:
      'Exact integers (n = 5, 2) and exact unit factors (10⁻⁹ m/nm) carry infinite precision, so the 3-significant-figure measurement 434 nm governs the result. Reporting 1.10 × 10⁷ m⁻¹ reflects the true experimental precision.',
  },
  {
    id: 'half-life-bracketing',
    number: 3,
    topic: 'Half-Life Bracketing',
    prompt:
      'A radioactive sample has 35.2% of its initial activity left. Without using a calculator, which age range is guaranteed?',
    options: [
      {
        id: 'a',
        text: 'Less than 1 half-life, because 35.2% is still more than a third of the sample.',
      },
      {
        id: 'b',
        text: 'Between 1 and 2 half-lives, since 25% < 35.2% < 50%.',
      },
      {
        id: 'c',
        text: 'Between 2 and 3 half-lives, since 12.5% < 35.2% < 50%.',
      },
    ],
    correctOptionId: 'b',
    explanation:
      'After 1 half-life exactly 50% remains, and after 2 half-lives 25% remains. Because 35.2% falls strictly between 50% and 25%, the elapsed time must lie strictly between 1 t₁/₂ and 2 t₁/₂.',
  },
  {
    id: 'log-error-diagnosis',
    number: 4,
    topic: 'Logarithm Error Diagnosis',
    prompt:
      'Your calculated ¹³⁷Cs age is roughly 19.8 y instead of the expected 45.5 y (well below even 1 t₁/₂ = 30.2 y). Which calculator mistake happened?',
    options: [
      {
        id: 'a',
        text: 'Pressing log₁₀ instead of natural log ln, which shrinks the ratio by a factor of ln(10) ≈ 2.303.',
      },
      {
        id: 'b',
        text: 'Forgetting to convert years into seconds before taking the logarithm.',
      },
      {
        id: 'c',
        text: 'Using A_t / A_0 instead of A_0 / A_t inside ln, which gives a smaller positive number.',
      },
    ],
    correctOptionId: 'a',
    explanation:
      'In t = (t₁/₂ / ln 2) · ln(A₀/Aₜ), pressing log₁₀ instead of ln divides the true answer by ln(10) ≈ 2.303 (45.5 / 2.303 ≈ 19.8 y). Always check your answer against the no-calculator half-life bracket first.',
  },
  {
    id: 'nuclide-chart-direction',
    number: 5,
    topic: 'Nuclide Chart Direction',
    prompt:
      'On an exam nuclide chart with neutron number N = A − Z on the vertical axis and proton number Z on the horizontal axis, which way does a β⁻ decay step go?',
    options: [
      {
        id: 'a',
        text: '1 step horizontally to the right (ΔZ = +1, ΔN = 0).',
      },
      {
        id: 'b',
        text: '1 step right and 1 step down (ΔZ = +1, ΔN = −1).',
      },
      {
        id: 'c',
        text: '2 steps left and 2 steps down (ΔZ = −2, ΔN = −2).',
      },
    ],
    correctOptionId: 'b',
    explanation:
      'In β⁻ decay a neutron converts into a proton, so Z increases by 1 and N decreases by 1 while A stays constant. Only an A-vs-Z chart makes β⁻ flat horizontal; on an N-vs-Z chart it moves diagonally down-right.',
  },
  {
    id: 'energy-split-recoil',
    number: 6,
    topic: 'Energy Split & Recoil',
    prompt:
      'In D + T → ⁴He + n (total Q = 17.59 MeV), which product leaves with the larger kinetic energy, and why?',
    options: [
      {
        id: 'a',
        text: 'The ⁴He nucleus (~14.1 MeV), because its larger mass absorbs more of the reaction energy.',
      },
      {
        id: 'b',
        text: 'Both particles share the energy equally (~8.8 MeV each) by energy conservation.',
      },
      {
        id: 'c',
        text: 'The neutron (~14.1 MeV), because momentum conservation gives the lighter product higher speed and kinetic energy (E = p²/2m).',
      },
    ],
    correctOptionId: 'c',
    explanation:
      'The two products fly apart with equal and opposite momenta (|p_n| = |p_He|). Because kinetic energy scales as p²/(2m), the lighter neutron (~1 u) carries roughly 4/5 of Q (~14.05 MeV) while ⁴He (~4 u) carries ~1/5 (~3.54 MeV).',
  },
];
