import {
  ArrowLeft,
  Check,
  Edit3,
  FileText,
  HelpCircle,
  Layers,
  Mic,
  Network,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Course, CourseImage, CourseToolsData, Subject } from '../types';
import { formatRelativeCreated } from '../utils/dates';
import { ConfirmDialog } from './Modal';
import { SubjectIcon } from './SubjectIcon';
import { AudioDictationTool } from './tools/AudioDictationTool';
import { FicheTool } from './tools/FicheTool';
import { FlashcardsTool } from './tools/FlashcardsTool';
import { QuizTool } from './tools/QuizTool';
import { SchemaTool } from './tools/SchemaTool';

interface CourseDetailViewProps {
  course: Course;
  subject?: Subject;
  toolsData: CourseToolsData;
  onUpdateTools: (courseId: string, patch: Partial<CourseToolsData>) => void;
  onActivityReward: (
    courseId: string,
    subjectId: string,
    kind: 'fiche' | 'flashcards' | 'quiz' | 'schema' | 'dictation',
    xp: number,
    options?: { onlyOncePerDayKey?: string; silentToast?: boolean }
  ) => { xpAwarded: number; boostedExamTitles: string[] };
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onBack: () => void;
  onEdit: (course: Course) => void;
  onDelete: (courseId: string) => void;
}

type ToolId = 'fiche' | 'flashcards' | 'quiz' | 'schema' | 'audio';

const TOOL_TABS: Array<{
  id: ToolId;
  label: string;
  shortLabel: string;
  gradient: string;
  Icon: typeof FileText;
}> = [
  {
    id: 'fiche',
    label: 'Fiche de révision',
    shortLabel: 'Fiche',
    gradient: 'from-blue-600 to-indigo-600',
    Icon: FileText,
  },
  {
    id: 'flashcards',
    label: 'Flashcards',
    shortLabel: 'Cartes',
    gradient: 'from-violet-600 to-fuchsia-600',
    Icon: Layers,
  },
  {
    id: 'quiz',
    label: 'Quiz',
    shortLabel: 'Quiz',
    gradient: 'from-rose-500 to-orange-500',
    Icon: HelpCircle,
  },
  {
    id: 'schema',
    label: 'Schéma',
    shortLabel: 'Schéma',
    gradient: 'from-cyan-500 to-emerald-500',
    Icon: Network,
  },
  {
    id: 'audio',
    label: 'Écouter / Dictée',
    shortLabel: 'Audio',
    gradient: 'from-amber-500 to-rose-500',
    Icon: Mic,
  },
];

