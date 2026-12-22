import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock,
  Edit3,
  Lightbulb,
  Plus,
  Trash2,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  Course,
  Homework,
  HomeworkPriority,
  HomeworkStatus,
  Subject,
} from '../types';
import {
  daysUntil,
  formatCountdown,
  formatShortDate,
  getTodayISO,
  isUrgentDate,
} from '../utils/dates';
import { HomeworkMethodModal } from './HomeworkMethodModal';
import { ConfirmDialog, Modal } from './Modal';

interface HomeworkTabProps {
  subjects: Subject[];
  courses: Course[];
  homeworks: Homework[];
  onAddHomework: (input: Omit<Homework, 'id' | 'createdAt'>) => void;
  onUpdateHomework: (
    id: string,
    updates: Partial<Omit<Homework, 'id' | 'createdAt'>>
  ) => void;
  onSetStatus: (id: string, status: HomeworkStatus) => void;
  onDeleteHomework: (id: string) => void;
  onOpenCourse: (courseId: string) => void;
}

const PRIORITY_LABELS: Record<HomeworkPriority, string> = {
  basse: 'Basse',
  moyenne: 'Moyenne',
  haute: 'Haute',
};

const STATUS_LABELS: Record<HomeworkStatus, string> = {
  a_faire: 'À faire',
  en_cours: 'En cours',
  termine: 'Terminé',
};

