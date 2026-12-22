import {
  CheckCircle2,
  Loader2,
  Mic,
  Moon,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { XP_REWARDS } from '../../constants/gamification';
import {
  correctDictationSentence,
  generateDictation,
  generateEveningSummary,
} from '../../services/reviseApi';
import {
  Course,
  DictationCorrection,
  DictationData,
  RevisionSheet,
  SessionSummaryData,
  Subject,
} from '../../types';
import { SessionSummaryCard } from '../SessionSummaryCard';

interface AudioDictationToolProps {
  course: Course;
  subject?: Subject;
  fiche?: RevisionSheet;
  eveningSummary?: string;
  dictation?: DictationData;
  missedWords: string[];
  onSaveEveningSummary: (text: string) => void;
  onSaveDictation: (dictation: DictationData) => void;
  onSaveMissedWords: (words: string[]) => void;
  onActivityReward: (
    kind: 'dictation',
    xp: number,
    options?: { silentToast?: boolean }
  ) => { xpAwarded: number; boostedExamTitles: string[] };
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const SPEEDS = [0.8, 1, 1.25] as const;

function splitCourseIntoSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?]+[.!?]?/g) ?? [];
  return matches
    .map((s) => s.trim())
    .filter((s) => s.length >= 10)
    .slice(0, 8);
}

function getFrenchVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return undefined;
  }
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith('fr-fr')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('fr'))
  );
}

