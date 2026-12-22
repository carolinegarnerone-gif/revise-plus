import { getCompanionMessage } from '../constants/gamification';
import { MoodId } from '../types';

interface CompanionCardProps {
  level: number;
  levelName: string;
  streak: number;
  mood: MoodId | null;
}

function getStageLabel(level: number): string {
  if (level >= 10) return 'Lumo · Maître doré';
  if (level >= 7) return 'Lumo · Diplômé';
  if (level >= 5) return 'Lumo · Savant à lunettes';
  if (level >= 3) return 'Lumo · Explorateur';
  return 'Lumo · Poussin curieux';
}

export function CompanionCard({
  level,
  levelName,
  streak,
  mood,
}: CompanionCardProps) {
  const message = getCompanionMessage(level, streak, mood);
  const stage = getStageLabel(level);

  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-white/85 dark:bg-[#0D1117]/75 border border-indigo-200/70 dark:border-indigo-800/50 p-3.5">
      {/* Inline SVG evolving mascot */}
      <div className="w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-blue-100 via-violet-100 to-amber-100 dark:from-blue-900/50 dark:via-violet-900/50 dark:to-amber-900/40 flex items-center justify-center relative">
        <svg
          viewBox="0 0 80 80"
          className="w-14 h-14"
          role="img"
          aria-label={stage}
        >
          {/* Soft aura for level 10 */}
          {level >= 10 && (
            <circle cx="40" cy="40" r="35" fill="#FDE047" opacity="0.28" />
          )}

          {/* Body */}
          <ellipse cx="40" cy="48" rx="22" ry="20" fill="#6366F1" />
          {/* Belly */}
          <ellipse cx="40" cy="53" rx="14" ry="12" fill="#E0E7FF" />

          {/* Ears / Tufts */}
          <polygon points="22,34 19,19 32,27" fill="#4F46E5" />
          <polygon points="58,34 61,19 48,27" fill="#4F46E5" />

          {/* Scarf for level 3+ */}
          {level >= 3 && (
            <path
              d="M23 53 Q40 60 57 53 L55 59 Q40 65 25 59 Z"
              fill="#F43F5E"
            />
          )}

          {/* Wings */}
          <ellipse cx="18" cy="49" rx="5" ry="10" fill="#4F46E5" transform="rotate(14 18 49)" />
          <ellipse cx="62" cy="49" rx="5" ry="10" fill="#4F46E5" transform="rotate(-14 62 49)" />

          {/* Eyes */}
          <circle cx="32" cy="40" r="6" fill="#FFFFFF" />
          <circle cx="48" cy="40" r="6" fill="#FFFFFF" />
          <circle cx="33" cy="40" r="2.8" fill="#1E1B4B" />
          <circle cx="49" cy="40" r="2.8" fill="#1E1B4B" />
          <circle cx="34" cy="39" r="1" fill="#FFFFFF" />
          <circle cx="50" cy="39" r="1" fill="#FFFFFF" />

          {/* Glasses for level 5+ */}
          {level >= 5 && (
            <g fill="none" stroke="#F59E0B" strokeWidth="2.2">
              <circle cx="32" cy="40" r="7.5" />
              <circle cx="48" cy="40" r="7.5" />
              <line x1="39.5" y1="40" x2="40.5" y2="40" />
            </g>
          )}

          {/* Cute beak */}
          <polygon points="36.5,45 43.5,45 40,51" fill="#F59E0B" />

          {/* Feet */}
          <ellipse cx="33" cy="67" rx="4.5" ry="2.5" fill="#F59E0B" />
          <ellipse cx="47" cy="67" rx="4.5" ry="2.5" fill="#F59E0B" />

          {/* Graduation cap for level 7-9 */}
          {level >= 7 && level < 10 && (
            <g>
              <polygon points="40,12 60,20 40,28 20,20" fill="#1E293B" />
              <rect x="30" y="21" width="20" height="6" rx="2" fill="#334155" />
              <line x1="56" y1="22" x2="56" y2="33" stroke="#F59E0B" strokeWidth="2" />
              <circle cx="56" cy="33" r="2" fill="#F59E0B" />
            </g>
          )}

          {/* Golden crown for level 10 */}
          {level >= 10 && (
            <g>
              <polygon
                points="26,27 29,14 35,21 40,11 45,21 51,14 54,27"
                fill="#FACC15"
                stroke="#D97706"
                strokeWidth="1.5"
              />
              <circle cx="40" cy="12" r="2" fill="#F43F5E" />
            </g>
          )}
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5 flex-wrap">
          <span>{stage}</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Niv. {level} {levelName}
          </span>
        </p>
        <p className="mt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-snug">
          {message}
        </p>
      </div>
    </div>
  );
}
