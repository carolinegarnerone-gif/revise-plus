import { BookOpen, Image as ImageIcon, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Course, Subject } from '../types';
import { formatRelativeCreated } from '../utils/dates';
import { SubjectIcon } from './SubjectIcon';

interface CoursesViewProps {
  subjects: Subject[];
  courses: Course[];
  onAddCourse: (defaultSubjectId?: string) => void;
  onOpenCourse: (courseId: string) => void;
}

export function CoursesView({
  subjects,
  courses,
  onAddCourse,
  onOpenCourse,
}: CoursesViewProps) {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const getSubject = (id: string) => subjects.find((s) => s.id === id);

  const filtered = [...courses]
    .filter((c) => {
      if (subjectFilter !== 'all' && c.subjectId !== subjectFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      const subjName = getSubject(c.subjectId)?.name.toLowerCase() ?? '';
      return (
        c.title.toLowerCase().includes(q) ||
        c.content.toLowerCase().includes(q) ||
        subjName.includes(q)
      );
    })
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Mes Cours
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {courses.length} cours enregistré{courses.length > 1 ? 's' : ''} sur ton appareil
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAddCourse(subjectFilter !== 'all' ? subjectFilter : undefined)
          }
          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Ajouter un cours
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un titre, un mot-clé ou une matière..."
          className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Effacer la recherche"
            className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Subject filter buttons */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSubjectFilter('all')}
          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
            subjectFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-[#161B22] dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
          }`}
        >
          Toutes ({courses.length})
        </button>
        {subjects.map((subj) => {
          const active = subjectFilter === subj.id;
          const count = courses.filter((c) => c.subjectId === subj.id).length;
          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSubjectFilter(subj.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border inline-flex items-center gap-1.5 ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-[#161B22] dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
              }`}
              style={active ? { backgroundColor: subj.color } : undefined}
            >
              <span>{subj.name}</span>
              <span className="opacity-75 tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Courses grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((course) => {
            const subj = getSubject(course.subjectId);
            const cover = course.images[0]?.dataUrl;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => onOpenCourse(course.id)}
                className="text-left rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col cursor-pointer"
                style={
                  subj
                    ? {
                        backgroundImage: `linear-gradient(160deg, ${subj.color}12 0%, transparent 55%)`,
                      }
                    : undefined
                }
              >
                {cover && (
                  <div className="h-36 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                    <img
                      src={cover}
                      alt={course.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      {subj && (
                        <span
                          className="w-5 h-5 rounded-md flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: subj.color }}
                        >
                          <SubjectIcon icon={subj.icon} className="w-3 h-3" />
                        </span>
                      )}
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
                    </div>
                    <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                      {course.title}
                    </h2>
                    {course.content && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                        {course.content}
                      </p>
                    )}
                  </div>

                  {course.images.length > 0 && (
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5 tabular-nums">
                      <ImageIcon className="w-3.5 h-3.5" />
                      {course.images.length} photo{course.images.length > 1 ? 's' : ''} jointe{course.images.length > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-10 text-center">
          <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {courses.length === 0
              ? 'Aucun cours pour le moment'
              : 'Aucun résultat trouvé'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {courses.length === 0
              ? 'Ajoute un cours écrit ou photographie les pages de ton cahier pour centraliser tes révisions.'
              : 'Essaie un autre mot-clé ou affiche toutes les matières.'}
          </p>
          <button
            type="button"
            onClick={() =>
              onAddCourse(subjectFilter !== 'all' ? subjectFilter : undefined)
            }
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ajouter un cours
          </button>
        </div>
      )}
    </div>
  );
}