export function AudioDictationTool({
  course,
  subject,
  fiche,
  eveningSummary,
  dictation,
  missedWords,
  onSaveEveningSummary,
  onSaveDictation,
  onSaveMissedWords,
  onActivityReward,
  onToast,
}: AudioDictationToolProps) {
  const [subMode, setSubMode] = useState<'listen' | 'dictation'>('listen');
  const [rate, setRate] = useState<0.8 | 1 | 1.25>(1);
  const [listenSource, setListenSource] = useState<
    'course' | 'fiche' | 'evening'
  >('course');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dictation state
  const [loadingDictation, setLoadingDictation] = useState(false);
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [checking, setChecking] = useState(false);
  const [correction, setCorrection] = useState<DictationCorrection | null>(null);
  const [practiceWord, setPracticeWord] = useState<string | null>(null);
  const [practiceInput, setPracticeInput] = useState('');
  const [sessionScores, setSessionScores] = useState<number[]>([]);
  const [sessionMissed, setSessionMissed] = useState<string[]>([]);
  const [dictationSummary, setDictationSummary] =
    useState<SessionSummaryData | null>(null);

  const supportsSpeech =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (supportsSpeech) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supportsSpeech]);

  const stopSpeech = () => {
    if (!supportsSpeech) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  const speakText = (text: string, customRate?: number) => {
    if (!supportsSpeech) {
      onToast(
        'La synthèse vocale n’est pas prise en charge sur ce navigateur.',
        'error'
      );
      return;
    }
    const clean = text.trim();
    if (!clean) {
      onToast('Aucun texte à lire pour cette section.', 'info');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'fr-FR';
    utter.rate = customRate ?? rate;
    const frVoice = getFrenchVoice();
    if (frVoice) utter.voice = frVoice;
    utter.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utter.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    setIsSpeaking(true);
    setIsPaused(false);
    window.speechSynthesis.speak(utter);
  };

  const togglePause = () => {
    if (!supportsSpeech || !isSpeaking) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const getListenText = (): string => {
    if (listenSource === 'course') {
      return `${course.title}. ${course.content}`;
    }
    if (listenSource === 'fiche' && fiche) {
      const defs = fiche.definitions
        .map((d) => `${d.term} : ${d.definition}.`)
        .join(' ');
      const concepts = fiche.keyConcepts.join('. ');
      return `${fiche.title}. L'essentiel à retenir : ${fiche.essentialSummary}. Notions clés : ${concepts}. ${defs}`;
    }
    if (listenSource === 'evening' && eveningSummary) {
      return eveningSummary;
    }
    return '';
  };

  const handleGenerateEvening = async () => {
    setLoadingSummary(true);
    setError(null);
    try {
      const text = await generateEveningSummary(course, subject);
      onSaveEveningSummary(text);
      setListenSource('evening');
      onToast('Résumé du soir prêt à écouter !');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur lors de la génération.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleUseCourseDictation = () => {
    const sentences = splitCourseIntoSentences(course.content);
    if (sentences.length === 0) {
      onToast(
        'Ajoute du texte dans le cours ou génère une dictée adaptée par l’IA.',
        'info'
      );
      return;
    }
    onSaveDictation({
      title: `Extrait du cours : ${course.title}`,
      sentences,
      source: 'course',
      generatedAt: new Date().toISOString(),
    });
    setSentenceIdx(0);
    setTypedText('');
    setCorrection(null);
  };

  const handleGenerateAiDictation = async () => {
    setLoadingDictation(true);
    setError(null);
    try {
      const data = await generateDictation(course, subject);
      onSaveDictation(data);
      setSentenceIdx(0);
      setTypedText('');
      setCorrection(null);
      onToast('Dictée adaptée générée.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur lors de la génération.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoadingDictation(false);
    }
  };

  const handleCheckSentence = async () => {
    if (!dictation || !dictation.sentences[sentenceIdx]) return;
    if (!typedText.trim()) return;
    setChecking(true);
    setError(null);
    try {
      const result = await correctDictationSentence(
        dictation.sentences[sentenceIdx],
        typedText
      );
      setCorrection(result);
      setSessionScores((prev) => [...prev, result.score]);
      if (result.mistakes.length > 0) {
        const newWords = result.mistakes
          .map((m) => m.expected.trim())
          .filter((w) => w.length > 1);
        setSessionMissed((prev) => Array.from(new Set([...prev, ...newWords])));
        const merged = Array.from(new Set([...missedWords, ...newWords]));
        onSaveMissedWords(merged);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur lors de la correction.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setChecking(false);
    }
  };

  const finishDictationSession = () => {
    const avgScore =
      sessionScores.length > 0
        ? Math.round(
            sessionScores.reduce((a, b) => a + b, 0) / sessionScores.length
          )
        : 0;
    const reward = onActivityReward('dictation', XP_REWARDS.dictationSession, {
      silentToast: true,
    });
    setDictationSummary({
      kind: 'dictation',
      title: `Dictée : ${course.title}`,
      scoreLabel: `${avgScore} % de réussite`,
      xpEarned: reward.xpAwarded,
      masteredItems:
        avgScore >= 80 ? ['Orthographe globale maîtrisée'] : ['Phrases corrigées avec succès'],
      toReviewItems: sessionMissed,
      boostedExamTitles: reward.boostedExamTitles,
    });
  };

  const currentSentence = dictation?.sentences[sentenceIdx] ?? '';

  return (
    <div className="space-y-5">
      {/* Mode switcher */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 max-w-xs">
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setSubMode('listen');
          }}
          className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            subMode === 'listen'
              ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Volume2 className="w-4 h-4" />
          Écouter
        </button>
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setSubMode('dictation');
          }}
          className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            subMode === 'dictation'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Mic className="w-4 h-4" />
          Dictée
        </button>
      </div>

      {/* Speed control */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
          Vitesse de lecture
        </span>
        <div className="flex items-center gap-1.5">
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setRate(sp)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold tabular-nums border cursor-pointer ${
                rate === sp
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                  : 'bg-white dark:bg-[#0D1117] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}

      {!supportsSpeech && (
        <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3">
          Ton navigateur ne semble pas proposer la synthèse vocale. Essaie avec Chrome, Safari ou Edge.
        </p>
      )}

      {subMode === 'listen' ? (
        <div className="space-y-4">
          {/* Source picker */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setListenSource('course');
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                listenSource === 'course'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117]'
              }`}
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Le cours complet
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Texte saisi
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setListenSource('fiche');
              }}
              disabled={!fiche}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50 ${
                listenSource === 'fiche'
                  ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117]'
              }`}
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Fiche de révision
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {fiche ? 'Prête à lire' : 'Génère la fiche d’abord'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                if (eveningSummary) {
                  setListenSource('evening');
                } else {
                  handleGenerateEvening();
                }
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                listenSource === 'evening'
                  ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117]'
              }`}
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1">
                <Moon className="w-3.5 h-3.5 text-violet-500" />
                Résumé du soir
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {eveningSummary ? 'Version audio prête' : 'Générer (IA)'}
              </p>
            </button>
          </div>

          {loadingSummary && (
            <div className="py-6 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-violet-600" />
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Rédaction du résumé du soir…
              </p>
            </div>
          )}

          {/* Player card */}
          <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white p-5 sm:p-6 space-y-4 shadow-lg shadow-indigo-500/20">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-white/75 font-semibold">
                  {listenSource === 'evening'
                    ? 'Résumé du soir'
                    : listenSource === 'fiche'
                    ? 'Fiche de révision'
                    : 'Lecture du cours'}
                </p>
                <p className="font-display text-base font-bold truncate">
                  {course.title}
                </p>
              </div>
              {listenSource === 'evening' && (
                <button
                  type="button"
                  onClick={handleGenerateEvening}
                  aria-label="Régénérer le résumé du soir"
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={stopSpeech}
                aria-label="Stop"
                className="w-12 h-12 rounded-2xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <Square className="w-5 h-5 fill-current" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) {
                    togglePause();
                  } else {
                    speakText(getListenText());
                  }
                }}
                aria-label={isSpeaking && !isPaused ? 'Pause' : 'Lecture'}
                className="w-16 h-16 rounded-full bg-white text-indigo-700 hover:scale-105 transition-transform flex items-center justify-center shadow-lg cursor-pointer"
              >
                {isSpeaking && !isPaused ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                )}
              </button>
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-xs font-bold tabular-nums">
                {rate}x
              </div>
            </div>
          </div>

          {listenSource === 'evening' && eveningSummary && (
            <div className="rounded-2xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 p-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {eveningSummary}
            </div>
          )}
        </div>
      ) : (
        /* DICTATION MODE */
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleUseCourseDictation}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Utiliser le texte du cours
            </button>
            <button
              type="button"
              onClick={handleGenerateAiDictation}
              disabled={loadingDictation}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loadingDictation ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
              Générer une dictée adaptée
            </button>
          </div>

          {dictationSummary ? (
            <SessionSummaryCard
              summary={dictationSummary}
              primaryLabel="Refaire une dictée"
              onPrimaryAction={() => {
                setDictationSummary(null);
                setSentenceIdx(0);
                setTypedText('');
                setCorrection(null);
                setSessionScores([]);
                setSessionMissed([]);
              }}
              secondaryLabel="Fermer le bilan"
              onSecondaryAction={() => setDictationSummary(null)}
            />
          ) : dictation && dictation.sentences.length > 0 ? (
            <div className="rounded-2xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-violet-700 dark:text-violet-300 truncate">
                  {dictation.title}
                </span>
                <span className="font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  Phrase {sentenceIdx + 1} / {dictation.sentences.length}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakText(currentSentence, rate)}
                  className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Écouter la phrase
                </button>
                <button
                  type="button"
                  onClick={() => speakText(currentSentence, 0.75)}
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Répéter lentement
                </button>
              </div>

              <textarea
                rows={3}
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Tape exactement ce que tu entends…"
                className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] text-sm text-slate-900 dark:text-slate-100"
              />

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleCheckSentence}
                  disabled={checking || !typedText.trim()}
                  className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {checking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Corriger ma phrase
                </button>

                {correction && (
                  sentenceIdx + 1 < dictation.sentences.length ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSentenceIdx((i) => i + 1);
                        setTypedText('');
                        setCorrection(null);
                      }}
                      className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Phrase suivante →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={finishDictationSession}
                      className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Voir mon bilan (+{XP_REWARDS.dictationSession} XP)
                    </button>
                  )
                )}
              </div>

              {/* Correction feedback */}
              {correction && (
                <div
                  className={`rounded-2xl p-4 border space-y-3 ${
                    correction.isPerfect
                      ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/60'
                      : 'bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {correction.encouragement}
                    </p>
                    <span className="text-xs font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">
                      {correction.score} %
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-200 bg-white/80 dark:bg-[#161B22]/80 p-3 rounded-xl">
                    <span className="font-bold">Phrase correcte :</span>{' '}
                    {correction.correctedSentence}
                  </p>

                  {correction.mistakes.length > 0 && (
                    <ul className="space-y-2">
                      {correction.mistakes.map((m, idx) => (
                        <li
                          key={idx}
                          className="text-xs bg-white dark:bg-[#161B22] rounded-xl p-3 border border-slate-200/80 dark:border-slate-800"
                        >
                          <p className="font-bold">
                            <span className="bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200 px-1.5 py-0.5 rounded line-through">
                              {m.written || '(manquant)'}
                            </span>{' '}
                            →{' '}
                            <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200 px-1.5 py-0.5 rounded">
                              {m.expected}
                            </span>
                          </p>
                          <p className="mt-1 text-slate-600 dark:text-slate-300">
                            {m.explanation}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
              Choisis une source ci-dessus pour démarrer la dictée phrase par phrase.
            </p>
          )}

          {/* Missed words rework list */}
          {missedWords.length > 0 && (
            <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-rose-800 dark:text-rose-300">
                  Mots ratés à retravailler ({missedWords.length})
                </p>
                <button
                  type="button"
                  onClick={() => onSaveMissedWords([])}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Vider
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {missedWords.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => {
                      setPracticeWord(word);
                      setPracticeInput('');
                      speakText(word, 0.8);
                    }}
                    className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-[#161B22] border border-rose-200 dark:border-rose-800 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-rose-500" />
                    {word}
                  </button>
                ))}
              </div>

              {practiceWord && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={practiceInput}
                    onChange={(e) => setPracticeInput(e.target.value)}
                    placeholder="Réécris le mot entendu sans faute…"
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        practiceInput.trim().toLowerCase() ===
                        practiceWord.toLowerCase()
                      ) {
                        onSaveMissedWords(
                          missedWords.filter((w) => w !== practiceWord)
                        );
                        setPracticeWord(null);
                        setPracticeInput('');
                        onToast(`Bravo ! « ${practiceWord} » est maîtrisé.`);
                      } else {
                        onToast(
                          `Pas encore : la bonne orthographe est « ${practiceWord} ».`,
                          'info'
                        );
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Vérifier
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
