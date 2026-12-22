import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Crown,
  FileText,
  Flame,
  Layers,
  Library,
  Lock,
  Mic,
  Network,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BADGE_DEFINITIONS,
  getLevelFromXp,
} from '../constants/gamification';
import { BadgeDefinition, ReviseData } from '../types';
import { SubjectIcon } from './SubjectIcon';

interface ProgressionViewProps {
  data: ReviseData;
  onBack: () => void;
  onToggleCompanion: (enabled: boolean) => void;
}

const BADGE_ICONS: Record<BadgeDefinition['icon'], typeof Award> = {
  book: BookOpen,
  library: Library,
  check: CheckCircle2,
  file: FileText,
  layers: Layers,
  trophy: Trophy,
  star: Star,
  network: Network,
  mic: Mic,
  flame: Flame,
  zap: Zap,
  award: Award,
  crown: Crown,
};

export function ProgressionView({
  data,
  onBack,
  onToggleCompanion,
}: ProgressionViewProps) {
  const g = data.gamification;
  const levelInfo = getLevelFromXp(g.xp);
  const unlockedSet = new Set(g.unlockedBadgeIds);

  const maxSubjectXp = Math.max(
    1,
    ...data.subjects.map((s) => g.statsBySubject[s.id]?.xp ?? 0)
  );

  const completedHw = data.homeworks.filter((h) => h.status === 'termine').length;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] -ml-2 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Accueil
        </button>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={g.companionEnabled}
            onChange={(e) => onToggleCompanion(e.target.checked)}
            className="w-4 h-4 accent-indigo-600 rounded"
          />
          Compagnon Lumo
        </label>
      </div>

      {/* Hero summary */}
      <section className="rounded-3xl bg-gradient-to-br from-blue-600 via-violet-600 to-rose-500 text-white p-6 shadow-lg shadow-indigo-500/20 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-white/80">Ta progression</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-0.5">
              Niveau {levelInfo.current.level} · {levelInfo.current.name}
            </h1>
            <p className="mt-1 text-sm text-white/85 tabular-nums">
              {g.xp} XP au total
              {levelInfo.next
                ? ` · encore ${levelInfo.xpNeededForNext} XP pour « ${levelInfo.next.name} »`
                : ' · Niveau maximum atteint !'}
            </p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-center rounded-2xl bg-white/15 px-4 py-3">
            <Flame className="w-6 h-6 text-amber-300" />
            <div>
              <p className="font-display text-2xl font-extrabold tabular-nums leading-none">
                {g.streakDays}
              </p>
              <p className="text-[11px] font-medium text-white/85">
                jour{g.streakDays > 1 ? 's' : ''} de suite
              </p>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-white/85 mb-1.5 tabular-nums">
            <span>Progression du niveau</span>
            <span>{levelInfo.progressPercent} %</span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 transition-all duration-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="rounded-2xl bg-white/15 p-3">
            <p className="font-display text-xl font-extrabold tabular-nums">
              {data.courses.length}
            </p>
            <p className="text-xs text-white/80">Cours ajoutés</p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3">
            <p className="font-display text-xl font-extrabold tabular-nums">
              {completedHw}
            </p>
            <p className="text-xs text-white/80">Devoirs terminés</p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3">
            <p className="font-display text-xl font-extrabold tabular-nums">
              {g.totalQuizzes}
            </p>
            <p className="text-xs text-white/80">Quiz terminés</p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3">
            <p className="font-display text-xl font-extrabold tabular-nums">
              {unlockedSet.size} / {BADGE_DEFINITIONS.length}
            </p>
            <p className="text-xs text-white/80">Badges débloqués</p>
          </div>
        </div>
      </section>

      {/* Per-subject statistics */}
      <section className="rounded-3xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Statistiques par matière
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Répartition de tes XP et de tes séances de révision
          </p>
        </div>

        <div className="space-y-3.5">
          {data.subjects.map((subj) => {
            const st = g.statsBySubject[subj.id];
            const xp = st?.xp ?? 0;
            const courseCount = data.courses.filter(
              (c) => c.subjectId === subj.id
            ).length;
            const hwDone = data.homeworks.filter(
              (h) => h.subjectId === subj.id && h.status === 'termine'
            ).length;
            const barWidth = Math.round((xp / maxSubjectXp) * 100);

            return (
              <div key={subj.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: subj.color }}
                    >
                      <SubjectIcon icon={subj.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {subj.name}
                    </span>
                  </div>
                  <span className="font-bold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                    {xp} XP
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${xp > 0 ? Math.max(4, barWidth) : 0}%`,
                      backgroundColor: subj.color,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {courseCount} cours · {hwDone} devoir(s) fini(s) ·{' '}
                  {st?.fiches ?? 0} fiche(s) · {st?.flashcards ?? 0} cartes ·{' '}
                  {st?.quizzes ?? 0} quiz · {st?.dictations ?? 0} dictée(s)
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Badges */}
      <section className="rounded-3xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Badges ({unlockedSet.size} / {BADGE_DEFINITIONS.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Débloque-les naturellement en révisant régulièrement.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = unlockedSet.has(badge.id);
            const Icon = BADGE_ICONS[badge.icon];
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-4 flex flex-col items-start gap-2.5 transition-all ${
                  unlocked
                    ? 'bg-white dark:bg-[#0D1117] border-slate-200 dark:border-slate-700 shadow-xs'
                    : 'bg-slate-50/70 dark:bg-[#0D1117]/40 border-slate-200/60 dark:border-slate-800/70 opacity-65'
                }`}
                style={
                  unlocked
                    ? {
                        backgroundImage: `linear-gradient(155deg, ${badge.color}1C 0%, transparent 70%)`,
                      }
                    : undefined
                }
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{
                    backgroundColor: unlocked ? badge.color : '#94A3B8',
                  }}
                >
                  {unlocked ? (
                    <Icon className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {badge.title}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {badge.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
