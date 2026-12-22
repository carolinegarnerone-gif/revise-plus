import { Loader2, Network, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { XP_REWARDS } from '../../constants/gamification';
import { generateSchema } from '../../services/reviseApi';
import { Course, SchemaData, Subject } from '../../types';

interface SchemaToolProps {
  course: Course;
  subject?: Subject;
  schema?: SchemaData;
  onSaveSchema: (schema: SchemaData) => void;
  onActivityReward: (
    kind: 'schema',
    xp: number,
    options?: { onlyOncePerDayKey?: string }
  ) => { xpAwarded: number; boostedExamTitles: string[] };
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const BRANCH_COLORS = [
  '#2563EB',
  '#F43F5E',
  '#7C3AED',
  '#F59E0B',
  '#06B6D4',
  '#10B981',
];

export function SchemaTool({
  course,
  subject,
  schema,
  onSaveSchema,
  onActivityReward,
  onToast,
}: SchemaToolProps) {
  const [preferredType, setPreferredType] = useState<
    'auto' | 'mindmap' | 'timeline' | 'comparison'
  >('auto');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateSchema(course, subject, preferredType);
      onSaveSchema(result);
      onActivityReward('schema', XP_REWARDS.schemaCreated, {
        onlyOncePerDayKey: `schema_${course.id}`,
      });
      onToast('Schéma récapitulatif créé et sauvegardé.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur lors de la génération.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          Construction du schéma visuel…
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Organisation claire adaptée à l’écran de ton téléphone.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'auto', label: 'Automatique' },
              { id: 'mindmap', label: 'Carte mentale' },
              { id: 'timeline', label: 'Frise' },
              { id: 'comparison', label: 'Tableau' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPreferredType(opt.id)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                preferredType === opt.id
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-transparent'
                  : 'bg-white dark:bg-[#0D1117] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:brightness-110 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
        >
          {schema ? (
            <RefreshCw className="w-4 h-4" />
          ) : (
            <Network className="w-4 h-4" />
          )}
          {schema ? 'Régénérer le schéma' : 'Créer un schéma'}
        </button>
      </div>

      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}

      {!schema ? (
        <div className="py-8 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500/15 to-emerald-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <Network className="w-7 h-7" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Génère automatiquement une carte mentale colorée, une frise chronologique ou un tableau comparatif selon la nature de ton cours.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-r from-cyan-50 via-blue-50 to-indigo-50 dark:from-cyan-950/30 dark:via-blue-950/30 dark:to-indigo-950/30 border border-cyan-200/70 dark:border-cyan-800/50 p-4">
            <p className="text-xs font-bold text-cyan-700 dark:text-cyan-300">
              {schema.schemaType === 'timeline'
                ? 'Frise chronologique'
                : schema.schemaType === 'comparison'
                ? 'Tableau comparatif'
                : 'Carte mentale'}
            </p>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {schema.title}
            </h3>
            {schema.subtitle && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {schema.subtitle}
              </p>
            )}
          </div>

          {/* Mind Map View with visual CSS connector tree */}
          {schema.schemaType === 'mindmap' && (
            <div className="space-y-0">
              <div className="flex flex-col items-center">
                <div className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white font-display font-bold text-base sm:text-lg text-center shadow-lg shadow-indigo-500/20 max-w-md w-full">
                  {schema.center || schema.title}
                </div>
                <div className="w-0.5 h-5 bg-gradient-to-b from-indigo-500 to-violet-400" />
                <div className="hidden sm:block w-[72%] h-0.5 rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-emerald-500" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2 sm:pt-4">
                {schema.branches.map((branch, idx) => {
                  const color =
                    branch.color && /^#/.test(branch.color)
                      ? branch.color
                      : BRANCH_COLORS[idx % BRANCH_COLORS.length];
                  return (
                    <div key={idx} className="flex flex-col items-center">
                      <span
                        className="w-0.5 h-3 hidden sm:block -mt-4 mb-1"
                        style={{ backgroundColor: color }}
                      />
                      <div className="w-full rounded-2xl bg-white dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs h-full">
                      <div
                        className="px-4 py-2.5 text-white text-sm font-bold flex items-center gap-2"
                        style={{ backgroundColor: color }}
                      >
                        <span className="w-5 h-5 rounded-full bg-white/25 text-[11px] flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="truncate">{branch.label}</span>
                      </div>
                      <ul className="p-3.5 space-y-2">
                        {branch.items.map((item, j) => (
                          <li
                            key={j}
                            className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-snug"
                          >
                            <span
                              className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Timeline View */}
          {schema.schemaType === 'timeline' && (
            <div className="relative pl-6 space-y-4">
              <div className="absolute left-2.5 top-2 bottom-2 w-0.5 rounded-full bg-gradient-to-b from-amber-400 via-rose-500 to-violet-500" />
              {schema.events.map((ev, idx) => {
                const color = BRANCH_COLORS[idx % BRANCH_COLORS.length];
                return (
                  <div key={idx} className="relative">
                    <span
                      className="absolute -left-[19px] top-3.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#161B22]"
                      style={{ backgroundColor: color }}
                    />
                    <div className="rounded-2xl bg-white dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800 p-4">
                      <p
                        className="text-xs font-extrabold tabular-nums"
                        style={{ color }}
                      >
                        {ev.date}
                      </p>
                      <h4 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {ev.title}
                      </h4>
                      <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ev.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Comparison Table View */}
          {schema.schemaType === 'comparison' && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full min-w-[480px] text-left text-xs sm:text-sm">
                <thead className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white">
                  <tr>
                    <th className="px-4 py-3 font-bold">Critère</th>
                    {schema.columns.map((col, idx) => (
                      <th key={idx} className="px-4 py-3 font-bold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#0D1117]">
                  {schema.rows.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white bg-slate-50/70 dark:bg-[#161B22]/60">
                        {row.criterion}
                      </td>
                      {row.values.map((val, j) => (
                        <td
                          key={j}
                          className="px-4 py-3 text-slate-700 dark:text-slate-200 leading-snug"
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
