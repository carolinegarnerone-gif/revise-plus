import { DEFAULT_SUBJECTS } from '../constants/defaults';
import { GamificationState, ReviseData } from '../types';

export const STORAGE_KEY = 'revise_plus_data_v1';
export const THEME_KEY = 'revise_plus_theme';

export function getInitialGamification() {
  return {
    xp: 0,
    streakDays: 0,
    bestStreak: 0,
    lastActiveDate: null,
    companionEnabled: true,
    awardedHomeworkIds: [] as string[],
    reviewedFicheKeys: [] as string[],
    statsBySubject: {},
    totalFiches: 0,
    totalFlashcardSessions: 0,
    totalQuizzes: 0,
    totalSchemas: 0,
    totalDictations: 0,
    unlockedBadgeIds: [] as string[],
  };
}

export function getInitialData(): ReviseData {
  return {
    studentName: '',
    subjects: DEFAULT_SUBJECTS,
    courses: [],
    homeworks: [],
    exams: [],
    sessions: [],
    moodState: null,
    courseTools: {},
    gamification: getInitialGamification(),
  };
}

export function loadReviseData(): ReviseData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialData();
    const parsed = JSON.parse(raw) as Partial<ReviseData>;
    const defaultColorMap = new Map(
      DEFAULT_SUBJECTS.map((s) => [s.id, s.color])
    );
    const loadedSubjects =
      Array.isArray(parsed.subjects) && parsed.subjects.length > 0
        ? parsed.subjects.map((subj) => {
            const refreshedColor = defaultColorMap.get(subj.id);
            if (subj.isDefault && refreshedColor) {
              return { ...subj, color: refreshedColor };
            }
            return subj;
          })
        : DEFAULT_SUBJECTS;
    const baseG = getInitialGamification();
    const parsedG: Partial<GamificationState> =
      parsed.gamification && typeof parsed.gamification === 'object'
        ? parsed.gamification
        : {};
    return {
      studentName: typeof parsed.studentName === 'string' ? parsed.studentName : '',
      subjects: loadedSubjects,
      courses: Array.isArray(parsed.courses) ? parsed.courses : [],
      homeworks: Array.isArray(parsed.homeworks) ? parsed.homeworks : [],
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      moodState: parsed.moodState ?? null,
      courseTools:
        parsed.courseTools && typeof parsed.courseTools === 'object'
          ? parsed.courseTools
          : {},
      gamification: {
        ...baseG,
        ...parsedG,
        awardedHomeworkIds: Array.isArray(parsedG.awardedHomeworkIds)
          ? parsedG.awardedHomeworkIds
          : [],
        reviewedFicheKeys: Array.isArray(parsedG.reviewedFicheKeys)
          ? parsedG.reviewedFicheKeys
          : [],
        unlockedBadgeIds: Array.isArray(parsedG.unlockedBadgeIds)
          ? parsedG.unlockedBadgeIds
          : [],
        statsBySubject:
          parsedG.statsBySubject && typeof parsedG.statsBySubject === 'object'
            ? parsedG.statsBySubject
            : {},
      },
    };
  } catch {
    return getInitialData();
  }
}

export function saveReviseData(data: ReviseData): { ok: boolean; quotaExceeded?: boolean } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return { ok: false, quotaExceeded: isQuota };
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors for theme preference
  }
}

export function compressImageToBase64(
  file: File,
  maxWidth = 1024,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Format image invalide.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
