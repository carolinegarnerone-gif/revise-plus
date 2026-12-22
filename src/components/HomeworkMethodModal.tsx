import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  Lightbulb,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  HOMEWORK_METHOD_STEPS,
  SUBJECT_METHOD_TIPS,
} from '../constants/defaults';
import { Homework, Subject } from '../types';
import { Modal } from './Modal';

interface HomeworkMethodModalProps {
  open: boolean;
  onClose: () => void;
  homework?: Homework | null;
  subject?: Subject;
}

export function HomeworkMethodModal({
  open,
  onClose,
  homework,
  subject,
}: HomeworkMethodModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});

  useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open, homework?.id]);

  const current = HOMEWORK_METHOD_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === HOMEWORK_METHOD_STEPS.length - 1;

  const toggleCheck = (key: string) => {
    setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetGuide = () => {
    setStepIndex(0);
    setCheckedMap({});
    setNotes({});
  };

  const totalChecks = HOMEWORK_METHOD_STEPS.reduce(
    (sum, s) => sum + s.checks.length,
    0
  );
  const doneChecks = Object.values(checkedMap).filter(Boolean).length;
  const subjectTip = subject ? SUBJECT_METHOD_TIPS[subject.id] : undefined;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Aide aux devoirs (Méthode)"
      subtitle={
        homework
          ? `${homework.title}${subject ? ` · ${subject.name}` : ''}`
          : 'Un guide étape par étape pour réfléchir par toi-même'
      }
      maxWidthClass="sm:max-w-xl"
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={resetGuide}
            className="min-h-[42px] px-3 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Recommencer
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              disabled={isFirst}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Préc.
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                Terminer
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((i) =>
                    Math.min(HOMEWORK_METHOD_STEPS.length - 1, i + 1)
                  )
                }
                className="min-h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                Suivant
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Stepper progress */}
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 tabular-nums">
            <span>
              Étape {current.step} sur {HOMEWORK_METHOD_STEPS.length}
            </span>
            <span>
              {doneChecks} / {totalChecks} repères cochés
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {HOMEWORK_METHOD_STEPS.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setStepIndex(idx)}
                aria-label={`Aller à l’étape ${s.step}: ${s.title}`}
                className={`h-2 rounded-full transition-colors cursor-pointer ${
                  idx === stepIndex
                    ? 'bg-indigo-600 dark:bg-indigo-400'
                    : idx < stepIndex
                    ? 'bg-indigo-300 dark:bg-indigo-700'
                    : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* If opened from a homework, remind its instructions */}
        {homework?.instructions && stepIndex === 0 && (
          <div className="rounded-xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 p-3.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Consigne enregistrée
            </p>
            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {homework.instructions}
            </p>
          </div>
        )}

        {/* Current step card */}
        <div className="space-y-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {current.step}. {current.title}
            </h3>
            <p className="mt-0.5 text-sm font-medium text-indigo-600 dark:text-indigo-400">
              {current.question}
            </p>
          </div>

          <textarea
            rows={3}
            value={notes[current.step] ?? ''}
            onChange={(e) =>
              setNotes((prev) => ({ ...prev, [current.step]: e.target.value }))
            }
            placeholder={current.placeholder}
            className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Coche ce que tu as vérifié :
            </p>
            {current.checks.map((label, cIdx) => {
              const key = `${current.step}-${cIdx}`;
              const checked = Boolean(checkedMap[key]);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleCheck(key)}
                  className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl border text-left flex items-start gap-2.5 text-sm transition-colors cursor-pointer ${
                    checked
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-[#0D1117] dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  )}
                  <span className="leading-snug">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Method tip */}
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 p-3.5 flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
            {subjectTip && stepIndex >= 1 && stepIndex <= 3
              ? subjectTip
              : current.generalTip}
          </p>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
          Cet outil ne donne jamais la réponse directement : il t’aide à construire ton propre raisonnement.
        </p>
      </div>
    </Modal>
  );
}
