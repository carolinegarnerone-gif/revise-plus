export type MainTab = 'home' | 'subjects' | 'courses' | 'organisation';
export type OrgTab = 'devoirs' | 'controles' | 'planning';

export type MoodId = 'motive' | 'fatigue' | 'stresse';

export type SubjectIconKey =
  | 'calculator'
  | 'book-open'
  | 'globe'
  | 'landmark'
  | 'flask'
  | 'leaf'
  | 'cpu'
  | 'palette'
  | 'music'
  | 'languages'
  | 'compass'
  | 'pen-tool'
  | 'dumbbell'
  | 'atom'
  | 'graduation-cap';

export interface Subject {
  id: string;
  name: string;
  color: string; // Hex color code
  icon: SubjectIconKey;
  isDefault?: boolean;
}

export interface CourseImage {
  id: string;
  dataUrl: string;
  name: string;
  addedAt: string;
}

export interface Course {
  id: string;
  subjectId: string;
  title: string;
  content: string;
  images: CourseImage[];
  createdAt: string;
  updatedAt: string;
}

export type HomeworkPriority = 'basse' | 'moyenne' | 'haute';
export type HomeworkStatus = 'a_faire' | 'en_cours' | 'termine';

export interface Homework {
  id: string;
  subjectId: string;
  title: string;
  instructions: string;
  dueDate: string; // YYYY-MM-DD
  priority: HomeworkPriority;
  status: HomeworkStatus;
  courseId?: string;
  createdAt: string;
}

export interface Exam {
  id: string;
  subjectId: string;
  title: string;
  date: string; // YYYY-MM-DD
  keyConcepts: string;
  instructions: string;
  courseIds: string[];
  preparation: number; // 0 to 100
  createdAt: string;
}

export interface RevisionSession {
  id: string;
  title: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  linkedCourseId?: string;
  linkedExamId?: string;
  notes?: string;
  done: boolean;
  createdAt: string;
}

export interface MoodState {
  mood: MoodId;
  date: string; // YYYY-MM-DD
}

export interface RevisionSheet {
  title: string;
  essentialSummary: string;
  keyConcepts: string[];
  definitions: Array<{ term: string; definition: string }>;
  formulasOrDates: Array<{ label: string; value: string }>;
  updatedAt: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  status: 'new' | 'known' | 'review';
}

export interface QuizQuestion {
  id: string;
  type: 'qcm' | 'courte';
  question: string;
  options: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
  concept: string;
}

export interface QuizData {
  count: 5 | 10 | 20;
  difficulty: 'facile' | 'moyen' | 'brevet';
  generatedAt: string;
  questions: QuizQuestion[];
}

export interface QuizResult {
  score: number;
  total: number;
  conceptsToReview: string[];
  completedAt: string;
}

export interface SchemaData {
  schemaType: 'mindmap' | 'timeline' | 'comparison';
  title: string;
  subtitle: string;
  center: string;
  branches: Array<{ label: string; color: string; items: string[] }>;
  events: Array<{ date: string; title: string; description: string }>;
  columns: string[];
  rows: Array<{ criterion: string; values: string[] }>;
  generatedAt: string;
}

export interface DictationData {
  title: string;
  sentences: string[];
  source: 'course' | 'ai';
  generatedAt: string;
}

export interface DictationMistake {
  written: string;
  expected: string;
  explanation: string;
}

export interface DictationCorrection {
  isPerfect: boolean;
  score: number;
  encouragement: string;
  correctedSentence: string;
  mistakes: DictationMistake[];
}

export interface CourseToolsData {
  fiche?: RevisionSheet;
  flashcards?: FlashcardItem[];
  lastQuiz?: QuizData;
  lastQuizResult?: QuizResult;
  schema?: SchemaData;
  eveningSummary?: string;
  dictation?: DictationData;
  missedWords?: string[];
}

export interface LevelInfo {
  level: number;
  name: string;
  minXp: number;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  color: string;
  icon:
    | 'book'
    | 'library'
    | 'check'
    | 'file'
    | 'layers'
    | 'trophy'
    | 'star'
    | 'network'
    | 'mic'
    | 'flame'
    | 'zap'
    | 'award'
    | 'crown';
}

export interface SubjectStats {
  xp: number;
  actions: number;
  fiches: number;
  flashcards: number;
  quizzes: number;
  schemas: number;
  dictations: number;
}

export interface GamificationState {
  xp: number;
  streakDays: number;
  bestStreak: number;
  lastActiveDate: string | null;
  companionEnabled: boolean;
  awardedHomeworkIds: string[];
  reviewedFicheKeys: string[]; // `${courseId}_${YYYY-MM-DD}`
  statsBySubject: Record<string, SubjectStats>;
  totalFiches: number;
  totalFlashcardSessions: number;
  totalQuizzes: number;
  totalSchemas: number;
  totalDictations: number;
  unlockedBadgeIds: string[];
}

export interface SessionSummaryData {
  kind: 'quiz' | 'flashcards' | 'dictation';
  title: string;
  scoreLabel: string;
  xpEarned: number;
  xpBonusDetail?: string;
  masteredItems: string[];
  toReviewItems: string[];
  boostedExamTitles?: string[];
}

export interface ReviseData {
  studentName: string;
  subjects: Subject[];
  courses: Course[];
  homeworks: Homework[];
  exams: Exam[];
  sessions: RevisionSession[];
  moodState: MoodState | null;
  courseTools: Record<string, CourseToolsData>;
  gamification: GamificationState;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