export function CourseDetailView({
  course,
  subject,
  toolsData,
  onUpdateTools,
  onActivityReward,
  onToast,
  onBack,
  onEdit,
  onDelete,
}: CourseDetailViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<CourseImage | null>(null);
  const [activeTool, setActiveTool] = useState<ToolId>('fiche');

  const hasSavedData = (id: ToolId): boolean => {
    if (id === 'fiche') return Boolean(toolsData.fiche);
    if (id === 'flashcards') return (toolsData.flashcards?.length ?? 0) > 0;
    if (id === 'quiz') return Boolean(toolsData.lastQuiz);
    if (id === 'schema') return Boolean(toolsData.schema);
    if (id === 'audio')
      return Boolean(toolsData.eveningSummary || toolsData.dictation);
    return false;
  };

  const accentColor = subject?.color ?? '#4F46E5';

  return (
    <div className="space-y-6 pb-8">
      {/* Navigation & actions */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] -ml-2 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(course)}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161B22] text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Modifier
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label="Supprimer le cours"
            className="min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#161B22] text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Supprimer</span>
          </button>
        </div>
      </div>

      {/* Main course card with subtle subject gradient banner */}
      <article className="rounded-3xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div
          className="px-5 py-5 sm:px-6"
          style={{
            background: `linear-gradient(135deg, ${accentColor}1F 0%, ${accentColor}08 60%, transparent 100%)`,
          }}
        >
          <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            {subject && (
              <span
                className="w-7 h-7 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                style={{ backgroundColor: subject.color }}
              >
                <SubjectIcon icon={subject.icon} className="w-4 h-4" />
              </span>
            )}
            <span className="font-bold" style={{ color: accentColor }}>
              {subject?.name ?? 'Matière'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Mis à jour le{' '}
              {formatRelativeCreated(course.updatedAt || course.createdAt)}
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
            {course.title}
          </h1>
        </div>

        <div className="px-5 pb-6 sm:px-6">
          {course.content ? (
            <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700 dark:text-slate-200 max-w-3xl">
              {course.content}
            </div>
          ) : (
            <p className="text-sm italic text-slate-500 dark:text-slate-400">
              Aucun texte écrit pour ce cours. Les outils intelligents analyseront tes photos jointes !
            </p>
          )}

          {course.images.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3 tabular-nums">
                Photos jointes ({course.images.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {course.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setLightboxImage(img)}
                    className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:opacity-95 transition-opacity cursor-zoom-in"
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>

      {/* Interactive Revision Tools Hub */}
      <section className="rounded-3xl bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-5 pt-5 pb-4 sm:px-6 bg-gradient-to-r from-blue-500/8 via-violet-500/8 to-rose-500/8 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Outils de révision intelligents
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Connectés au texte et aux photos de ce cours · Tout est sauvegardé automatiquement.
          </p>

          {/* Tool selector grid */}
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 gap-2">
            {TOOL_TABS.map(({ id, label, shortLabel, gradient, Icon }) => {
              const isActive = activeTool === id;
              const saved = hasSavedData(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTool(id)}
                  className={`min-h-[48px] px-2.5 py-2 rounded-2xl border flex flex-col sm:flex-row items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer relative ${
                    isActive
                      ? `bg-gradient-to-r ${gradient} text-white border-transparent shadow-md`
                      : 'bg-white dark:bg-[#0D1117] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline truncate">{label}</span>
                  <span className="lg:hidden truncate">{shortLabel}</span>
                  {saved && !isActive && (
                    <span
                      title="Support déjà généré"
                      className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center absolute -top-1 -right-1 shadow-xs"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active tool workspace */}
        <div className="p-5 sm:p-6">
          {activeTool === 'fiche' && (
            <FicheTool
              course={course}
              subject={subject}
              fiche={toolsData.fiche}
              onSaveFiche={(fiche) => onUpdateTools(course.id, { fiche })}
              onActivityReward={(kind, xp, options) =>
                onActivityReward(course.id, course.subjectId, kind, xp, options)
              }
              onToast={onToast}
            />
          )}

          {activeTool === 'flashcards' && (
            <FlashcardsTool
              course={course}
              subject={subject}
              cards={toolsData.flashcards ?? []}
              onSaveCards={(flashcards) =>
                onUpdateTools(course.id, { flashcards })
              }
              onActivityReward={(kind, xp, options) =>
                onActivityReward(course.id, course.subjectId, kind, xp, options)
              }
              onToast={onToast}
            />
          )}

          {activeTool === 'quiz' && (
            <QuizTool
              course={course}
              subject={subject}
              lastQuiz={toolsData.lastQuiz}
              lastResult={toolsData.lastQuizResult}
              onSaveQuiz={(lastQuiz) => onUpdateTools(course.id, { lastQuiz })}
              onSaveResult={(lastQuizResult) =>
                onUpdateTools(course.id, { lastQuizResult })
              }
              onActivityReward={(kind, xp, options) =>
                onActivityReward(course.id, course.subjectId, kind, xp, options)
              }
              onToast={onToast}
            />
          )}

          {activeTool === 'schema' && (
            <SchemaTool
              course={course}
              subject={subject}
              schema={toolsData.schema}
              onSaveSchema={(schema) => onUpdateTools(course.id, { schema })}
              onActivityReward={(kind, xp, options) =>
                onActivityReward(course.id, course.subjectId, kind, xp, options)
              }
              onToast={onToast}
            />
          )}

          {activeTool === 'audio' && (
            <AudioDictationTool
              course={course}
              subject={subject}
              fiche={toolsData.fiche}
              eveningSummary={toolsData.eveningSummary}
              dictation={toolsData.dictation}
              missedWords={toolsData.missedWords ?? []}
              onSaveEveningSummary={(eveningSummary) =>
                onUpdateTools(course.id, { eveningSummary })
              }
              onSaveDictation={(dictation) =>
                onUpdateTools(course.id, { dictation })
              }
              onSaveMissedWords={(missedWords) =>
                onUpdateTools(course.id, { missedWords })
              }
              onActivityReward={(kind, xp, options) =>
                onActivityReward(course.id, course.subjectId, kind, xp, options)
              }
              onToast={onToast}
            />
          )}
        </div>
      </section>

      {/* Lightbox for photos */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Aperçu de la photo"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Fermer l’aperçu"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage.dataUrl}
            alt={lightboxImage.name}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88dvh] rounded-xl object-contain"
          />
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={confirmDelete}
        title="Supprimer ce cours ?"
        description={`Le cours « ${course.title} », ses photos et ses outils de révision générés seront définitivement supprimés de cet appareil.`}
        onConfirm={() => {
          onDelete(course.id);
          onBack();
        }}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}
