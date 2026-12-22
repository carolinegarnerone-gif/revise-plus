import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  List,
  Plus,
  Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { Course, Exam, Homework, RevisionSession, Subject } from '../types';
import {
  formatCountdown,
  formatLongDate,
  formatMonthYear,
  getCalendarDays,
  getTodayISO,
  isUrgentDate,
} from '../utils/dates';
import { ConfirmDialog, Modal } from './Modal';

interface PlanningTabProps {
  subjects: Subject[];
  courses: Course[];
  homeworks: Homework[];
  exams: Exam[];
  sessions: RevisionSession[];
  onAddSession: (input: Omit<RevisionSession, 'id' | 'createdAt'>) => void;
  onToggleSessionDone: (id: string) => void;
  onDeleteSession: (id: string) => void;
}

type TimelineItem = {
  id: string;
  kind: 'homework' | 'exam' | 'session';
  date: string;
  title: string;
  subjectId: string;
  meta: string;
  done?: boolean;
  urgent: boolean;
  sessionId?: string;
};

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function PlanningTab({
  subjects,
  courses,
  homeworks,
  exams,
  sessions,
  onAddSession,
  onToggleSessionDone,
  onDeleteSession,
}: PlanningTabProps) {
  const [viewMode, setViewMode] = useState<'timeline' | 'calendar'>('timeline');
  const today = getTodayISO();
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [formOpen, setFormOpen] = useState(false);
  const [deletingSession, setDeletingSession] = useState<RevisionSession | null>(
    null
  );

  // Session form states
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'math');
  const [date, setDate] = useState(today);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [linkedCourseId, setLinkedCourseId] = useState('');
  const [linkedExamId, setLinkedExamId] = useState('');

  const getSubject = (id: string) => subjects.find((s) => s.id === id);

  const items = useMemo<TimelineItem[]>(() => {
    const hwItems: TimelineItem[] = homeworks.map((h) => ({
      id: `hw_${h.id}`,
      kind: 'homework',
      date: h.dueDate,
      title: h.title,
      subjectId: h.subjectId,
      meta: `Devoir · Priorité ${h.priority}`,
      done: h.status === 'termine',
      urgent: h.status !== 'termine' && isUrgentDate(h.dueDate),
    }));

    const examItems: TimelineItem[] = exams.map((e) => ({
      id: `ex_${e.id}`,
      kind: 'exam',
      date: e.date,
      title: e.title,
      subjectId: e.subjectId,
      meta: `Contrôle · Prêt à ${e.preparation}%`,
      done: false,
      urgent: isUrgentDate(e.date),
    }));

    const sessionItems: TimelineItem[] = sessions.map((s) => ({
      id: `se_${s.id}`,
      kind: 'session',
      date: s.date,
      title: s.title,
      subjectId: s.subjectId,
      meta: `Séance de révision · ${s.durationMinutes} min`,
      done: s.done,
      urgent: !s.done && isUrgentDate(s.date),
      sessionId: s.id,
    }));

    return [...hwItems, ...examItems, ...sessionItems].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }, [homeworks, exams, sessions]);

  const urgentItems = items.filter((i) => i.urgent && !i.done);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const item of items) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const calendarCells = useMemo(
    () => getCalendarDays(monthCursor.year, monthCursor.month),
    [monthCursor]
  );

  const itemsByDateMap = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const item of items) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [items]);

  const openNewSession = (prefillDate?: string) => {
    setTitle('');
    setSubjectId(subjects[0]?.id || 'math');
    setDate(prefillDate || selectedDate || today);
    setDurationMinutes(30);
    setLinkedCourseId('');
    setLinkedExamId('');
    setFormOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    onAddSession({
      title: title.trim(),
      subjectId,
      date,
      durationMinutes,
      linkedCourseId: linkedCourseId || undefined,
      linkedExamId: linkedExamId || undefined,
      done: false,
    });
    setFormOpen(false);
  };

  const shiftMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return { year: nextDate.getFullYear(), month: nextDate.getMonth() };
    });
  };

  const renderItemRow = (item: TimelineItem) => {
    const subj = getSubject(item.subjectId);
    const kindLabel =
      item.kind === 'exam'
        ? 'Contrôle'
        : item.kind === 'homework'
        ? 'Devoir'
        : 'Révision';

    return (
      <div
        key={item.id}
        className={`flex items-start gap-3 p-3.5 rounded-xl border ${
          item.urgent
            ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/60 dark:bg-rose-950/20'
            : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#161B22]'
        }`}
      >
        {item.kind === 'session' && item.sessionId ? (
          <button
            type="button"
            onClick={() => onToggleSessionDone(item.sessionId!)}
            aria-label="Marquer la séance comme terminée"
            className={`min-h-[36px] min-w-[36px] -ml-1 flex items-center justify-center rounded-lg cursor-pointer shrink-0 ${
              item.done
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 hover:text-indigo-600'
            }`}
          >
            {item.done ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Circle className="w-5 h-5" />
            )}
          </button>
        ) : (
          <span
            className="w-2.5 h-2.5 rounded-full mt-2 ml-1 shrink-0"
            style={{ backgroundColor: subj?.color ?? '#4F46E5' }}
            aria-hidden="true"
          />
        )}

        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
            <span
              className="font-semibold"
              style={{ color: subj?.color ?? '#4F46E5' }}
            >
              {subj?.name ?? 'Matière'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {kindLabel}
            </span>
            {item.urgent && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Urgent ({formatCountdown(item.date)})
                </span>
              </>
            )}
          </p>
          <p
            className={`mt-0.5 text-sm font-bold ${
              item.done
                ? 'line-through text-slate-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {item.title}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {item.meta}
          </p>
        </div>

        {item.kind === 'session' && item.sessionId && (
          <button
            type="button"
            onClick={() => {
              const s = sessions.find((x) => x.id === item.sessionId);
              if (s) setDeletingSession(s);
            }}
            aria-label="Supprimer la séance"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  const selectedDayItems = itemsByDateMap.get(selectedDate) ?? [];
  const availableCourses = courses.filter((c) => c.subjectId === subjectId);
  const availableExams = exams.filter((e) => e.subjectId === subjectId);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'timeline'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#161B22] dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <List className="w-4 h-4" />
            Chronologie
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'calendar'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#161B22] dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            Calendrier
          </button>
        </div>

        <button
          type="button"
          onClick={() => openNewSession()}
          className="min-h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Planifier une révision
        </button>
      </div>

      {/* Urgencies highlight */}
      {urgentItems.length > 0 && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-900 dark:text-rose-200 tabular-nums">
              {urgentItems.length} échéance{urgentItems.length > 1 ? 's' : ''} urgente{urgentItems.length > 1 ? 's' : ''} (moins de 4 jours)
            </p>
            <p className="mt-0.5 text-xs text-rose-800/80 dark:text-rose-300/80">
              Pense à prioriser : {urgentItems.slice(0, 3).map((u) => u.title).join(', ')}.
            </p>
          </div>
        </div>
      )}

      {/* Timeline view */}
      {viewMode === 'timeline' ? (
        groupedByDate.length > 0 ? (
          <div className="space-y-5">
            {groupedByDate.map(([dateKey, dayItems]) => {
              const urgent = isUrgentDate(dateKey);
              return (
                <section key={dateKey} className="space-y-2">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {formatLongDate(dateKey)}
                    </h3>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        urgent
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {formatCountdown(dateKey)}
                    </span>
                  </div>
                  <div className="space-y-2">{dayItems.map(renderItemRow)}</div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-10 text-center">
            <Clock className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Ton planning est vide
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Tes devoirs, contrôles et séances de révision apparaîtront ici automatiquement.
            </p>
            <button
              type="button"
              onClick={() => openNewSession()}
              className="mt-4 min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter une séance
            </button>
          </div>
        )
      ) : (
        /* Monthly calendar view */
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-4">
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mois précédent"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {formatMonthYear(monthCursor.year, monthCursor.month)}
              </h3>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Mois suivant"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell) => {
                const dayList = itemsByDateMap.get(cell.iso) ?? [];
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === today;
                const hasUrgent = dayList.some((d) => d.urgent && !d.done);

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso)}
                    className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 text-xs transition-colors cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-indigo-600 text-white font-bold'
                        : isToday
                        ? 'bg-indigo-50 text-indigo-700 font-bold dark:bg-indigo-950/60 dark:text-indigo-300'
                        : cell.inCurrentMonth
                        ? 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        : 'text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    <span>{cell.day}</span>
                    {dayList.length > 0 && (
                      <div className="flex items-center gap-0.5">
                        {dayList.slice(0, 3).map((d) => (
                          <span
                            key={d.id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected
                                ? 'bg-white'
                                : hasUrgent
                                ? 'bg-rose-500'
                                : d.kind === 'exam'
                                ? 'bg-indigo-500'
                                : d.kind === 'homework'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {formatLongDate(selectedDate)}
              </h3>
              <button
                type="button"
                onClick={() => openNewSession(selectedDate)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
              >
                + Séance
              </button>
            </div>
            {selectedDayItems.length > 0 ? (
              <div className="space-y-2">{selectedDayItems.map(renderItemRow)}</div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                Rien de prévu ce jour-là.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Add revision session modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Planifier une séance de révision"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="session-form"
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              Planifier
            </button>
          </div>
        }
      >
        <form id="session-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="sess-title"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Objectif de la séance
            </label>
            <input
              id="sess-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Relire la fiche et faire 2 exercices"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="sess-subject"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Matière
              </label>
              <select
                id="sess-subject"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setLinkedCourseId('');
                  setLinkedExamId('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="sess-date"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Date
              </label>
              <input
                id="sess-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sess-duration"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Durée prévue
            </label>
            <select
              id="sess-duration"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            >
              <option value={15}>15 minutes</option>
              <option value={25}>25 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>1 heure</option>
              <option value={90}>1 h 30</option>
            </select>
          </div>

          {availableCourses.length > 0 && (
            <div>
              <label
                htmlFor="sess-course"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Cours à réviser (optionnel)
              </label>
              <select
                id="sess-course"
                value={linkedCourseId}
                onChange={(e) => setLinkedCourseId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Aucun</option>
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {availableExams.length > 0 && (
            <div>
              <label
                htmlFor="sess-exam"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Pour préparer un contrôle (optionnel)
              </label>
              <select
                id="sess-exam"
                value={linkedExamId}
                onChange={(e) => setLinkedExamId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Aucun</option>
                {availableExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingSession)}
        title="Supprimer cette séance ?"
        description={`La séance « ${deletingSession?.title ?? ''} » sera retirée du planning.`}
        onConfirm={() => {
          if (deletingSession) onDeleteSession(deletingSession.id);
        }}
        onClose={() => setDeletingSession(null)}
      />
    </div>
  );
}
