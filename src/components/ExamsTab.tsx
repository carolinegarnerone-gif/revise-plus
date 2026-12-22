import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Course, Exam, Subject } from '../types';
import {
  formatCountdown,
  formatShortDate,
  getTodayISO,
  isUrgentDate,
} from '../utils/dates';
import { ConfirmDialog, Modal } from './Modal';

interface ExamsTabProps {
  subjects: Subject[];
  courses: Course[];
  exams: Exam[];
  onAddExam: (input: Omit<Exam, 'id' | 'createdAt'>) => void;
  onUpdateExam: (
    id: string,
    updates: Partial<Omit<Exam, 'id' | 'createdAt'>>
  ) => void;
  onSetPreparation: (id: string, preparation: number) => void;
  onDeleteExam: (id: string) => void;
  onOpenCourse: (courseId: string) => void;
}

export function ExamsTab({
  subjects,
  courses,
  exams,
  onAddExam,
  onUpdateExam,
  onSetPreparation,
  onDeleteExam,
  onOpenCourse,
}: ExamsTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [deleting, setDeleting] = useState<Exam | null>(null);

  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'math');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [keyConcepts, setKeyConcepts] = useState('');
  const [instructions, setInstructions] = useState('');
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [preparation, setPreparation] = useState(0);

  const openNewForm = () => {
    setEditing(null);
    setSubjectId(subjects[0]?.id || 'math');
    setTitle('');
    setDate(getTodayISO());
    setKeyConcepts('');
    setInstructions('');
    setCourseIds([]);
    setPreparation(0);
    setFormOpen(true);
  };

  const openEditForm = (exam: Exam) => {
    setEditing(exam);
    setSubjectId(exam.subjectId);
    setTitle(exam.title);
    setDate(exam.date);
    setKeyConcepts(exam.keyConcepts);
    setInstructions(exam.instructions);
    setCourseIds(exam.courseIds);
    setPreparation(exam.preparation);
    setFormOpen(true);
  };

  const toggleCourseId = (id: string) => {
    setCourseIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    const payload = {
      subjectId,
      title: title.trim(),
      date,
      keyConcepts: keyConcepts.trim(),
      instructions: instructions.trim(),
      courseIds,
      preparation,
    };
    if (editing) {
      onUpdateExam(editing.id, payload);
    } else {
      onAddExam(payload);
    }
    setFormOpen(false);
  };

  const sorted = [...exams].sort((a, b) => a.date.localeCompare(b.date));
  const getSubject = (id: string) => subjects.find((s) => s.id === id);
  const subjectCourses = courses.filter((c) => c.subjectId === subjectId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
          {exams.length} contrôle{exams.length > 1 ? 's' : ''} enregistré{exams.length > 1 ? 's' : ''}
        </p>
        <button
          type="button"
          onClick={openNewForm}
          className="min-h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Ajouter un contrôle
        </button>
      </div>

      {sorted.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sorted.map((exam) => {
            const subj = getSubject(exam.subjectId);
            const urgent = isUrgentDate(exam.date);
            const linkedCourses = exam.courseIds
              .map((cid) => courses.find((c) => c.id === cid))
              .filter((c): c is Course => Boolean(c));

            return (
              <div
                key={exam.id}
                className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span
                        className="font-semibold"
                        style={{ color: subj?.color ?? '#4F46E5' }}
                      >
                        {subj?.name ?? 'Matière'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(exam.date)}</span>
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      {exam.title}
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
                    {formatCountdown(exam.date)}
                  </span>
                </div>

                {(exam.keyConcepts || exam.instructions) && (
                  <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {exam.keyConcepts && (
                      <p>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          Notions clés :
                        </span>{' '}
                        {exam.keyConcepts}
                      </p>
                    )}
                    {exam.instructions && (
                      <p>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          Consignes :
                        </span>{' '}
                        {exam.instructions}
                      </p>
                    )}
                  </div>
                )}

                {linkedCourses.length > 0 && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                    {linkedCourses.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenCourse(c.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {c.title}
                      </button>
                    ))}
                  </div>
                )}

                {/* Interactive preparation slider */}
                <div className="pt-1">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Objectif de préparation
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        exam.preparation === 100
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {exam.preparation} %
                      {exam.preparation === 100 ? ' · Prêt' : ''}
                    </span>
                  </div>

                  <div className="relative h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`absolute inset-y-0 left-0 rounded-full ${
                        exam.preparation === 100
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : 'bg-gradient-to-r from-blue-500 via-violet-500 to-rose-500'
                      }`}
                      style={{ width: `${exam.preparation}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={exam.preparation}
                      onChange={(e) =>
                        onSetPreparation(exam.id, Number(e.target.value))
                      }
                      aria-label={`Préparation pour ${exam.title}`}
                      className="prep-slider absolute top-0 inset-x-0 w-full"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSetPreparation(exam.id, exam.preparation - 10)
                        }
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 tabular-nums cursor-pointer"
                      >
                        -10%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSetPreparation(exam.id, exam.preparation + 10)
                        }
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 tabular-nums cursor-pointer"
                      >
                        +10%
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(exam)}
                        aria-label="Modifier le contrôle"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(exam)}
                        aria-label="Supprimer le contrôle"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-10 text-center">
          <CalendarClock className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Aucun contrôle planifié
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ajoute tes évaluations et brevets blancs pour suivre ton compte à rebours et ta préparation.
          </p>
          <button
            type="button"
            onClick={openNewForm}
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ajouter un contrôle
          </button>
        </div>
      )}

      {/* Add/Edit modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Modifier le contrôle' : 'Ajouter un contrôle'}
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
              form="exam-form"
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {editing ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        }
      >
        <form id="exam-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="exam-subject"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Matière
              </label>
              <select
                id="exam-subject"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setCourseIds([]);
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
                htmlFor="exam-date"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Date du contrôle
              </label>
              <input
                id="exam-date"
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
              htmlFor="exam-title"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Titre
            </label>
            <input
              id="exam-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. DS n°3 — Fractions et probabilités"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="exam-concepts"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Notions clés
            </label>
            <textarea
              id="exam-concepts"
              rows={2}
              value={keyConcepts}
              onChange={(e) => setKeyConcepts(e.target.value)}
              placeholder="Ex. Addition de fractions, arbre de probabilités..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="exam-instructions"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Consignes du professeur
            </label>
            <textarea
              id="exam-instructions"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Ex. Calculatrice autorisée, durée 1h..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {subjectCourses.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                Cours associés
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {subjectCourses.map((c) => {
                  const checked = courseIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCourseId(c.id)}
                        className="w-4 h-4 accent-indigo-600 rounded"
                      />
                      <span className="text-sm text-slate-800 dark:text-slate-200 truncate">
                        {c.title}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Préparation actuelle
              </span>
              <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {preparation} %
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={preparation}
              onChange={(e) => setPreparation(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer ce contrôle ?"
        description={`Le contrôle « ${deleting?.title ?? ''} » sera supprimé définitivement.`}
        onConfirm={() => {
          if (deleting) onDeleteExam(deleting.id);
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
