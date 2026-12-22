import { useCallback, useEffect, useState } from 'react';
import {
  BADGE_DEFINITIONS,
  computeUnlockedBadges,
  EXAM_PREP_BOOST,
  getLevelFromXp,
  LEVELS,
  XP_REWARDS,
} from '../constants/gamification';
import {
  Course,
  CourseToolsData,
  Exam,
  Homework,
  HomeworkStatus,
  MoodId,
  ReviseData,
  RevisionSession,
  Subject,
  SubjectStats,
  ToastMessage,
} from '../types';
import { getTodayISO, toISODate } from '../utils/dates';
import {
  generateId,
  loadReviseData,
  loadTheme,
  saveReviseData,
  saveTheme,
} from '../utils/storage';

type RevisionActivityKind =
  | 'fiche'
  | 'flashcards'
  | 'quiz'
  | 'schema'
  | 'dictation';

function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toISODate(d);
}

function emptySubjectStats(): SubjectStats {
  return {
    xp: 0,
    actions: 0,
    fiches: 0,
    flashcards: 0,
    quizzes: 0,
    schemas: 0,
    dictations: 0,
  };
}

function applyXpAndStreak(
  prev: ReviseData,
  xpDelta: number,
  subjectId?: string,
  statKey?: keyof Omit<SubjectStats, 'xp' | 'actions'>,
  extraPatch?: Partial<ReviseData['gamification']>
): { next: ReviseData; leveledUpTo: number | null; newBadges: string[] } {
  const today = getTodayISO();
  const yesterday = getYesterdayISO();
  const prevG = prev.gamification;

  const prevLevel = getLevelFromXp(prevG.xp).current.level;
  const nextXp = Math.max(0, prevG.xp + xpDelta);
  const nextLevel = getLevelFromXp(nextXp).current.level;

  let nextStreak = prevG.streakDays;
  if (prevG.lastActiveDate === today) {
    nextStreak = Math.max(1, prevG.streakDays);
  } else if (prevG.lastActiveDate === yesterday) {
    nextStreak = prevG.streakDays + 1;
  } else {
    nextStreak = 1;
  }

  const nextBestStreak = Math.max(prevG.bestStreak, nextStreak);
  const nextStatsBySubject = { ...prevG.statsBySubject };
  if (subjectId) {
    const existing = nextStatsBySubject[subjectId] ?? emptySubjectStats();
    nextStatsBySubject[subjectId] = {
      ...existing,
      xp: existing.xp + xpDelta,
      actions: existing.actions + 1,
      ...(statKey ? { [statKey]: existing[statKey] + 1 } : {}),
    };
  }

  const draftData: ReviseData = {
    ...prev,
    gamification: {
      ...prevG,
      ...extraPatch,
      xp: nextXp,
      streakDays: nextStreak,
      bestStreak: nextBestStreak,
      lastActiveDate: today,
      statsBySubject: nextStatsBySubject,
    },
  };

  const unlocked = computeUnlockedBadges(draftData);
  const newBadges = unlocked.filter((id) => !prevG.unlockedBadgeIds.includes(id));

  const next: ReviseData = {
    ...draftData,
    gamification: {
      ...draftData.gamification,
      unlockedBadgeIds: Array.from(
        new Set([...prevG.unlockedBadgeIds, ...unlocked])
      ),
    },
  };

  return {
    next,
    leveledUpTo: nextLevel > prevLevel ? nextLevel : null,
    newBadges,
  };
}

