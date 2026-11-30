import { Activity, BookOpen, Briefcase, Coffee, Dumbbell, Footprints, ListChecks, Moon, Sunrise, Utensils, type LucideIcon } from 'lucide-react';
import type { EntryKind } from '@/data/routine';

/** One lucide icon and one tone per kind of block, shared by the timetable and the editors. */
export const KIND_ICON: Record<EntryKind, { icon: LucideIcon; text: string; rail: string }> = {
  wake: { icon: Sunrise, text: 'text-warn', rail: 'bg-warn/60' },
  workout: { icon: Dumbbell, text: 'text-success', rail: 'bg-success/70' },
  move: { icon: Activity, text: 'text-success', rail: 'bg-success' },
  meal: { icon: Utensils, text: 'text-muted', rail: 'bg-line2' },
  work: { icon: Briefcase, text: 'text-info', rail: 'bg-info' },
  study: { icon: BookOpen, text: 'text-accent', rail: 'bg-accent' },
  walk: { icon: Footprints, text: 'text-success', rail: 'bg-success/60' },
  free: { icon: Coffee, text: 'text-muted', rail: 'bg-line2' },
  routine: { icon: ListChecks, text: 'text-muted', rail: 'bg-line2' },
  sleep: { icon: Moon, text: 'text-faint', rail: 'bg-line' },
};
