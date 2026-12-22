import {
  CheckCircle2,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { XP_REWARDS } from '../../constants/gamification';
import { generateFlashcards } from '../../services/reviseApi';
import {
  Course,
  FlashcardItem,
  SessionSummaryData,
  Subject,
} from '../../types';
import { generateId } from '../../utils/storage';
import { SessionSummaryCard } from '../SessionSummaryCard';

interface FlashcardsToolProps {
  course: Course;
  subject?: Subject;
  cards: FlashcardItem[];
  onSaveCards: (cards: FlashcardItem[]) => void;
  onActivityReward: (
    kind: 'flashcards',
    xp: number,
    options?: { silentToast?: boolean }
  ) => { xpAwarded: number; boostedExamTitles: string[] };
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function FlashcardsTool({
  course,
  subject,
  cards,
  onSaveCards,
  onActivityReward,
  onToast,
}: FlashcardsToolProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewOnlyMode, setReviewOnlyMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [sessionSummary, setSessionSummary] =
    useState<SessionSummaryData | null>(null);

  const deck = reviewOnlyMode
    ? cards.filter((c) => c.status === 'review')
    : cards;
  const safeIndex = deck.length > 0 ? currentIndex % deck.length : 0;
  const currentCard = deck[safeIndex];

  const knownCount = cards.filter((c) => c.status === 'known').length;
  const reviewCount = cards.filter((c) => c.status === 'review').length;

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const generated = await generateFlashcards(course, subject);
      onSaveCards(generated);
      setReviewOnlyMode(false);
      setCurrentIndex(0);
      setFlipped(false);
      onToast(`${generated.length} flashcards générées et sauvegardées.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur lors de la génération.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const finishSession = (snapshotCards: FlashcardItem[]) => {
    const mastered = snapshotCards
      .filter((c) => c.status === 'known')
      .map((c) => c.front);
    const toReview = snapshotCards
      .filter((c) => c.status === 'review')
      .map((c) => c.front);
    const reward = onActivityReward('flashcards', XP_REWARDS.flashcardsSession, {
      silentToast: true,
    });
    setSessionSummary({
      kind: 'flashcards',
      title: `Flashcards : ${course.title}`,
      scoreLabel: `${mastered.length} / ${snapshotCards.length} maîtrisées`,
      xpEarned: reward.xpAwarded,
      masteredItems: mastered,
      toReviewItems: toReview,
      boostedExamTitles: reward.boostedExamTitles,
    });
  };

  const markCard = (status: 'known' | 'review') => {
    if (!currentCard) return;
    const updated = cards.map((c) =>
      c.id === currentCard.id ? { ...c, status } : c
    );
    onSaveCards(updated);
    setFlipped(false);
    if (reviewOnlyMode) {
      const remaining = updated.filter((c) => c.status === 'review');
      if (remaining.length === 0) {
        setReviewOnlyMode(false);
        setCurrentIndex(0);
        finishSession(updated);
        return;
      }
      setCurrentIndex((i) => (i + 1) % remaining.length);
    } else if (safeIndex + 1 >= deck.length) {
      setCurrentIndex(0);
      finishSession(updated);
    } else {
      setCurrentIndex((i) => (i + 1) % cards.length);
    }
  };

  const handleAddManual = (e: FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const card: FlashcardItem = {
      id: generateId('fc'),
      front: newFront.trim(),
      back: newBack.trim(),
      status: 'new',
    };
    onSaveCards([...cards, card]);
    setNewFront('');
    setNewBack('');
    setShowAddForm(false);
    onToast('Carte ajoutée au paquet.');
  };

  const deleteCard = (id: string) => {
    const next = cards.filter((c) => c.id !== id);
    onSaveCards(next);
    setFlipped(false);
    setCurrentIndex(0);
  };

  if (loading) {
    return (
      <div className="py-12 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-lg shadow-violet-500/20">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          Création de tes cartes mémoire…
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Génération de 8 à 12 flashcards à partir de ton cours.
        </p>
      </div>
    );
  }

  if (sessionSummary) {
    return (
      <SessionSummaryCard
        summary={sessionSummary}
        primaryLabel={
          reviewCount > 0 ? `Revoir les ${reviewCount} difficiles` : 'Recommencer'
        }
        onPrimaryAction={() => {
          setSessionSummary(null);
          setReviewOnlyMode(reviewCount > 0);
          setCurrentIndex(0);
          setFlipped(false);
        }}
        secondaryLabel="Voir mes cartes"
        onSecondaryAction={() => setSessionSummary(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
          {cards.length > 0
            ? `${cards.length} cartes · ${knownCount} maîtrisée${knownCount > 1 ? 's' : ''} · ${reviewCount} à revoir`
            : 'Aucune flashcard enregistrée'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter une carte
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {cards.length > 0 ? (
              <RefreshCw className="w-3.5 h-3.5" />
            ) : (
              <Layers className="w-3.5 h-3.5" />
            )}
            {cards.length > 0 ? 'Régénérer' : 'Générer des flashcards'}
          </button>
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}

      {/* Manual add form */}
      {showAddForm && (
        <form
          onSubmit={handleAddManual}
          className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800/60 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-violet-800 dark:text-violet-300">
            Nouvelle carte manuelle
          </p>
          <input
            type="text"
            required
            placeholder="Recto : question ou notion"
            value={newFront}
            onChange={(e) => setNewFront(e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
          />
          <textarea
            rows={2}
            required
            placeholder="Verso : réponse ou définition"
            value={newBack}
            onChange={(e) => setNewBack(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="min-h-[38px] px-4 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
            >
              Ajouter
            </button>
          </div>
        </form>
      )}

      {/* Empty state */}
      {cards.length === 0 ? (
        <div className="py-8 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-violet-500/15 to-fuchsia-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <Layers className="w-7 h-7" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
            Clique sur « Générer des flashcards » pour obtenir automatiquement 8 à 12 cartes à retourner, ou crée tes propres cartes.
          </p>
        </div>
      ) : (
        <>
          {/* Progress & mode toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                Carte {safeIndex + 1} / {deck.length}
                {reviewOnlyMode ? ' · Mode À revoir' : ''}
              </span>
              {reviewCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewOnlyMode((v) => !v);
                    setCurrentIndex(0);
                    setFlipped(false);
                  }}
                  className="font-bold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {reviewOnlyMode
                    ? 'Voir tout le paquet'
                    : `Revoir les ${reviewCount} difficiles`}
                </button>
              )}
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-emerald-400 transition-all duration-300"
                style={{
                  width: `${cards.length > 0 ? Math.round((knownCount / cards.length) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          {/* 3D Flip Card */}
          {currentCard && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="w-full perspective-1000 cursor-pointer block text-left"
                aria-label="Retourner la flashcard"
              >
                <div
                  className={`relative w-full min-h-[220px] sm:min-h-[240px] transition-transform duration-500 preserve-3d ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden rounded-3xl p-6 flex flex-col justify-between bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
                    <div className="flex items-center justify-between text-xs font-semibold text-white/80">
                      <span>Recto · Question</span>
                      <span>
                        {currentCard.status === 'known'
                          ? 'Maîtrisée'
                          : currentCard.status === 'review'
                          ? 'À revoir'
                          : 'Nouvelle'}
                      </span>
                    </div>
                    <p className="font-display text-lg sm:text-xl font-bold text-center leading-snug my-auto py-4">
                      {currentCard.front}
                    </p>
                    <p className="text-center text-xs text-white/75">
                      Appuie pour voir la réponse
                    </p>
                  </div>

                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl p-6 flex flex-col justify-between bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-lg shadow-emerald-500/20">
                    <div className="flex items-center justify-between text-xs font-semibold text-white/85">
                      <span>Verso · Réponse</span>
                      <span>Retourner</span>
                    </div>
                    <p className="text-base sm:text-lg font-semibold text-center leading-relaxed my-auto py-4">
                      {currentCard.back}
                    </p>
                    <p className="text-center text-xs text-white/80">
                      Indique si tu maîtrises cette carte
                    </p>
                  </div>
                </div>
              </button>

              {/* Action buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => markCard('review')}
                  className="min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  À revoir
                </button>
                <button
                  type="button"
                  onClick={() => markCard('known')}
                  className="min-h-[48px] rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Je sais
                </button>
              </div>
            </div>
          )}

          {/* Compact list of all cards */}
          <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117]/60">
            <summary className="px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              Voir la liste complète ({cards.length} cartes)
            </summary>
            <ul className="divide-y divide-slate-200/70 dark:divide-slate-800 px-4 pb-2">
              {cards.map((c, idx) => (
                <li
                  key={c.id}
                  className="py-2.5 flex items-start justify-between gap-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setReviewOnlyMode(false);
                      setCurrentIndex(idx);
                      setFlipped(false);
                    }}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {c.front}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {c.back}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCard(c.id)}
                    aria-label="Supprimer cette carte"
                    className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}