export function useReviseStore() {
  const [data, setData] = useState<ReviseData>(() => loadReviseData());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const result = saveReviseData(data);
    if (!result.ok) {
      if (result.quotaExceeded) {
        pushToast(
          'Espace de stockage saturé. Supprime quelques photos volumineuses pour continuer à sauvegarder.',
          'error'
        );
      } else {
        pushToast('Impossible de sauvegarder dans le navigateur.', 'error');
      }
    }
  }, [data, pushToast]);

  useEffect(() => {
    saveTheme(theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const notifyGamificationEvents = useCallback(
    (leveledUpTo: number | null, newBadges: string[]) => {
      if (leveledUpTo) {
        const found = LEVELS.find((l) => l.level === leveledUpTo)?.name ?? '';
        pushToast(
          `Niveau ${leveledUpTo} atteint${found ? ` : ${found}` : ''} !`,
          'success'
        );
      }
      if (newBadges.length > 0) {
        const badge = BADGE_DEFINITIONS.find((b) => b.id === newBadges[0]);
        if (badge) {
          pushToast(`Nouveau badge débloqué : « ${badge.title} » !`, 'info');
        }
      }
    },
    [pushToast]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleCompanion = useCallback((enabled: boolean) => {
    setData((prev) => ({
      ...prev,
      gamification: {
        ...prev.gamification,
        companionEnabled: enabled,
      },
    }));
  }, []);

  const setStudentName = useCallback((name: string) => {
    setData((prev) => ({ ...prev, studentName: name.trim() }));
  }, []);

  const setMood = useCallback((mood: MoodId) => {
    setData((prev) => ({
      ...prev,
      moodState: { mood, date: getTodayISO() },
    }));
  }, []);

  const addSubject = useCallback(
    (input: Omit<Subject, 'id' | 'isDefault'>) => {
      const exists = data.subjects.some(
        (s) => s.name.toLowerCase() === input.name.trim().toLowerCase()
      );
      if (exists) {
        pushToast('Cette matière existe déjà.', 'info');
        return null;
      }
      const subject: Subject = {
        id: generateId('subj'),
        name: input.name.trim(),
        color: input.color,
        icon: input.icon,
        isDefault: false,
      };
      setData((prev) => ({ ...prev, subjects: [...prev.subjects, subject] }));
      pushToast(`Matière « ${subject.name} » ajoutée.`);
      return subject;
    },
    [data.subjects, pushToast]
  );

  const deleteSubject = useCallback(
    (subjectId: string) => {
      setData((prev) => {
        const removedCourseIds = new Set(
          prev.courses.filter((c) => c.subjectId === subjectId).map((c) => c.id)
        );
        const nextTools = { ...prev.courseTools };
        removedCourseIds.forEach((cid) => delete nextTools[cid]);
        return {
          ...prev,
          subjects: prev.subjects.filter((s) => s.id !== subjectId),
          courses: prev.courses.filter((c) => c.subjectId !== subjectId),
          homeworks: prev.homeworks.filter((h) => h.subjectId !== subjectId),
          exams: prev.exams.filter((e) => e.subjectId !== subjectId),
          sessions: prev.sessions.filter((s) => s.subjectId !== subjectId),
          courseTools: nextTools,
        };
      });
      pushToast('Matière supprimée.', 'info');
    },
    [pushToast]
  );

  const addCourse = useCallback(
    (input: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const course: Course = {
        ...input,
        id: generateId('course'),
        createdAt: now,
        updatedAt: now,
      };
      let leveledUpTo: number | null = null;
      let newBadges: string[] = [];
      setData((prev) => {
        const withCourse = { ...prev, courses: [course, ...prev.courses] };
        const res = applyXpAndStreak(
          withCourse,
          XP_REWARDS.addCourse,
          course.subjectId
        );
        leveledUpTo = res.leveledUpTo;
        newBadges = res.newBadges;
        return res.next;
      });
      pushToast(`Cours enregistré (+${XP_REWARDS.addCourse} XP).`);
      if (leveledUpTo || newBadges.length > 0) {
        notifyGamificationEvents(leveledUpTo, newBadges);
      }
      return course;
    },
    [notifyGamificationEvents, pushToast]
  );

  const updateCourse = useCallback(
    (id: string, updates: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === id ? { ...c, ...updates, updatedAt: now } : c
        ),
      }));
      pushToast('Cours mis à jour.');
    },
    [pushToast]
  );

  const deleteCourse = useCallback(
    (id: string) => {
      setData((prev) => {
        const nextTools = { ...prev.courseTools };
        delete nextTools[id];
        return {
          ...prev,
          courses: prev.courses.filter((c) => c.id !== id),
          homeworks: prev.homeworks.map((h) =>
            h.courseId === id ? { ...h, courseId: undefined } : h
          ),
          exams: prev.exams.map((e) => ({
            ...e,
            courseIds: e.courseIds.filter((cid) => cid !== id),
          })),
          sessions: prev.sessions.map((s) =>
            s.linkedCourseId === id ? { ...s, linkedCourseId: undefined } : s
          ),
          courseTools: nextTools,
        };
      });
      pushToast('Cours supprimé.', 'info');
    },
    [pushToast]
  );

  const updateCourseTools = useCallback(
    (courseId: string, patch: Partial<CourseToolsData>) => {
      setData((prev) => ({
        ...prev,
        courseTools: {
          ...prev.courseTools,
          [courseId]: {
            ...(prev.courseTools[courseId] ?? {}),
            ...patch,
          },
        },
      }));
    },
    []
  );

  // Award XP for a course revision activity & auto-boost linked exam preparation
  const recordRevisionActivity = useCallback(
    (
      courseId: string,
      subjectId: string,
      kind: RevisionActivityKind,
      xpAmount: number,
      options?: { onlyOncePerDayKey?: string; silentToast?: boolean }
    ): { xpAwarded: number; boostedExamTitles: string[] } => {
      const todayKey = options?.onlyOncePerDayKey
        ? `${options.onlyOncePerDayKey}_${getTodayISO()}`
        : null;

      let awarded = xpAmount;
      const boostedExamTitles: string[] = [];

      // Check existing state synchronously for return value
      const alreadyRewarded =
        todayKey !== null &&
        data.gamification.reviewedFicheKeys.includes(todayKey);
      if (alreadyRewarded) {
        awarded = 0;
      }

      const boost = EXAM_PREP_BOOST[kind];
      for (const exam of data.exams) {
        if (exam.courseIds.includes(courseId) && exam.preparation < 100) {
          boostedExamTitles.push(exam.title);
        }
      }

      let leveledUpTo: number | null = null;
      let newBadges: string[] = [];

      setData((prev) => {
        const nextExams = prev.exams.map((exam) => {
          if (exam.courseIds.includes(courseId) && exam.preparation < 100) {
            return {
              ...exam,
              preparation: Math.min(100, exam.preparation + boost),
            };
          }
          return exam;
        });

        const withExams: ReviseData = { ...prev, exams: nextExams };
        const extraPatch: Partial<ReviseData['gamification']> = {};
        if (kind === 'fiche') {
          extraPatch.totalFiches = prev.gamification.totalFiches + 1;
        } else if (kind === 'flashcards') {
          extraPatch.totalFlashcardSessions =
            prev.gamification.totalFlashcardSessions + 1;
        } else if (kind === 'quiz') {
          extraPatch.totalQuizzes = prev.gamification.totalQuizzes + 1;
        } else if (kind === 'schema') {
          extraPatch.totalSchemas = prev.gamification.totalSchemas + 1;
        } else if (kind === 'dictation') {
          extraPatch.totalDictations = prev.gamification.totalDictations + 1;
        }

        if (todayKey && !prev.gamification.reviewedFicheKeys.includes(todayKey)) {
          extraPatch.reviewedFicheKeys = [
            ...prev.gamification.reviewedFicheKeys,
            todayKey,
          ];
        }

        const statKey: keyof Omit<SubjectStats, 'xp' | 'actions'> =
          kind === 'fiche'
            ? 'fiches'
            : kind === 'flashcards'
            ? 'flashcards'
            : kind === 'quiz'
            ? 'quizzes'
            : kind === 'schema'
            ? 'schemas'
            : 'dictations';

        const actualXp =
          todayKey && prev.gamification.reviewedFicheKeys.includes(todayKey)
            ? 0
            : xpAmount;

        const res = applyXpAndStreak(
          withExams,
          actualXp,
          subjectId,
          statKey,
          extraPatch
        );
        leveledUpTo = res.leveledUpTo;
        newBadges = res.newBadges;
        return res.next;
      });

      if (!options?.silentToast) {
        if (awarded > 0) {
          pushToast(
            boostedExamTitles.length > 0
              ? `+${awarded} XP gagnés · Préparation contrôle +${boost}% !`
              : `+${awarded} XP gagnés !`
          );
        } else if (boostedExamTitles.length > 0) {
          pushToast(`Préparation du contrôle liée augmentée (+${boost}%).`);
        }
      }

      if (leveledUpTo || newBadges.length > 0) {
        notifyGamificationEvents(leveledUpTo, newBadges);
      }

      return { xpAwarded: awarded, boostedExamTitles };
    },
    [data.exams, data.gamification.reviewedFicheKeys, notifyGamificationEvents, pushToast]
  );

  const addHomework = useCallback(
    (input: Omit<Homework, 'id' | 'createdAt'>) => {
      const homework: Homework = {
        ...input,
        id: generateId('hw'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => {
        const withHw = { ...prev, homeworks: [...prev.homeworks, homework] };
        if (homework.status === 'termine') {
          return applyXpAndStreak(
            withHw,
            XP_REWARDS.completeHomework,
            homework.subjectId,
            undefined,
            {
              awardedHomeworkIds: [
                ...prev.gamification.awardedHomeworkIds,
                homework.id,
              ],
            }
          ).next;
        }
        return withHw;
      });
      pushToast(
        homework.status === 'termine'
          ? `Devoir ajouté et terminé (+${XP_REWARDS.completeHomework} XP).`
          : 'Devoir ajouté.'
      );
      return homework;
    },
    [pushToast]
  );

  const updateHomework = useCallback(
    (id: string, updates: Partial<Omit<Homework, 'id' | 'createdAt'>>) => {
      let earnedXp = false;
      setData((prev) => {
        const target = prev.homeworks.find((h) => h.id === id);
        const nextHomeworks = prev.homeworks.map((h) =>
          h.id === id ? { ...h, ...updates } : h
        );
        const withHw = { ...prev, homeworks: nextHomeworks };
        if (
          target &&
          updates.status === 'termine' &&
          !prev.gamification.awardedHomeworkIds.includes(id)
        ) {
          earnedXp = true;
          return applyXpAndStreak(
            withHw,
            XP_REWARDS.completeHomework,
            target.subjectId,
            undefined,
            {
              awardedHomeworkIds: [
                ...prev.gamification.awardedHomeworkIds,
                id,
              ],
            }
          ).next;
        }
        return withHw;
      });
      if (earnedXp) {
        pushToast(`Devoir terminé (+${XP_REWARDS.completeHomework} XP) !`);
      }
    },
    [pushToast]
  );

  const setHomeworkStatus = useCallback(
    (id: string, status: HomeworkStatus) => {
      let earnedXp = false;
      let leveledUpTo: number | null = null;
      let newBadges: string[] = [];

      setData((prev) => {
        const target = prev.homeworks.find((h) => h.id === id);
        const nextHomeworks = prev.homeworks.map((h) =>
          h.id === id ? { ...h, status } : h
        );
        const withHw = { ...prev, homeworks: nextHomeworks };

        if (
          target &&
          status === 'termine' &&
          !prev.gamification.awardedHomeworkIds.includes(id)
        ) {
          earnedXp = true;
          const res = applyXpAndStreak(
            withHw,
            XP_REWARDS.completeHomework,
            target.subjectId,
            undefined,
            {
              awardedHomeworkIds: [
                ...prev.gamification.awardedHomeworkIds,
                id,
              ],
            }
          );
          leveledUpTo = res.leveledUpTo;
          newBadges = res.newBadges;
          return res.next;
        }
        return withHw;
      });

      if (earnedXp) {
        pushToast(`Devoir terminé (+${XP_REWARDS.completeHomework} XP) !`);
      }
      if (leveledUpTo || newBadges.length > 0) {
        notifyGamificationEvents(leveledUpTo, newBadges);
      }
    },
    [notifyGamificationEvents, pushToast]
  );

  const deleteHomework = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        homeworks: prev.homeworks.filter((h) => h.id !== id),
      }));
      pushToast('Devoir supprimé.', 'info');
    },
    [pushToast]
  );

  const addExam = useCallback(
    (input: Omit<Exam, 'id' | 'createdAt'>) => {
      const exam: Exam = {
        ...input,
        id: generateId('exam'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, exams: [...prev.exams, exam] }));
      pushToast('Contrôle ajouté.');
      return exam;
    },
    [pushToast]
  );

  const updateExam = useCallback(
    (id: string, updates: Partial<Omit<Exam, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        exams: prev.exams.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      }));
    },
    []
  );

  const setExamPreparation = useCallback((id: string, preparation: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(preparation)));
    setData((prev) => ({
      ...prev,
      exams: prev.exams.map((e) =>
        e.id === id ? { ...e, preparation: clamped } : e
      ),
    }));
  }, []);

  const deleteExam = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.id !== id),
        sessions: prev.sessions.map((s) =>
          s.linkedExamId === id ? { ...s, linkedExamId: undefined } : s
        ),
      }));
      pushToast('Contrôle supprimé.', 'info');
    },
    [pushToast]
  );

  const addSession = useCallback(
    (input: Omit<RevisionSession, 'id' | 'createdAt'>) => {
      const session: RevisionSession = {
        ...input,
        id: generateId('sess'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, sessions: [...prev.sessions, session] }));
      pushToast('Séance planifiée.');
      return session;
    },
    [pushToast]
  );

  const updateSession = useCallback(
    (id: string, updates: Partial<Omit<RevisionSession, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === id ? { ...s, ...updates } : s
        ),
      }));
    },
    []
  );

  const toggleSessionDone = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === id ? { ...s, done: !s.done } : s
      ),
    }));
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== id),
      }));
      pushToast('Séance supprimée.', 'info');
    },
    [pushToast]
  );

  const getSubjectById = useCallback(
    (id: string) => data.subjects.find((s) => s.id === id),
    [data.subjects]
  );

  const getCourseById = useCallback(
    (id: string) => data.courses.find((c) => c.id === id),
    [data.courses]
  );

  const todayMood =
    data.moodState && data.moodState.date === getTodayISO()
      ? data.moodState.mood
      : null;

  return {
    data,
    theme,
    todayMood,
    toasts,
    dismissToast,
    pushToast,
    toggleTheme,
    toggleCompanion,
    setStudentName,
    setMood,
    addSubject,
    deleteSubject,
    addCourse,
    updateCourse,
    deleteCourse,
    updateCourseTools,
    recordRevisionActivity,
    addHomework,
    updateHomework,
    setHomeworkStatus,
    deleteHomework,
    addExam,
    updateExam,
    setExamPreparation,
    deleteExam,
    addSession,
    updateSession,
    toggleSessionDone,
    deleteSession,
    getSubjectById,
    getCourseById,
  };
}
