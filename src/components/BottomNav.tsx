import {
  BookOpen,
  CalendarCheck2,
  Home,
  LayoutGrid,
} from 'lucide-react';
import { MainTab } from '../types';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

const ITEMS: Array<{
  id: MainTab;
  label: string;
  Icon: typeof Home;
}> = [
  { id: 'home', label: 'Accueil', Icon: Home },
  { id: 'subjects', label: 'Matières', Icon: LayoutGrid },
  { id: 'courses', label: 'Mes Cours', Icon: BookOpen },
  { id: 'organisation', label: 'Organisation', Icon: CalendarCheck2 },
];

const TAB_STYLES: Record<MainTab, string> = {
  home: 'text-blue-600 dark:text-blue-400',
  subjects: 'text-violet-600 dark:text-violet-400',
  courses: 'text-rose-500 dark:text-rose-400',
  organisation: 'text-emerald-600 dark:text-emerald-400',
};

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigation mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-4 h-14 items-center px-1">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer relative ${
                isActive
                  ? TAB_STYLES[id]
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 w-8 h-[3px] rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-rose-500" />
              )}
              <Icon
                className="w-5 h-5"
                strokeWidth={isActive ? 2.4 : 1.9}
              />
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
