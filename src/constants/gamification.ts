import { BadgeDefinition, LevelInfo, ReviseData } from '../types';

export const LEVELS: LevelInfo[] = [
  { level: 1, name: 'Apprenti', minXp: 0 },
  { level: 2, name: 'Curieux', minXp: 100 },
  { level: 3, name: 'Explorateur', minXp: 220 },
  { level: 4, name: 'Organisé', minXp: 360 },
  { level: 5, name: 'Assidu', minXp: 530 },
  { level: 6, name: 'Stratège', minXp: 730 },
  { level: 7, name: 'Persévérant', minXp: 960 },
  { level: 8, name: 'Expert', minXp: 1220 },
  { level: 9, name: 'Champion', minXp: 1520 },
  { level: 10, name: 'Maître du Brevet', minXp: 1850 },
];

export const XP_REWARDS = {
  addCourse: 20,
  completeHomework: 25,
  ficheAction: 15,
  flashcardsSession: 20,
  quizBase: 30,
  quizScoreBonusMax: 20,
  dictationSession: 25,
  schemaCreated: 15,
} as const;

export const EXAM_PREP_BOOST = {
  fiche: 10,
  flashcards: 12,
  quiz: 15,
  schema: 10,
  dictation: 12,
} as const;

export function getLevelFromXp(xp: number): {
  current: LevelInfo;
  next: LevelInfo | null;
  progressPercent: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
} {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.minXp) {
      current = lvl;
    }
  }
  const nextIndex = LEVELS.findIndex((l) => l.level === current.level) + 1;
  const next = nextIndex < LEVELS.length ? LEVELS[nextIndex] : null;
  if (!next) {
    return {
      current,
      next: null,
      progressPercent: 100,
      xpIntoLevel: xp - current.minXp,
      xpNeededForNext: 0,
    };
  }
  const span = next.minXp - current.minXp;
  const xpIntoLevel = Math.max(0, xp - current.minXp);
  const progressPercent = Math.min(100, Math.round((xpIntoLevel / span) * 100));
  return {
    current,
    next,
    progressPercent,
    xpIntoLevel,
    xpNeededForNext: span - xpIntoLevel,
  };
}

export function getCompanionMessage(
  level: number,
  streak: number,
  mood: 'motive' | 'fatigue' | 'stresse' | null
): string {
  if (mood === 'fatigue') {
    return 'Pas de pression aujourd’hui : même une petite relecture de 5 minutes compte pour progresser !';
  }
  if (mood === 'stresse') {
    return 'Respire un grand coup. On avance une étape à la fois, et chaque erreur sert juste à apprendre.';
  }
  if (streak >= 7) {
    return `Incroyable série de ${streak} jours ! Ta régularité est ta plus grande force.`;
  }
  if (streak >= 3) {
    return `Déjà ${streak} jours de suite ! Tu construis de super habitudes pour le Brevet.`;
  }
  if (level >= 10) {
    return 'Bravo Maître du Brevet ! Tu peux réviser l’esprit léger et confiant.';
  }
  if (level >= 5) {
    return 'Tu progresses super bien ! Choisis une matière qui te fait envie pour continuer.';
  }
  return 'Ravi de te revoir ! Ajoute un cours, coche un devoir ou lance un mini quiz pour gagner tes premiers XP.';
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_course',
    title: 'Premier pas',
    description: 'Ajouter son premier cours',
    color: '#2563EB',
    icon: 'book',
  },
  {
    id: 'five_courses',
    title: 'Carnet bien rempli',
    description: 'Enregistrer 5 cours',
    color: '#4F46E5',
    icon: 'library',
  },
  {
    id: 'first_hw',
    title: 'Mission accomplie',
    description: 'Terminer son premier devoir',
    color: '#10B981',
    icon: 'check',
  },
  {
    id: 'first_fiche',
    title: 'Synthèse claire',
    description: 'Générer une fiche de révision',
    color: '#06B6D4',
    icon: 'file',
  },
  {
    id: 'first_flash',
    title: 'Mémoire vive',
    description: 'Terminer une session de flashcards',
    color: '#7C3AED',
    icon: 'layers',
  },
  {
    id: 'first_quiz',
    title: 'Défi relevé',
    description: 'Terminer son premier quiz',
    color: '#F43F5E',
    icon: 'trophy',
  },
  {
    id: 'quiz_ace',
    title: 'Coup de maître',
    description: 'Atteindre 80 % à un quiz',
    color: '#F59E0B',
    icon: 'star',
  },
  {
    id: 'first_schema',
    title: 'Esprit visuel',
    description: 'Créer son premier schéma',
    color: '#0891B2',
    icon: 'network',
  },
  {
    id: 'first_dictation',
    title: 'Plume attentive',
    description: 'Corriger une dictée',
    color: '#EC4899',
    icon: 'mic',
  },
  {
    id: 'streak_3',
    title: 'Régulier',
    description: '3 jours consécutifs d’activité',
    color: '#EA580C',
    icon: 'flame',
  },
  {
    id: 'streak_7',
    title: 'Inarrêtable',
    description: '7 jours consécutifs d’activité',
    color: '#DC2626',
    icon: 'zap',
  },
  {
    id: 'level_5',
    title: 'Cap niveau 5',
    description: 'Atteindre le niveau Assidu',
    color: '#8B5CF6',
    icon: 'award',
  },
  {
    id: 'brevet_master',
    title: 'Maître du Brevet',
    description: 'Atteindre le niveau 10',
    color: '#EAB308',
    icon: 'crown',
  },
];

export function computeUnlockedBadges(data: ReviseData): string[] {
  const g = data.gamification;
  const toolsList = Object.values(data.courseTools);
  const completedHwCount = data.homeworks.filter((h) => h.status === 'termine').length;
  const hasFiche = toolsList.some((t) => Boolean(t.fiche));
  const hasSchema = toolsList.some((t) => Boolean(t.schema));
  const hasQuiz = toolsList.some((t) => Boolean(t.lastQuizResult));
  const hasAceQuiz = toolsList.some(
    (t) =>
      t.lastQuizResult &&
      t.lastQuizResult.total > 0 &&
      t.lastQuizResult.score / t.lastQuizResult.total >= 0.8
  );
  const level = getLevelFromXp(g.xp).current.level;

  const unlocked: string[] = [];
  if (data.courses.length >= 1) unlocked.push('first_course');
  if (data.courses.length >= 5) unlocked.push('five_courses');
  if (completedHwCount >= 1) unlocked.push('first_hw');
  if (hasFiche || g.totalFiches >= 1) unlocked.push('first_fiche');
  if (g.totalFlashcardSessions >= 1) unlocked.push('first_flash');
  if (hasQuiz || g.totalQuizzes >= 1) unlocked.push('first_quiz');
  if (hasAceQuiz) unlocked.push('quiz_ace');
  if (hasSchema || g.totalSchemas >= 1) unlocked.push('first_schema');
  if (g.totalDictations >= 1) unlocked.push('first_dictation');
  if (g.bestStreak >= 3 || g.streakDays >= 3) unlocked.push('streak_3');
  if (g.bestStreak >= 7 || g.streakDays >= 7) unlocked.push('streak_7');
  if (level >= 5) unlocked.push('level_5');
  if (level >= 10) unlocked.push('brevet_master');

  return unlocked;
}
