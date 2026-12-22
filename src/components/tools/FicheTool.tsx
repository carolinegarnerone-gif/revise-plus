import {
  BookmarkCheck,
  Edit3,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { XP_REWARDS } from '../../constants/gamification';
import { generateFiche } from '../../services/reviseApi';
import { Course, RevisionSheet, Subject } from '../../types';

interface FicheToolProps {
  course: Course;
  subject?: Subject;
  fiche?: RevisionSheet;
  onSaveFiche: (fiche: RevisionSheet) => void;
  onActivityReward: (
    kind: 'fiche',
    xp: number,
    options?: { onlyOncePerDayKey?: string; silentToast?: boolean }
  ) => { xpAwarded: number; boostedExamTitles: string[] };
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function FicheTool({
  course,
  subject,
  fiche,
  onSaveFiche,
  onActivityReward,
  onToast,
}: FicheToolProps) {
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<RevisionSheet | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateFiche(course, subject);
      onSaveFiche(result);
      onActivityReward('fiche', XP_REWARDS.ficheAction, {
        onlyOncePerDayKey: `fiche_gen_${course.id}`,
      });
      setEditing(false);
      setDraft(null);
      onToast('Fiche de révision générée et sauvegardée.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur lors de la génération.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = () => {
    if (!fiche) return;
    setDraft(structuredClone(fiche));
    setEditing(true);
  };

  const saveEdit = () => {
    if (!draft) return;
    onSaveFiche({
      ...draft,
      keyConcepts: draft.keyConcepts.filter((k) => k.trim()),
      definitions: draft.definitions.filter(
        (d) => d.term.trim() || d.definition.trim()
      ),
      formulasOrDates: draft.formulasOrDates.filter(
        (f) => f.label.trim() || f.value.trim()
      ),
      updatedAt: new Date().toISOString(),
    });
    setEditing(false);
    setDraft(null);
    onToast('Modifications enregistrées.');
  };

  if (loading) {
    return (
      <div className="py-12 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          Analyse du cours et de ses photos…
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Création d’une fiche structurée niveau Brevet.
        </p>
      </div>
    );
  }

  if (!fiche) {
    return (
      <div className="py-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-blue-500/15 to-violet-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
          <FileText className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Fiche de révision intelligente
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Génère automatiquement les notions clés, définitions, formules/dates et l’essentiel à retenir à partir du texte et des photos de ce cours.
          </p>
        </div>
        {error && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3.5 py-2.5 inline-block">
            {error}
          </p>
        )}
        <div>
          <button
            type="button"
            onClick={handleGenerate}
            className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white text-sm font-bold inline-flex items-center gap-2 shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Générer la fiche
          </button>
        </div>
      </div>
    );
  }

  if (editing && draft) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Modifier la fiche
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setDraft(null);
              }}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Annuler
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Enregistrer
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
            L’essentiel à retenir
          </label>
          <textarea
            rows={4}
            value={draft.essentialSummary}
            onChange={(e) =>
              setDraft({ ...draft, essentialSummary: e.target.value })
            }
            className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Notions clés
            </label>
            <button
              type="button"
              onClick={() =>
                setDraft({ ...draft, keyConcepts: [...draft.keyConcepts, ''] })
              }
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter
            </button>
          </div>
          <div className="space-y-2">
            {draft.keyConcepts.map((concept, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={concept}
                  onChange={(e) => {
                    const next = [...draft.keyConcepts];
                    next[idx] = e.target.value;
                    setDraft({ ...draft, keyConcepts: next });
                  }}
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      keyConcepts: draft.keyConcepts.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Supprimer la notion"
                  className="min-h-[40px] min-w-[40px] rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Définitions
            </label>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  definitions: [
                    ...draft.definitions,
                    { term: '', definition: '' },
                  ],
                })
              }
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter
            </button>
          </div>
          <div className="space-y-2.5">
            {draft.definitions.map((def, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 bg-slate-50/60 dark:bg-[#0D1117]/60"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Terme"
                    value={def.term}
                    onChange={(e) => {
                      const next = [...draft.definitions];
                      next[idx] = { ...def, term: e.target.value };
                      setDraft({ ...draft, definitions: next });
                    }}
                    className="flex-1 min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        definitions: draft.definitions.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="min-h-[38px] min-w-[38px] rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="Définition"
                  value={def.definition}
                  onChange={(e) => {
                    const next = [...draft.definitions];
                    next[idx] = { ...def, definition: e.target.value };
                    setDraft({ ...draft, definitions: next });
                  }}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Formules, dates ou personnages clés
            </label>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  formulasOrDates: [
                    ...draft.formulasOrDates,
                    { label: '', value: '' },
                  ],
                })
              }
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter
            </button>
          </div>
          <div className="space-y-2">
            {draft.formulasOrDates.map((item, idx) => (
              <div key={idx} className="grid grid-cols-5 gap-2">
                <input
                  type="text"
                  placeholder="Repère"
                  value={item.label}
                  onChange={(e) => {
                    const next = [...draft.formulasOrDates];
                    next[idx] = { ...item, label: e.target.value };
                    setDraft({ ...draft, formulasOrDates: next });
                  }}
                  className="col-span-2 min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-xs font-semibold text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  placeholder="Valeur / Détail"
                  value={item.value}
                  onChange={(e) => {
                    const next = [...draft.formulasOrDates];
                    next[idx] = { ...item, value: e.target.value };
                    setDraft({ ...draft, formulasOrDates: next });
                  }}
                  className="col-span-2 min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-xs text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      formulasOrDates: draft.formulasOrDates.filter(
                        (_, i) => i !== idx
                      ),
                    })
                  }
                  className="min-h-[38px] rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {fiche.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fiche sauvegardée sur ton appareil
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const res = onActivityReward('fiche', XP_REWARDS.ficheAction, {
                onlyOncePerDayKey: `fiche_read_${course.id}`,
                silentToast: true,
              });
              if (res.xpAwarded > 0) {
                onToast(`Fiche relue ! +${res.xpAwarded} XP gagnés.`);
              } else {
                onToast('Tu as déjà validé la relecture de cette fiche aujourd’hui.', 'info');
              }
            }}
            className="min-h-[38px] px-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            Relue (+{XP_REWARDS.ficheAction} XP)
          </button>
          <button
            type="button"
            onClick={startEdit}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1117] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Modifier
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            className="min-h-[38px] px-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Régénérer
          </button>
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}

      {/* L'essentiel à retenir */}
      <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50 dark:from-blue-950/40 dark:via-indigo-950/40 dark:to-violet-950/40 border border-indigo-200/70 dark:border-indigo-800/60 p-4 sm:p-5">
        <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5 mb-1.5">
          <BookmarkCheck className="w-4 h-4" />
          L’essentiel à retenir
        </p>
        <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
          {fiche.essentialSummary}
        </p>
      </div>

      {/* Notions clés */}
      {fiche.keyConcepts.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
            Notions clés
          </h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {fiche.keyConcepts.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200"
              >
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-cyan-500 to-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Définitions en évidence */}
      {fiche.definitions.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
            Définitions à maîtriser
          </h4>
          <div className="space-y-2.5">
            {fiche.definitions.map((def, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-gradient-to-r from-amber-50/90 to-yellow-50/60 dark:from-amber-950/30 dark:to-yellow-950/20 border border-amber-200/70 dark:border-amber-800/50 p-3.5"
              >
                <p className="text-sm font-bold text-amber-900 dark:text-amber-300">
                  {def.term}
                </p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {def.definition}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formules / Dates / Personnages */}
      {fiche.formulasOrDates.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
            Formules, dates et repères clés
          </h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#0D1117]">
            {fiche.formulasOrDates.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-4 py-3 text-sm"
              >
                <span className="font-semibold text-violet-700 dark:text-violet-300">
                  {item.label}
                </span>
                <span className="text-slate-700 dark:text-slate-200 font-medium sm:text-right">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
