import { ChevronRight, Plus, Search, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  COLOR_PALETTE,
  ICON_CHOICES,
  SUBJECT_SUGGESTIONS,
} from '../constants/defaults';
import { Course, Exam, Homework, Subject, SubjectIconKey } from '../types';
import { Modal } from './Modal';
import { SubjectIcon } from './SubjectIcon';

interface SubjectsViewProps {
  subjects: Subject[];
  courses: Course[];
  homeworks: Homework[];
  exams: Exam[];
  onOpenSubject: (subjectId: string) => void;
  onAddSubject: (input: Omit<Subject, 'id' | 'isDefault'>) => Subject | null;
}

export function SubjectsView({
  subjects,
  courses,
  homeworks,
  exams,
  onOpenSubject,
  onAddSubject,
}: SubjectsViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customColor, setCustomColor] = useState(COLOR_PALETTE[1].hex);
  const [customIcon, setCustomIcon] = useState<SubjectIconKey>('graduation-cap');

  const filtered = subjects.filter((s) =>
    s.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const availableSuggestions = SUBJECT_SUGGESTIONS.filter(
    (sug) =>
      !subjects.some((s) => s.name.toLowerCase() === sug.name.toLowerCase()) &&
      (search.trim() === '' ||
        sug.name.toLowerCase().includes(search.trim().toLowerCase()))
  );

  const handleCreateCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const created = onAddSubject({
      name: customName.trim(),
      color: customColor,
      icon: customIcon,
    });
    if (created) {
      setCustomName('');
      setModalOpen(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Matières
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ouvre une matière pour retrouver ses cours, devoirs et contrôles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 hover:brightness-110 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-violet-500/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nouvelle matière
        </button>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une matière..."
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

      {/* Active subjects grid */}
      <section>
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((subj) => {
              const courseCount = courses.filter((c) => c.subjectId === subj.id).length;
              const hwCount = homeworks.filter(
                (h) => h.subjectId === subj.id && h.status !== 'termine'
              ).length;
              const examCount = exams.filter((e) => e.subjectId === subj.id).length;

              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => onOpenSubject(subj.id)}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 hover:-translate-y-0.5 hover:shadow-md transition-all text-left cursor-pointer group"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${subj.color}1C 0%, transparent 65%)`,
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm"
                    style={{ backgroundColor: subj.color }}
                  >
                    <SubjectIcon icon={subj.icon} className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                      {subj.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                      {courseCount} cours · {hwCount} devoir{hwCount > 1 ? 's' : ''} · {examCount} contrôle{examCount > 1 ? 's' : ''}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-8 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Aucune matière ne correspond à « {search} ».
            </p>
            <button
              type="button"
              onClick={() => {
                setCustomName(search.trim());
                setModalOpen(true);
              }}
              className="mt-3 min-h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Créer « {search.trim()} »
            </button>
          </div>
        )}
      </section>

      {/* Quick suggestions */}
      {availableSuggestions.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Ajouter rapidement une matière
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Suggestions fréquentes au collège
          </p>
          <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {availableSuggestions.map((sug) => (
              <button
                key={sug.name}
                type="button"
                onClick={() => onAddSubject(sug)}
                className="min-h-[48px] px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D1117] hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: sug.color }}
                >
                  <SubjectIcon icon={sug.icon} className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate flex-1">
                  {sug.name}
                </span>
                <Plus className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Custom subject modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Créer une matière"
        subtitle="Choisis un nom, une couleur et une icône."
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="custom-subject-form"
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              Ajouter
            </button>
          </div>
        }
      >
        <form
          id="custom-subject-form"
          onSubmit={handleCreateCustom}
          className="space-y-5"
        >
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200/80 dark:border-slate-800">
            <span
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: customColor }}
            >
              <SubjectIcon icon={customIcon} className="w-5 h-5" />
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {customName.trim() || 'Aperçu de la matière'}
            </span>
          </div>

          <div>
            <label
              htmlFor="subject-name-input"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Nom de la matière
            </label>
            <input
              id="subject-name-input"
              type="text"
              required
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Ex. Allemand, Latin, EPS..."
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Couleur
            </p>
            <div className="grid grid-cols-6 gap-2.5">
              {COLOR_PALETTE.map((c) => {
                const selected = customColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setCustomColor(c.hex)}
                    aria-label={c.name}
                    title={c.name}
                    className={`h-10 rounded-xl transition-transform cursor-pointer ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#161B22] scale-105'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Icône
            </p>
            <div className="grid grid-cols-5 gap-2">
              {ICON_CHOICES.map((ic) => {
                const selected = customIcon === ic.key;
                return (
                  <button
                    key={ic.key}
                    type="button"
                    onClick={() => setCustomIcon(ic.key)}
                    aria-label={ic.label}
                    className={`min-h-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-600 dark:bg-indigo-950/60 dark:border-indigo-400 dark:text-indigo-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-[#0D1117] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <SubjectIcon icon={ic.key} className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
