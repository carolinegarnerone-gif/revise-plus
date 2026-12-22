import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Flame,
  Image as ImageIcon,
  Pencil,
  Plus,
  Smile,
  Wind,
} from 'lucide-react';
import { useState } from 'react';
import { MOOD_OPTIONS } from '../constants/defaults';
import { getLevelFromXp } from '../constants/gamification';
import {
  Course,
  Exam,
  GamificationState,
  Homework,
  MainTab,
  MoodId,
  OrgTab,
  Subject,
} from '../types';
import {
  daysUntil,
  formatCountdown,
  formatRelativeCreated,
  formatShortDate,
  isUrgentDate,
} from '../utils/dates';
import { CompanionCard } from './CompanionCard';
import { SubjectIcon } from './SubjectIcon';

interface HomeViewProps {
  studentName: string;
  onUpdateName: (name: string) => void;
  todayMood: MoodId | null;
  onSelectMood: (mood: MoodId) => void;
  gamification: GamificationState;
  onOpenProgression: () => void;
  subjects: Subject[];
  courses: Course[];
  homeworks: Homework[];
  exams: Exam[];
  onOpenSubject: (subjectId: string) => void;
  onOpenCourse: (courseId: string) => void;
  onAddCourse: () => void;
  onNavigate: (tab: MainTab, orgTab?: OrgTab) => void;
  onToggleHomeworkDone: (hw: Homework) => void;
  onExamPreparationChange: (examId: string, prep: number) => void;
}

const MOOD_ICONS: Record<MoodId, typeof Flame> = {
  motive: Flame,
  fatigue: Smile,
  stresse: Wind,
};