export function HomeworkTab({
  subjects,
  courses,
  homeworks,
  onAddHomework,
  onUpdateHomework,
  onSetStatus,
  onDeleteHomework,
  onOpenCourse,
}: HomeworkTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | HomeworkStatus>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Homework | null>(null);
  const [deleting, setDeleting] = useState<Homework | null>(null);
  const [methodTarget, setMethodTarget] = useState<Homework | null | undefined>(
    undefined
  );

  // Form states
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'math');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [priority, setPriority] = useState<HomeworkPriority>('moyenne');
  const [status, setStatus] = useState<HomeworkStatus>('a_faire');
  const [courseId, setCourseId] = useState('');

  const openNewForm = () => {
    setEditing(null);
    setSubjectId(subjects[0]?.id || 'math');
    setTitle('');
    setInstructions('');
    setDueDate(getTodayISO());
    setPriority('moyenne');
    setStatus('a_faire');
    setCourseId('');
    setFormOpen(true);
  };

  const openEditForm = (hw: Homework) => {
    setEditing(hw);
    setSubjectId(hw.subjectId);
    setTitle(hw.title);
    setInstructions(hw.instructions);
    setDueDate(hw.dueDate);
    setPriority(hw.priority);
    setStatus(hw.status);
    setCourseId(hw.courseId || '');
    setFormOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    const payload = {
      subjectId,
      title: title.trim(),
      instructions: instructions.trim(),
      dueDate,
      priority,
      status,
      courseId: courseId || undefined,
    };
    if (editing) {
      onUpdateHomework(editing.id, payload);
    } else {
      onAddHomework(payload);
    }
    setFormOpen(false);
  };

  const cycleStatus = (hw: Homework) => {
    const order: HomeworkStatus[] = ['a_faire', 'en_cours', 'termine'];
    const next = order[(order.indexOf(hw.status) + 1) % order.length];
    onSetStatus(hw.id, next);
  };

  const filtered = [...homeworks]
    .filter((h) => statusFilter === 'all' || h.status === statusFilter)
    .sort((a, b) => {
      if (a.status === 'termine' && b.status !== 'termine') return 1;
      if (a.status !== 'termine' && b.status === 'termine') return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });

  const getSubject = (id: string) => subjects.find((s) => s.id === id);
  const getCourse = (id?: string) =>
    id ? courses.find((c) => c.id === id) : undefined;
  const availableCoursesForSubject = courses.filter(
    (c) => c.subjectId === subjectId
  );

  return (
    <div className="space-y-4">
      {/* Top actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'a_faire', label: 'À faire' },
              { id: 'en_cours', label: 'En cours' },
              { id: 'termine', label: 'Terminé' },
            ] as const
          ).map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-[#161B22] dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMethodTarget(null)}
            className="flex-1 sm:flex-none min-h-[42px] px-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lightbulb className="w-4 h-4 shrink-0" />
            Aide aux devoirs (Méthode)
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="min-h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Ajouter
          </button>
        </div>
      </div>

      {/* Homework list */}
      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((hw) => {
            const subj = getSubject(hw.subjectId);
            const linkedCourse = getCourse(hw.courseId);
            const done = hw.status === 'termine';
            const urgent = !done && (isUrgentDate(hw.dueDate) || daysUntil(hw.dueDate) < 0);

            return (
              <div
                key={hw.id}
                className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => cycleStatus(hw)}
                    aria-label={`Changer le statut (${STATUS_LABELS[hw.status]})`}
                    title="Cliquer pour changer le statut"
                    className={`min-h-[40px] min-w-[40px] -ml-1.5 -mt-1 flex items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0 ${
                      done
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : hw.status === 'en_cours'
                        ? 'text-amber-500'
                        : 'text-slate-400 hover:text-indigo-600'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : hw.status === 'en_cours' ? (
                      <Clock className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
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
                            ? 'font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1'
                            : ''
                        }
                      >
                        {urgent && <AlertTriangle className="w-3.5 h-3.5" />}
                        Pour le {formatShortDate(hw.dueDate)} ({formatCountdown(hw.dueDate)})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          hw.priority === 'haute'
                            ? 'font-semibold text-rose-600 dark:text-rose-400'
                            : hw.priority === 'moyenne'
                            ? 'font-medium text-amber-600 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        Priorité {PRIORITY_LABELS[hw.priority]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{STATUS_LABELS[hw.status]}</span>
                    </p>

                    <h3
                      className={`mt-1 text-base font-bold ${
                        done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {hw.title}
                    </h3>

                    {hw.instructions && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {hw.instructions}
                      </p>
                    )}

                    {linkedCourse && (
                      <button
                        type="button"
                        onClick={() => onOpenCourse(linkedCourse.id)}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Cours associé : {linkedCourse.title}
                      </button>
                    )}
                  </div>
                </div>

                {/* Action strip */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setMethodTarget(hw)}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    Aide aux devoirs (Méthode)
                  </button>

                  <div className="flex items-center gap-1">
                    <select
                      aria-label="Statut du devoir"
                      value={hw.status}
                      onChange={(e) =>
                        onSetStatus(hw.id, e.target.value as HomeworkStatus)
                      }
                      className="min-h-[36px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1117] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <option value="a_faire">À faire</option>
                      <option value="en_cours">En cours</option>
                      <option value="termine">Terminé</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => openEditForm(hw)}
                      aria-label="Modifier le devoir"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(hw)}
                      aria-label="Supprimer le devoir"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-10 text-center">
          <ClipboardList className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Aucun devoir affiché
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ajoute tes prochains exercices pour ne jamais rien oublier.
          </p>
          <button
            type="button"
            onClick={openNewForm}
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ajouter un devoir
          </button>
        </div>
      )}

      {/* Add/Edit modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Modifier le devoir' : 'Ajouter un devoir'}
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
              form="hw-form"
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {editing ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        }
      >
        <form id="hw-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="hw-subject"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Matière
              </label>
              <select
                id="hw-subject"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setCourseId('');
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
                htmlFor="hw-due"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Date de rendu
              </label>
              <input
                id="hw-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="hw-title"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Titre
            </label>
            <input
              id="hw-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Exercices 14 et 15 page 72"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="hw-instructions"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Consigne
            </label>
            <textarea
              id="hw-instructions"
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Détails donnés par le professeur..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="hw-priority"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Priorité
              </label>
              <select
                id="hw-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as HomeworkPriority)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="basse">Basse</option>
                <option value="moyenne">Moyenne</option>
                <option value="haute">Haute</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="hw-status"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Statut
              </label>
              <select
                id="hw-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as HomeworkStatus)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="a_faire">À faire</option>
                <option value="en_cours">En cours</option>
                <option value="termine">Terminé</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="hw-course"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Cours associé (optionnel)
            </label>
            <select
              id="hw-course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="">Aucun cours lié</option>
              {availableCoursesForSubject.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <HomeworkMethodModal
        open={methodTarget !== undefined}
        onClose={() => setMethodTarget(undefined)}
        homework={methodTarget ?? null}
        subject={
          methodTarget ? getSubject(methodTarget.subjectId) : undefined
        }
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer ce devoir ?"
        description={`Le devoir « ${deleting?.title ?? ''} » sera supprimé définitivement.`}
        onConfirm={() => {
          if (deleting) onDeleteHomework(deleting.id);
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
