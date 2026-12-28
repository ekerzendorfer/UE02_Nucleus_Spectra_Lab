import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { COACH_QUESTIONS } from '../physics/coachData';

const STORAGE_KEY = 'pcii_ue02_coach_answers_v1';

export const CoachTab: React.FC = () => {
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [answers]);

  const masteredCount = COACH_QUESTIONS.filter(
    (q) => answers[q.id] === q.correctOptionId
  ).length;

  const handleSelect = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleReset = () => {
    setAnswers({});
  };

  return (
    <div className="space-y-6">
      {/* Header summary strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
            No-Calculator Sanity Checks
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Train your physical intuition to catch wavenumber, logarithm, sig-fig, and chart-axis traps
            before writing down a final exam number.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-left sm:text-right">
            <div
              className="font-mono text-lg font-semibold text-slate-900 tabular-nums"
              data-testid="coach-progress"
            >
              {masteredCount} / {COACH_QUESTIONS.length} mastered
            </div>
            <div className="text-xs text-slate-500">
              {masteredCount === COACH_QUESTIONS.length
                ? 'All sanity checks verified'
                : 'Select an option on each card'}
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Quiz
          </button>
        </div>
      </section>

      {/* 6 Question Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {COACH_QUESTIONS.map((q) => {
          const chosen = answers[q.id];
          const isAnswered = chosen !== undefined;
          const isCorrect = chosen === q.correctOptionId;

          return (
            <article
              key={q.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    0{q.number}. {q.topic}
                  </span>
                  {isAnswered && (
                    <span
                      className={`font-semibold inline-flex items-center gap-1 ${
                        isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Review
                        </>
                      )}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                  {q.prompt}
                </h3>

                <div className="mt-3.5 space-y-2" role="radiogroup" aria-label={q.topic}>
                  {q.options.map((opt) => {
                    const selected = chosen === opt.id;
                    const optionIsCorrect = opt.id === q.correctOptionId;
                    let btnStyle =
                      'bg-slate-50/70 border-slate-200 text-slate-800 hover:bg-slate-100';
                    if (selected && optionIsCorrect) {
                      btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
                    } else if (selected && !optionIsCorrect) {
                      btnStyle = 'bg-rose-50 border-rose-400 text-rose-950 font-medium';
                    } else if (isAnswered && optionIsCorrect) {
                      btnStyle = 'bg-emerald-50/40 border-emerald-300 text-emerald-900';
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleSelect(q.id, opt.id)}
                        className={`w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm leading-relaxed transition-colors ${btnStyle}`}
                      >
                        <span className="font-mono font-semibold mr-2 uppercase text-slate-500">
                          {opt.id})
                        </span>
                        {opt.text}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isAnswered && (
                <div
                  className={`rounded-xl border p-3 text-xs sm:text-sm leading-relaxed ${
                    isCorrect
                      ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                      : 'border-amber-200 bg-amber-50/70 text-amber-950'
                  }`}
                >
                  <span className="font-semibold">
                    {isCorrect ? 'Physical check passed: ' : 'Why this matters: '}
                  </span>
                  {q.explanation}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