export function HomeView({
  studentName,
  onUpdateName,
  todayMood,
  onSelectMood,
  gamification,
  onOpenProgression,
  subjects,
  courses,
  homeworks,
  exams,
  onOpenSubject,
  onOpenCourse,
  onAddCourse,
  onNavigate,
  onToggleHomeworkDone,
  onExamPreparationChange,
}: HomeViewProps) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(studentName);
  const levelInfo = getLevelFromXp(gamification.xp);

  const selectedMoodObj = MOOD_OPTIONS.find((m) => m.id === todayMood) ?? null;

  const recentCourses = [...courses]
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    )
    .slice(0, 3);

  const upcomingHomeworks = homeworks
    .filter((h) => h.status !== 'termine')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 3);

  const nextExam = [...exams]
    .filter((e) => daysUntil(e.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const getSubject = (id: string) => subjects.find((s) => s.id === id);

  const hour = new Date().getHours();
  const greetingPrefix =
    hour >= 18 ? 'Bonsoir' : hour < 12 ? 'Bonjour' : 'Bon après-midi';

  const saveName = () => {
    onUpdateName(nameDraft);
    setEditingName(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting + Mood Selector */}
      <section className="rounded-3xl bg-gradient-to-br from-blue-50 via-violet-50/80 to-emerald-50/70 dark:from-[#172038] dark:via-[#1E1A36] dark:to-[#12262A] border border-indigo-200/60 dark:border-indigo-900/50 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="min-w-0 flex-1">
            {editingName ? (
              <div className="flex items-center gap-2 max-w-sm">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveName();
                    if (e.key === 'Escape') setEditingName(false);
                  }}
                  placeholder="Ton prénom"
                  autoFocus
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={saveName}
                  className="min-h-[40px] px-3.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  OK
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                  {greetingPrefix}
                  {studentName ? ` ${studentName}` : ''}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(studentName);
                    setEditingName(true);
                  }}
                  aria-label="Personnaliser le prénom"
                  title="Personnaliser ton prénom"
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-400 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            )}
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Cap sur le brevet : organise tes cours, tes devoirs et tes révisions sereinement.
            </p>
          </div>

          <div className="lg:w-[360px] shrink-0">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Comment te sens-tu aujourd’hui ?
            </p>
            <div className="grid grid-cols-3 gap-2">
              {MOOD_OPTIONS.map((option) => {
                const active = todayMood === option.id;
                const Icon = MOOD_ICONS[option.id];
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onSelectMood(option.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 border-transparent text-white shadow-md shadow-indigo-500/20'
                        : 'bg-white/90 border-slate-200/80 text-slate-700 hover:bg-white dark:bg-[#0D1117]/80 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs font-semibold whitespace-nowrap">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {selectedMoodObj && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                Conseil du jour :
              </span>{' '}
              {selectedMoodObj.advice}
            </p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
              {selectedMoodObj.actionTip}
            </p>
          </div>
        )}
      </section>

      {/* Live XP, Level, Streak & Optional Virtual Companion */}
      <section
        aria-label="Progression XP"
        className="rounded-3xl bg-gradient-to-r from-amber-50/90 via-yellow-50/70 to-rose-50/60 dark:from-amber-950/30 dark:via-[#1B1822] dark:to-rose-950/25 border border-amber-200/70 dark:border-amber-800/40 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm shadow-amber-500/30">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                Niveau {levelInfo.current.level} · {levelInfo.current.name}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span>
                  {gamification.streakDays} jour{gamification.streakDays > 1 ? 's' : ''} de suite
                </span>
                <span aria-hidden="true">·</span>
                <span>{gamification.unlockedBadgeIds.length} badge{gamification.unlockedBadgeIds.length > 1 ? 's' : ''}</span>
              </p>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 tabular-nums">
              <span>{gamification.xp} XP</span>
              <span>
                {levelInfo.next
                  ? `${levelInfo.next.minXp} XP (Niv. ${levelInfo.next.level})`
                  : 'Niveau maximum !'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/80 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500"
                style={{ width: `${Math.max(gamification.xp > 0 ? 4 : 0, levelInfo.progressPercent)}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProgression}
            className="min-h-[40px] px-4 rounded-xl bg-white/90 dark:bg-[#161B22] border border-amber-200 dark:border-amber-800/60 text-xs font-bold text-amber-900 dark:text-amber-300 hover:bg-white inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            Progression
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {gamification.companionEnabled && (
          <CompanionCard
            level={levelInfo.current.level}
            levelName={levelInfo.current.name}
            streak={gamification.streakDays}
            mood={todayMood}
          />
        )}
      </section>

      {/* Quick subjects access */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Accès rapide aux matières
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5 cursor-pointer min-h-[36px] px-1"
          >
            Tout voir
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-4 lg:grid-cols-7 md:overflow-visible">
          {subjects.map((subj) => {
            const count = courses.filter((c) => c.subjectId === subj.id).length;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => onOpenSubject(subj.id)}
                className="min-w-[132px] md:min-w-0 flex flex-col items-start gap-2.5 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-3.5 text-left hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer shrink-0"
                style={{
                  backgroundImage: `linear-gradient(155deg, ${subj.color}18 0%, transparent 65%)`,
                }}
              >
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                  style={{ backgroundColor: subj.color }}
                >
                  <SubjectIcon icon={subj.icon} className="w-4 h-4" />
                </span>
                <div className="min-w-0 w-full">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {subj.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {count} cours
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-column dashboard grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Next Exam Card */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Prochain contrôle
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('organisation', 'controles')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Gérer
            </button>
          </div>

          {nextExam ? (
            (() => {
              const subj = getSubject(nextExam.subjectId);
              const urgent = isUrgentDate(nextExam.date);
              return (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                        <span
                          className="font-semibold"
                          style={{ color: subj?.color ?? '#4F46E5' }}
                        >
                          {subj?.name ?? 'Matière'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(nextExam.date)}</span>
                      </p>
                      <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                        {nextExam.title}
                      </h3>
                    </div>
                    <span
                      className={`text-sm font-bold tabular-nums shrink-0 flex items-center gap-1 ${
                        urgent
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      {urgent && <AlertTriangle className="w-4 h-4" />}
                      {formatCountdown(nextExam.date)}
                    </span>
                  </div>

                  {nextExam.keyConcepts && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {nextExam.keyConcepts}
                    </p>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        Préparation estimée
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {nextExam.preparation} %
                      </span>
                    </div>
                    <div className="relative h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-rose-500"
                        style={{ width: `${nextExam.preparation}%` }}
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={nextExam.preparation}
                        onChange={(e) =>
                          onExamPreparationChange(
                            nextExam.id,
                            Number(e.target.value)
                          )
                        }
                        aria-label="Niveau de préparation du prochain contrôle"
                        className="prep-slider absolute top-0 inset-x-0 w-full"
                      />
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="py-6 text-center">
              <CalendarClock className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Aucun contrôle à venir pour l’instant.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('organisation', 'controles')}
                className="mt-3 min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Planifier un contrôle
              </button>
            </div>
          )}
        </section>

        {/* Next 3 Urgent Homeworks */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              3 prochains devoirs
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('organisation', 'devoirs')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Tous les devoirs
            </button>
          </div>

          {upcomingHomeworks.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingHomeworks.map((hw) => {
                const subj = getSubject(hw.subjectId);
                const urgent = isUrgentDate(hw.dueDate) || daysUntil(hw.dueDate) < 0;
                return (
                  <li
                    key={hw.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-start gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleHomeworkDone(hw)}
                      aria-label={`Marquer « ${hw.title} » comme terminé`}
                      className="min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('organisation', 'devoirs')}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {hw.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                        <span
                          className="font-semibold"
                          style={{ color: subj?.color ?? '#4F46E5' }}
                        >
                          {subj?.name ?? 'Matière'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            urgent
                              ? 'font-semibold text-rose-600 dark:text-rose-400'
                              : ''
                          }
                        >
                          {formatCountdown(hw.dueDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Priorité{' '}
                          {hw.priority === 'haute'
                            ? 'Haute'
                            : hw.priority === 'moyenne'
                            ? 'Moyenne'
                            : 'Basse'}
                        </span>
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="py-6 text-center">
              <CheckCircle2 className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Aucun devoir en attente. Bien joué !
              </p>
              <button
                type="button"
                onClick={() => onNavigate('organisation', 'devoirs')}
                className="mt-3 min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Ajouter un devoir
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Latest added courses */}
      <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Derniers cours ajoutés
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Voir tous les cours
          </button>
        </div>

        {recentCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recentCourses.map((course) => {
              const subj = getSubject(course.subjectId);
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => onOpenCourse(course.id)}
                  className="text-left rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117]/60 p-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span
                        className="font-semibold truncate"
                        style={{ color: subj?.color ?? '#4F46E5' }}
                      >
                        {subj?.name ?? 'Matière'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0">
                        {formatRelativeCreated(course.updatedAt || course.createdAt)}
                      </span>
                    </p>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                      {course.title}
                    </h3>
                    {course.content && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {course.content}
                      </p>
                    )}
                  </div>
                  {course.images.length > 0 && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" />
                      {course.images.length}{' '}
                      {course.images.length > 1 ? 'photos' : 'photo'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center">
            <BookOpen className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Commence par enregistrer ton premier cours (texte ou photo de cahier).
            </p>
            <button
              type="button"
              onClick={onAddCourse}
              className="mt-3 min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white text-sm font-bold inline-flex items-center gap-2 shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter un cours
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
