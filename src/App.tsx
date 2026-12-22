/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Award, Plus } from 'lucide-react';
import { useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CourseDetailView } from './components/CourseDetailView';
import { CourseFormModal } from './components/CourseFormModal';
import { CoursesView } from './components/CoursesView';
import { HomeView } from './components/HomeView';
import { Modal } from './components/Modal';
import { OrganisationView } from './components/OrganisationView';
import { ProgressionView } from './components/ProgressionView';
import { SubjectDetailView } from './components/SubjectDetailView';
import { SubjectsView } from './components/SubjectsView';
import { ToastContainer } from './components/Toast';
import { TopBar } from './components/TopBar';
import { useReviseStore } from './hooks/useReviseStore';
import { Course, Homework, MainTab, OrgTab } from './types';

export default function App() {
  const store = useReviseStore();
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [activeOrgTab, setActiveOrgTab] = useState<OrgTab>('devoirs');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(
    null
  );
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [showProgression, setShowProgression] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [defaultCourseSubjectId, setDefaultCourseSubjectId] = useState<
    string | undefined
  >(undefined);

  const navigateTab = (tab: MainTab, orgTab?: OrgTab) => {
    setSelectedCourseId(null);
    setSelectedSubjectId(null);
    setShowProgression(false);
    setActiveTab(tab);
    if (orgTab) setActiveOrgTab(orgTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSubject = (subjectId: string) => {
    setSelectedCourseId(null);
    setShowProgression(false);
    setSelectedSubjectId(subjectId);
    setActiveTab('subjects');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCourse = (courseId: string) => {
    setShowProgression(false);
    setSelectedCourseId(courseId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProgression = () => {
    setSelectedCourseId(null);
    setSelectedSubjectId(null);
    setShowProgression(true);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAddCourse = (subjectId?: string) => {
    setEditingCourse(null);
    setDefaultCourseSubjectId(subjectId);
    setCourseModalOpen(true);
  };

  const openEditCourse = (course: Course) => {
    setEditingCourse(course);
    setDefaultCourseSubjectId(course.subjectId);
    setCourseModalOpen(true);
  };

  const handleSaveCourse = (
    payload: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      store.updateCourse(editingId, payload);
    } else {
      const created = store.addCourse(payload);
      setShowProgression(false);
      setSelectedCourseId(created.id);
      setActiveTab('courses');
    }
  };

  const handleToggleHomeworkDone = (hw: Homework) => {
    store.setHomeworkStatus(
      hw.id,
      hw.status === 'termine' ? 'a_faire' : 'termine'
    );
  };

  const activeCourse = selectedCourseId
    ? store.getCourseById(selectedCourseId)
    : undefined;
  const activeSubject =
    selectedSubjectId && !activeCourse
      ? store.getSubjectById(selectedSubjectId)
      : undefined;

  const showAddCourseFab =
    !activeCourse &&
    !showProgression &&
    (activeTab === 'home' || activeTab === 'courses');

  return (
    <div className="min-h-dvh flex flex-col bg-[#F6F7FA] dark:bg-[#0D1117] text-slate-900 dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => navigateTab(tab)}
        theme={store.theme}
        onToggleTheme={store.toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-20 md:pb-10">
        {activeCourse ? (
          <CourseDetailView
            course={activeCourse}
            subject={store.getSubjectById(activeCourse.subjectId)}
            toolsData={store.data.courseTools[activeCourse.id] ?? {}}
            onUpdateTools={store.updateCourseTools}
            onActivityReward={store.recordRevisionActivity}
            onToast={store.pushToast}
            onBack={() => setSelectedCourseId(null)}
            onEdit={openEditCourse}
            onDelete={store.deleteCourse}
          />
        ) : showProgression ? (
          <ProgressionView
            data={store.data}
            onBack={() => setShowProgression(false)}
            onToggleCompanion={store.toggleCompanion}
          />
        ) : activeSubject ? (
          <SubjectDetailView
            subject={activeSubject}
            courses={store.data.courses}
            homeworks={store.data.homeworks}
            exams={store.data.exams}
            onBack={() => setSelectedSubjectId(null)}
            onAddCourse={(subjId) => openAddCourse(subjId)}
            onOpenCourse={openCourse}
            onGoToHomeworks={() => navigateTab('organisation', 'devoirs')}
            onGoToExams={() => navigateTab('organisation', 'controles')}
            onToggleHomeworkDone={handleToggleHomeworkDone}
            onDeleteSubject={store.deleteSubject}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            studentName={store.data.studentName}
            onUpdateName={store.setStudentName}
            todayMood={store.todayMood}
            onSelectMood={store.setMood}
            gamification={store.data.gamification}
            onOpenProgression={openProgression}
            subjects={store.data.subjects}
            courses={store.data.courses}
            homeworks={store.data.homeworks}
            exams={store.data.exams}
            onOpenSubject={openSubject}
            onOpenCourse={openCourse}
            onAddCourse={() => openAddCourse()}
            onNavigate={navigateTab}
            onToggleHomeworkDone={handleToggleHomeworkDone}
            onExamPreparationChange={store.setExamPreparation}
          />
        ) : activeTab === 'subjects' ? (
          <SubjectsView
            subjects={store.data.subjects}
            courses={store.data.courses}
            homeworks={store.data.homeworks}
            exams={store.data.exams}
            onOpenSubject={openSubject}
            onAddSubject={store.addSubject}
          />
        ) : activeTab === 'courses' ? (
          <CoursesView
            subjects={store.data.subjects}
            courses={store.data.courses}
            onAddCourse={openAddCourse}
            onOpenCourse={openCourse}
          />
        ) : (
          <OrganisationView
            activeOrgTab={activeOrgTab}
            onSelectOrgTab={setActiveOrgTab}
            subjects={store.data.subjects}
            courses={store.data.courses}
            homeworks={store.data.homeworks}
            exams={store.data.exams}
            sessions={store.data.sessions}
            onAddHomework={store.addHomework}
            onUpdateHomework={store.updateHomework}
            onSetHomeworkStatus={store.setHomeworkStatus}
            onDeleteHomework={store.deleteHomework}
            onAddExam={store.addExam}
            onUpdateExam={store.updateExam}
            onSetExamPreparation={store.setExamPreparation}
            onDeleteExam={store.deleteExam}
            onAddSession={store.addSession}
            onToggleSessionDone={store.toggleSessionDone}
            onDeleteSession={store.deleteSession}
            onOpenCourse={openCourse}
          />
        )}
      </main>

      {/* Prominent "+" Floating Action Button to add a course */}
      {showAddCourseFab && (
        <button
          type="button"
          onClick={() => openAddCourse()}
          aria-label="Ajouter un cours"
          title="Ajouter un cours"
          className="fixed right-4 bottom-20 md:right-8 md:bottom-8 z-30 h-14 px-4 md:px-5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 active:scale-95 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 flex items-center gap-2 transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" strokeWidth={2.5} />
          <span className="hidden sm:inline">Nouveau cours</span>
        </button>
      )}

      <BottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => navigateTab(tab)}
      />

      <CourseFormModal
        open={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        subjects={store.data.subjects}
        initialCourse={editingCourse}
        defaultSubjectId={defaultCourseSubjectId}
        onSave={handleSaveCourse}
        onErrorToast={(msg) => store.pushToast(msg, 'error')}
      />

      {/* Settings modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Paramètres"
        maxWidthClass="sm:max-w-sm"
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-bold cursor-pointer"
            >
              Fermer
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <label className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D1117] cursor-pointer">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Compagnon virtuel Lumo
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Affiche le petit compagnon évolutif et ses encouragements sur l’accueil.
              </p>
            </div>
            <input
              type="checkbox"
              checked={store.data.gamification.companionEnabled}
              onChange={(e) => store.toggleCompanion(e.target.checked)}
              className="w-5 h-5 mt-0.5 accent-indigo-600 rounded shrink-0"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              openProgression();
            }}
            className="w-full min-h-[44px] px-4 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Award className="w-4 h-4" />
            Voir ma progression et mes badges
          </button>
        </div>
      </Modal>

      <ToastContainer toasts={store.toasts} onDismiss={store.dismissToast} />
    </div>
  );
}
