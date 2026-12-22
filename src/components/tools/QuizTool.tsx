import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  Loader2,
  RefreshCw,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { XP_REWARDS } from '../../constants/gamification';
import { generateQuiz } from '../../services/reviseApi';
import {
  Course,
  QuizData,
  QuizResult,
  SessionSummaryData,
  Subject,
} from '../../types';
import { SessionSummaryCard } from '../SessionSummaryCard';

interface QuizToolProps {
  course: Course;
  subject?: Subject;
  lastQuiz?: QuizData;
  lastResult?: QuizResult;
  onSaveQuiz: (quiz: QuizData) => void;
  onSaveResult: (result: QuizResult) => void;
  onActivityReward: (
    kind: 'quiz',
    xp: number,
    options?: { silentToast?: boolean }
  ) => { xpAwarded: number; boostedExamTitles: string[] };
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function normalizeAnswer(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:()'"]/g, '')
    .replace(/\s+/g, ' ');
}

export function QuizTool({
  course,
  subject,
  lastQuiz,
  lastResult,
  onSaveQuiz,
  onSaveResult,
  onActivityReward,
  onToast,
}: QuizToolProps) {
  const [count, setCount] = useState<5 | 10 | 20>(5);
  const [difficulty, setDifficulty] = useState<'facile' | 'moyen' | 'brevet'>(
    'moyen'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<QuizData | null>(null);
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [shortInput, setShortInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [answered, setAnswered] = useState<{
    correct: boolean;
    studentAnswer: string;
  } | null>(null);
  const [score, setScore] = useState(0);
  const [masteredConcepts, setMasteredConcepts] = useState<string[]>([]);
  const [missedConcepts, setMissedConcepts] = useState<string[]>([]);
  const [finishedSummary, setFinishedSummary] =
    useState<SessionSummaryData | null>(null);

  const handleStartNewQuiz = async () => {
    setLoading(true);
    setError(null);
    setFinishedSummary(null);
    try {
      const quiz = await generateQuiz(course, subject, count, difficulty);
      onSaveQuiz(quiz);
      setActiveQuiz(quiz);
      setIndex(0);
      setSelectedOption('');
      setShortInput('');
      setShowHint(false);
      setAnswered(null);
      setScore(0);
      setMasteredConcepts([]);
      setMissedConcepts([]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur lors de la création du quiz.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const replayLastQuiz = () => {
    if (!lastQuiz) return;
    setActiveQuiz(lastQuiz);
    setIndex(0);
    setSelectedOption('');
    setShortInput('');
    setShowHint(false);
    setAnswered(null);
    setScore(0);
    setMasteredConcepts([]);
    setMissedConcepts([]);
    setFinishedSummary(null);
  };

  const submitAnswer = (optionOverride?: string) => {
    if (!activeQuiz || answered) return;
    const q = activeQuiz.questions[index];
    const studentVal =
      q.type === 'qcm' ? optionOverride ?? selectedOption : shortInput;
    if (!studentVal.trim()) return;

    const correct =
      q.type === 'qcm'
        ? normalizeAnswer(studentVal) === normalizeAnswer(q.correctAnswer)
        : normalizeAnswer(studentVal) === normalizeAnswer(q.correctAnswer) ||
          (normalizeAnswer(q.correctAnswer).length >= 4 &&
            normalizeAnswer(studentVal).includes(
              normalizeAnswer(q.correctAnswer)
            ));

    if (correct) {
      setScore((s) => s + 1);
      if (q.concept) {
        setMasteredConcepts((prev) =>
          prev.includes(q.concept) ? prev : [...prev, q.concept]
        );
      }
    } else if (q.concept) {
      setMissedConcepts((prev) =>
        prev.includes(q.concept) ? prev : [...prev, q.concept]
      );
    }
    setAnswered({ correct, studentAnswer: studentVal });
  };

  const goNext = () => {
    if (!activeQuiz) return;
    if (index + 1 >= activeQuiz.questions.length) {
      const total = activeQuiz.questions.length;
      const result: QuizResult = {
        score,
        total,
        conceptsToReview: missedConcepts,
        completedAt: new Date().toISOString(),
      };
      onSaveResult(result);
      const bonus = Math.round((score / total) * XP_REWARDS.quizScoreBonusMax);
      const totalXp = XP_REWARDS.quizBase + bonus;
      const reward = onActivityReward('quiz', totalXp, { silentToast: true });
      setFinishedSummary({
        kind: 'quiz',
        title: `Quiz : ${course.title}`,
        scoreLabel: `${score} / ${total}`,
        xpEarned: reward.xpAwarded,
        xpBonusDetail:
          bonus > 0
            ? `${XP_REWARDS.quizBase} XP base + ${bonus} XP bonus score`
            : undefined,
        masteredItems: masteredConcepts.filter(
          (c) => !missedConcepts.includes(c)
        ),
        toReviewItems: missedConcepts,
        boostedExamTitles: reward.boostedExamTitles,
      });
      setActiveQuiz(null);
      return;
    }
    setIndex((i) => i + 1);
    setSelectedOption('');
    setShortInput('');
    setShowHint(false);
    setAnswered(null);
  };

  if (loading) {
    return (
      <div className="py-12 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/20">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          Préparation de ton quiz ({count} questions)…
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Niveau : {difficulty === 'brevet' ? 'Brevet' : difficulty === 'facile' ? 'Facile' : 'Moyen'}
        </p>
      </div>
    );
  }

  // Finished screen
  if (finishedSummary) {
    return (
      <SessionSummaryCard
        summary={finishedSummary}
        primaryLabel="Nouveau quiz"
        onPrimaryAction={() => setFinishedSummary(null)}
        secondaryLabel="Refaire ce quiz"
        onSecondaryAction={lastQuiz ? replayLastQuiz : undefined}
      />
    );
  }

  // Active question screen
  if (activeQuiz && activeQuiz.questions[index]) {
    const q = activeQuiz.questions[index];
    const progressPct = Math.round(
      ((index + (answered ? 1 : 0)) / activeQuiz.questions.length) * 100
    );

    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
            <span>
              Question {index + 1} / {activeQuiz.questions.length} ·{' '}
              {q.type === 'qcm' ? 'QCM' : 'Réponse courte'}
            </span>
            <span>Score : {score}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-rose-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <p className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
            {q.question}
          </p>

          {q.type === 'qcm' ? (
            <div className="space-y-2.5">
              {q.options.map((opt, oIdx) => {
                const isSelected = selectedOption === opt;
                const isCorrectOpt =
                  normalizeAnswer(opt) === normalizeAnswer(q.correctAnswer);
                let style =
                  'bg-white dark:bg-[#161B22] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-indigo-400';
                if (answered) {
                  if (isCorrectOpt) {
                    style =
                      'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                  } else if (isSelected && !answered.correct) {
                    style =
                      'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-200';
                  } else {
                    style =
                      'bg-white/60 dark:bg-[#161B22]/60 border-slate-200 dark:border-slate-800 text-slate-400';
                  }
                } else if (isSelected) {
                  style =
                    'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-900 dark:text-indigo-200';
                }

                return (
                  <button
                    key={oIdx}
                    type="button"
                    disabled={Boolean(answered)}
                    onClick={() => {
                      setSelectedOption(opt);
                      submitAnswer(opt);
                    }}
                    className={`w-full min-h-[48px] px-4 py-3 rounded-xl border text-left text-sm font-medium transition-all cursor-pointer flex items-center gap-3 ${style}`}
                  >
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0 text-slate-600 dark:text-slate-300">
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitAnswer();
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                disabled={Boolean(answered)}
                value={shortInput}
                onChange={(e) => setShortInput(e.target.value)}
                placeholder="Écris ta réponse ici..."
                className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] text-sm text-slate-900 dark:text-slate-100"
              />
              {!answered && (
                <button
                  type="submit"
                  className="min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-bold cursor-pointer shrink-0"
                >
                  Valider
                </button>
              )}
            </form>
          )}

          {/* Hint button */}
          {!answered && (
            <div className="pt-1">
              {showHint ? (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-3 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{q.hint}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Indice
                </button>
              )}
            </div>
          )}
        </div>

        {/* Immediate correction */}
        {answered && (
          <div
            className={`rounded-2xl p-4 border space-y-2 ${
              answered.correct
                ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/60'
                : 'bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/60'
            }`}
          >
            <p
              className={`text-sm font-bold flex items-center gap-2 ${
                answered.correct
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-rose-800 dark:text-rose-300'
              }`}
            >
              {answered.correct ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  Bravo, bonne réponse !
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5" />
                  Pas tout à fait…
                </>
              )}
            </p>
            {!answered.correct && (
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Réponse attendue : {q.correctAnswer}
              </p>
            )}
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {q.explanation}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={goNext}
                className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {index + 1 >= activeQuiz.questions.length
                  ? 'Voir mon score'
                  : 'Question suivante'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Configuration screen
  return (
    <div className="space-y-5">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-rose-500/15 to-orange-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
          <HelpCircle className="w-7 h-7" />
        </div>
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Quiz personnalisé
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Choisis la longueur et le niveau pour t’entraîner avec des QCM, questions courtes, indices et corrections expliquées.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2.5">
            Nombre de questions
          </p>
          <div className="grid grid-cols-3 gap-2">
            {([5, 10, 20] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCount(n)}
                className={`min-h-[42px] rounded-xl text-sm font-bold tabular-nums transition-all cursor-pointer border ${
                  count === n
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white border-transparent shadow-sm'
                    : 'bg-white dark:bg-[#161B22] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2.5">
            Difficulté
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'facile', label: 'Facile' },
                { id: 'moyen', label: 'Moyen' },
                { id: 'brevet', label: 'Brevet' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`min-h-[42px] rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  difficulty === d.id
                    ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white border-transparent shadow-sm'
                    : 'bg-white dark:bg-[#161B22] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <p className="text-center text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3.5 py-2.5 max-w-md mx-auto">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={handleStartNewQuiz}
          className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 hover:brightness-110 text-white text-sm font-bold inline-flex items-center gap-2 shadow-md shadow-rose-500/20 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
          Lancer un quiz
        </button>

        {lastQuiz && (
          <button
            type="button"
            onClick={replayLastQuiz}
            className="min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Refaire le dernier ({lastQuiz.questions.length} q.)
          </button>
        )}
      </div>

      {lastResult && (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Dernier score : {lastResult.score} / {lastResult.total}
        </p>
      )}
    </div>
  );
}
