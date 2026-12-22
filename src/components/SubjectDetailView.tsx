import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Course, Exam, Homework, Subject } from '../types';
import {
  formatCountdown,
  formatRelativeCreated,
  formatShortDate,
  isUrgentDate,
} from '../utils/dates';
import { ConfirmDialog } from './Modal';
import { SubjectIcon } from './SubjectIcon';

interface SubjectDetailViewProps {
  subject: Subject;
  courses: Course[];
  homeworks: Homework[];
  exams: Exam[];
  onBack: () => void;
  onAddCourse: (subjectId: string) => void;
  onOpenCourse: (courseId: string) => void;
  onGoToHomeworks: () => void;
  onGoToExams: () => void;
  onToggleHomeworkDone: (hw: Homework) => void;
  onDeleteSubject: (subjectId: string) => void;
}

export function SubjectDetailView({
  subject,
  courses,
  homeworks,
  exams,
  onBack,
  onAddCourse,
  onOpenCourse,
  onGoToHomeworks,
  onGoToExams,
  onToggleHomeworkDone,
  onDeleteSubject,
}: SubjectDetailViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const subjCourses = courses.filter((c) => c.subjectId === subject.id);
  const subjHomeworks = homeworks
    .filter((h) => h.subjectId === subject.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const subjExams = exams
    .filter((e) => e.subjectId === subject.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] -ml-2 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Matières
        </button>

        {!subject.isDefault && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Supprimer
          </button>
        )}
      </div>

      {/* Header card */}
      <section
        className="rounded-3xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs"
        style={{
          backgroundImage: `linear-gradient(135deg, ${subject.color}24 0%, ${subject.color}08 55%, transparent 100%)`,
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
            style={{ backgroundColor: subject.color }}
          >
            <SubjectIcon icon={subject.icon} className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {subject.name}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {subjCourses.length} cours · {subjHomeworks.filter((h) => h.status !== 'termine').length} devoir(s) à faire · {subjExams.length} contrôle(s)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddCourse(subject.id)}
          className="min-h-[44px] px-4 rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:brightness-110 shadow-md transition-all cursor-pointer shrink-0"
          style={{ backgroundColor: subject.color }}
        >
          <Plus className="w-4 h-4" />
          Ajouter un cours
        </button>
      </section>

      {/* Courses section */}
      <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-slate-400" />
            Cours
          </h2>
          <button
            type="button"
            onClick={() => onAddCourse(subject.id)}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            + Ajouter
          </button>
        </div>

        {subjCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {subjCourses.map((course) => (
              <button
                key={course.id}
                type="button"
                onClick={() => onOpenCourse(course.id)}
                className="text-left rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117]/60 p-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                    {course.title}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    {formatRelativeCreated(course.updatedAt || course.createdAt)}
                  </span>
                </div>
                {course.content && (
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {course.content}
                  </p>
                )}
                {course.images.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" />
                    {course.images.length} photo{course.images.length > 1 ? 's' : ''}
                  </p>
                )}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            Aucun cours enregistré dans cette matière pour l’instant.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Homeworks */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-slate-400" />
              Devoirs
            </h2>
            <button
              type="button"
              onClick={onGoToHomeworks}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Gérer
            </button>
          </div>
          {subjHomeworks.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjHomeworks.map((hw) => {
                const done = hw.status === 'termine';
                const urgent = !done && isUrgentDate(hw.dueDate);
                return (
                  <li key={hw.id} className="py-2.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleHomeworkDone(hw)}
                      aria-label="Changer le statut du devoir"
                      className={`min-h-[38px] min-w-[38px] -ml-1.5 flex items-center justify-center rounded-xl cursor-pointer ${
                        done
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 hover:text-emerald-600'
                      }`}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold truncate ${
                          done
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {hw.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className={urgent ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>
                          {formatShortDate(hw.dueDate)} · {formatCountdown(hw.dueDate)}
                        </span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
              Aucun devoir enregistré.
            </p>
          )}
        </section>

        {/* Exams */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-slate-400" />
              Contrôles
            </h2>
            <button
              type="button"
              onClick={onGoToExams}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Gérer
            </button>
          </div>
          {subjExams.length > 0 ? (
            <ul className="space-y-3">
              {subjExams.map((exam) => {
                const urgent = isUrgentDate(exam.date);
                return (
                  <li
                    key={exam.id}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {exam.title}
                      </p>
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 flex items-center gap-1 ${
                          urgent
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {urgent && <AlertTriangle className="w-3.5 h-3.5" />}
                        {formatCountdown(exam.date)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                          style={{ width: `${exam.preparation}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                        {exam.preparation}%
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
              Aucun contrôle planifié.
            </p>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Supprimer « ${subject.name} » ?`}
        description="Tous les cours, devoirs, contrôles et séances liés à cette matière seront également supprimés."
        onConfirm={() => {
          onDeleteSubject(subject.id);
          onBack();
        }}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}
