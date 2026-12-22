import {
  Course,
  Exam,
  Homework,
  HomeworkStatus,
  OrgTab,
  RevisionSession,
  Subject,
} from '../types';
import { ExamsTab } from './ExamsTab';
import { HomeworkTab } from './HomeworkTab';
import { PlanningTab } from './PlanningTab';

interface OrganisationViewProps {
  activeOrgTab: OrgTab;
  onSelectOrgTab: (tab: OrgTab) => void;
  subjects: Subject[];
  courses: Course[];
  homeworks: Homework[];
  exams: Exam[];
  sessions: RevisionSession[];
  onAddHomework: (input: Omit<Homework, 'id' | 'createdAt'>) => void;
  onUpdateHomework: (
    id: string,
    updates: Partial<Omit<Homework, 'id' | 'createdAt'>>
  ) => void;
  onSetHomeworkStatus: (id: string, status: HomeworkStatus) => void;
  onDeleteHomework: (id: string) => void;
  onAddExam: (input: Omit<Exam, 'id' | 'createdAt'>) => void;
  onUpdateExam: (
    id: string,
    updates: Partial<Omit<Exam, 'id' | 'createdAt'>>
  ) => void;
  onSetExamPreparation: (id: string, preparation: number) => void;
  onDeleteExam: (id: string) => void;
  onAddSession: (input: Omit<RevisionSession, 'id' | 'createdAt'>) => void;
  onToggleSessionDone: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onOpenCourse: (courseId: string) => void;
}

const TABS: Array<{ id: OrgTab; label: string }> = [
  { id: 'devoirs', label: 'Devoirs' },
  { id: 'controles', label: 'Contrôles' },
  { id: 'planning', label: 'Planning' },
];

export function OrganisationView({
  activeOrgTab,
  onSelectOrgTab,
  subjects,
  courses,
  homeworks,
  exams,
  sessions,
  onAddHomework,
  onUpdateHomework,
  onSetHomeworkStatus,
  onDeleteHomework,
  onAddExam,
  onUpdateExam,
  onSetExamPreparation,
  onDeleteExam,
  onAddSession,
  onToggleSessionDone,
  onDeleteSession,
  onOpenCourse,
}: OrganisationViewProps) {
  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Organisation
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Gère tes devoirs, prépare tes contrôles et planifie tes révisions.
        </p>
      </div>

      {/* Segmented sub-tabs */}
      <div
        role="tablist"
        aria-label="Sections d’organisation"
        className="grid grid-cols-3 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 max-w-md"
      >
        {TABS.map((tab) => {
          const active = activeOrgTab === tab.id;
          const activeGrad =
            tab.id === 'devoirs'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
              : tab.id === 'controles'
              ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm'
              : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm';
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectOrgTab(tab.id)}
              className={`min-h-[40px] rounded-xl text-sm font-bold transition-all cursor-pointer ${
                active
                  ? activeGrad
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeOrgTab === 'devoirs' && (
        <HomeworkTab
          subjects={subjects}
          courses={courses}
          homeworks={homeworks}
          onAddHomework={onAddHomework}
          onUpdateHomework={onUpdateHomework}
          onSetStatus={onSetHomeworkStatus}
          onDeleteHomework={onDeleteHomework}
          onOpenCourse={onOpenCourse}
        />
      )}

      {activeOrgTab === 'controles' && (
        <ExamsTab
          subjects={subjects}
          courses={courses}
          exams={exams}
          onAddExam={onAddExam}
          onUpdateExam={onUpdateExam}
          onSetPreparation={onSetExamPreparation}
          onDeleteExam={onDeleteExam}
          onOpenCourse={onOpenCourse}
        />
      )}

      {activeOrgTab === 'planning' && (
        <PlanningTab
          subjects={subjects}
          courses={courses}
          homeworks={homeworks}
          exams={exams}
          sessions={sessions}
          onAddSession={onAddSession}
          onToggleSessionDone={onToggleSessionDone}
          onDeleteSession={onDeleteSession}
        />
      )}
    </div>
  );
}
