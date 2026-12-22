import {
  Course,
  DictationCorrection,
  DictationData,
  FlashcardItem,
  QuizData,
  RevisionSheet,
  SchemaData,
  Subject,
} from '../types';
import { generateId } from '../utils/storage';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(
      data.error || `Erreur serveur (${res.status}). Réessaie plus tard.`
    );
  }
  return data;
}

function buildCoursePayload(course: Course, subject?: Subject) {
  return {
    subjectName: subject?.name ?? 'Matière',
    courseTitle: course.title,
    courseContent: course.content,
    images: course.images.map((img) => ({
      dataUrl: img.dataUrl,
      name: img.name,
    })),
  };
}

export async function generateFiche(
  course: Course,
  subject?: Subject
): Promise<RevisionSheet> {
  const raw = await postJson<Omit<RevisionSheet, 'updatedAt'>>(
    '/api/revise/fiche',
    buildCoursePayload(course, subject)
  );
  return { ...raw, updatedAt: new Date().toISOString() };
}

export async function generateFlashcards(
  course: Course,
  subject?: Subject
): Promise<FlashcardItem[]> {
  const raw = await postJson<{ cards: Array<{ front: string; back: string }> }>(
    '/api/revise/flashcards',
    buildCoursePayload(course, subject)
  );
  return (raw.cards ?? []).map((card) => ({
    id: generateId('fc'),
    front: card.front,
    back: card.back,
    status: 'new',
  }));
}

export async function generateQuiz(
  course: Course,
  subject: Subject | undefined,
  count: 5 | 10 | 20,
  difficulty: 'facile' | 'moyen' | 'brevet'
): Promise<QuizData> {
  const raw = await postJson<{
    questions: Array<{
      type: 'qcm' | 'courte';
      question: string;
      options: string[];
      correctAnswer: string;
      hint: string;
      explanation: string;
      concept: string;
    }>;
  }>('/api/revise/quiz', {
    ...buildCoursePayload(course, subject),
    count,
    difficulty,
  });
  return {
    count,
    difficulty,
    generatedAt: new Date().toISOString(),
    questions: (raw.questions ?? []).map((q) => ({
      ...q,
      id: generateId('qz'),
    })),
  };
}

export async function generateSchema(
  course: Course,
  subject: Subject | undefined,
  preferredType: 'auto' | 'mindmap' | 'timeline' | 'comparison' = 'auto'
): Promise<SchemaData> {
  const raw = await postJson<Omit<SchemaData, 'generatedAt'>>(
    '/api/revise/schema',
    {
      ...buildCoursePayload(course, subject),
      preferredType,
    }
  );
  return { ...raw, generatedAt: new Date().toISOString() };
}

export async function generateEveningSummary(
  course: Course,
  subject?: Subject
): Promise<string> {
  const raw = await postJson<{ text: string }>(
    '/api/revise/evening-summary',
    buildCoursePayload(course, subject)
  );
  return raw.text;
}

export async function generateDictation(
  course: Course,
  subject?: Subject
): Promise<DictationData> {
  const raw = await postJson<{ title: string; sentences: string[] }>(
    '/api/revise/dictation',
    buildCoursePayload(course, subject)
  );
  return {
    title: raw.title,
    sentences: raw.sentences ?? [],
    source: 'ai',
    generatedAt: new Date().toISOString(),
  };
}

export async function correctDictationSentence(
  expectedSentence: string,
  studentAnswer: string
): Promise<DictationCorrection> {
  return postJson<DictationCorrection>('/api/revise/dictation-correct', {
    expectedSentence,
    studentAnswer,
  });
}
