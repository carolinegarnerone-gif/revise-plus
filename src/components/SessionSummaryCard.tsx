import {
  Award,
  CheckCircle2,
  RotateCcw,
  Target,
  Trophy,
} from 'lucide-react';
import { SessionSummaryData } from '../types';

interface SessionSummaryCardProps {
  summary: SessionSummaryData;
  onPrimaryAction?: () => void;
  primaryLabel?: string;
  onSecondaryAction?: () => void;
  secondaryLabel?: string;
}

export function SessionSummaryCard({
  summary,
  onPrimaryAction,
  primaryLabel = 'Nouvelle séance',
  onSecondaryAction,
  secondaryLabel = 'Fermer',
}: SessionSummaryCardProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-violet-600 to-rose-500 text-white p-6 text-center shadow-lg shadow-indigo-500/20 space-y-2">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-white/20 flex items-center justify-center">
          <Trophy className="w-7 h-7 text-amber-300" />
        </div>
        <p className="text-xs font-bold text-white/85">Bilan de séance</p>
        <h3 className="font-display text-xl font-extrabold">{summary.title}</h3>
        <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums pt-1">
          {summary.scoreLabel}
        </p>

        <div className="pt-2 flex items-center justify-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 text-xs font-bold tabular-nums">
            <Award className="w-4 h-4 text-amber-300" />+{summary.xpEarned} XP gagnés
          </span>
          {summary.xpBonusDetail && (
            <span className="text-xs font-medium text-white/85">
              ({summary.xpBonusDetail})
            </span>
          )}
        </div>
      </div>

      {summary.boostedExamTitles && summary.boostedExamTitles.length > 0 && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-3.5 flex items-start gap-2.5">
          <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-snug">
            <span className="font-bold">Contrôle boosté :</span> la barre de préparation de{' '}
            {summary.boostedExamTitles.join(', ')} a progressé automatiquement !
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/50 p-4 space-y-2">
          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Notions maîtrisées ({summary.masteredItems.length})
          </p>
          {summary.masteredItems.length > 0 ? (
            <ul className="space-y-1 text-xs text-emerald-900 dark:text-emerald-100">
              {summary.masteredItems.slice(0, 6).map((item, i) => (
                <li key={i} className="truncate">
                  • {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Continue comme ça, chaque essai te fait progresser !
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 p-4 space-y-2">
          <p className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4" />
            À revoir ({summary.toReviewItems.length})
          </p>
          {summary.toReviewItems.length > 0 ? (
            <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-100">
              {summary.toReviewItems.slice(0, 6).map((item, i) => (
                <li key={i} className="truncate">
                  • {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
              Aucune notion en difficulté sur cette séance !
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2.5 pt-1">
        {onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {secondaryLabel}
          </button>
        )}
        {onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white text-sm font-bold cursor-pointer shadow-md shadow-indigo-500/20"
          >
            {primaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
