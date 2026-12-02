import { Sunrise, Target, Route, ListChecks, FolderGit2, Activity, BarChart3, Settings, AlarmClock, type LucideIcon } from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  /** Shorter label for the mobile bottom bar, where five items share 375px. */
  short?: string;
  icon: LucideIcon;
  /** Shown in the mobile bottom bar rather than the overflow sheet. */
  primary?: boolean;
}

/** Nine destinations. Surprise Prep sits second only while it is the active priority. */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'home', label: 'My Day', icon: Sunrise, primary: true },
  { id: 'prep', label: 'Surprise Prep', short: 'Prep', icon: Target, primary: true },
  { id: 'roadmap', label: 'Courses', icon: Route, primary: true },
  { id: 'sheets', label: 'Sheets', icon: ListChecks },
  { id: 'fitness', label: 'Fitness', icon: Activity, primary: true },
  { id: 'alarm', label: 'Alarm', icon: AlarmClock },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const PRIMARY_NAV = NAV_ITEMS.filter((n) => n.primary);
export const OVERFLOW_NAV = NAV_ITEMS.filter((n) => !n.primary);

const byId = (id: string): NavItem => NAV_ITEMS.find((n) => n.id === id) as NavItem;

/**
 * The navigation for the current phase. While surprise prep is the daily
 * programme it sits in the bottom bar. Since 30 Nov 2026 it is stopped: the
 * sheets hold its DSA problems and the system design topics, and the paused
 * tracker opens from Settings, one tap from resuming.
 */
export function navFor(phase: 'amazon' | 'general'): { all: NavItem[]; primary: NavItem[]; overflow: NavItem[] } {
  if (phase === 'amazon') return { all: [...NAV_ITEMS], primary: [...PRIMARY_NAV], overflow: [...OVERFLOW_NAV] };
  const primaryIds = ['home', 'roadmap', 'sheets', 'fitness'];
  const all = ['home', 'roadmap', 'sheets', 'fitness', 'alarm', 'progress', 'projects', 'settings'].map(byId);
  return { all, primary: primaryIds.map(byId), overflow: all.filter((n) => !primaryIds.includes(n.id)) };
}

/** Old hashes from the previous navigation keep working. */
export const LEGACY_ROUTES: Record<string, string> = {
  amazon: 'prep',
  today: 'home',
  dsa: 'progress',
  ai: 'roadmap',
  sde: 'roadmap',
  job: 'projects',
  work: 'projects',
  health: 'fitness',
  email: 'settings',
  analytics: 'progress',
};

export function navLabel(id: string): string {
  return NAV_ITEMS.find((n) => n.id === id)?.label ?? 'My Day';
}
