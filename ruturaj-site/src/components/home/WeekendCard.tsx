import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, MapPin, Mountain, Sun, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, Chip } from '@/components/ui/primitives';
import { useAppState } from '@/hooks/useAppState';
import { addDays, weekdayOf } from '@/engine/dates';
import { slotsFor } from '@/engine/day-plan';
import { formatClockRange } from '@/engine/clock';
import { HOLIDAY_PLANS, LONG_SLOT_MINUTES, PLACES, PLACE_KIND_LABEL, outingFor, placeById } from '@/data/places';
import type { Place } from '@/data/places';
import { spring } from '@/lib/motion';

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/**
 * From Friday to Sunday: this weekend's time that is his and his time with
 * friends, with real places near Baner and Pashan in the slots the timetable
 * already keeps free, so none of it costs a study block.
 */
export function WeekendCard({ date }: { date: string }) {
  const state = useAppState();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const wd = weekdayOf(date);
  if (wd !== 5 && wd !== 6 && wd !== 0) return null;

  const sat = wd === 5 ? addDays(date, 1) : wd === 6 ? date : addDays(date, -1);
  const sun = addDays(sat, 1);
  const outing = outingFor(sat);
  const at = (d: string, ids: string[]) => slotsFor(state, d).find((s) => ids.includes(s.id));
  const satRun = at(sat, ['sat-move']);
  const satFree = at(sat, ['sat-free']);
  const sunWalk = at(sun, ['sun-move']);
  const sunFree = at(sun, ['sun-free']);
  const friendsFor = (slot: typeof satFree) =>
    slot && (minutes(slot.end) - minutes(slot.start) + 1440) % 1440 >= LONG_SLOT_MINUTES ? outing.longFriends : outing.friends;
  const when = (slot: typeof satFree, day: string) =>
    slot ? `${day} · ${formatClockRange(slot.start, slot.end)}` : day;
  // On Saturday itself a row shows only while its slot is still on today's timetable (a restart replaces them).
  const showRun = wd === 5 || (wd === 6 && Boolean(satRun));
  const showFree = wd === 5 || (wd === 6 && Boolean(satFree));

  return (
    <Card>
      <div className="flex items-center gap-2">
        <MapPin size={16} className="text-accent" />
        <p className="text-[11px] uppercase tracking-[0.12em] text-muted">This weekend · near Baner and Pashan</p>
      </div>
      <ul className="mt-3 space-y-2.5">
        {showRun && (
          <Row icon={<Sun size={15} />} title="Your time" when={when(satRun, 'Sat run')} place={outing.saturdaySolo} />
        )}
        {showFree && (
          <Row icon={<Users size={15} />} title="Friends" when={when(satFree, 'Sat')} place={friendsFor(satFree)} />
        )}
        <Row icon={<Sun size={15} />} title="Your time" when={when(sunWalk, 'Sun walk')} place={outing.solo} />
        <Row icon={<Users size={15} />} title="Friends" when={when(sunFree, 'Sun')} place={friendsFor(sunFree)} />
      </ul>
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileTap={reduce ? undefined : { scale: 0.98 }}
        transition={spring}
        aria-expanded={open}
        className="mt-3 flex min-h-[40px] w-full items-center gap-2 border-t border-line pt-2 text-left text-[12.5px] text-muted"
      >
        <Mountain size={13} />
        Every place, and two for a holiday morning
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={spring}
            className="space-y-2 overflow-hidden pt-1"
          >
            {PLACES.map((p) => (
              <li key={p.id} className="text-[12.5px] leading-snug">
                <span className="font-medium text-fg">{p.name}</span>
                <span className="text-faint">
                  {' '}
                  · {PLACE_KIND_LABEL[p.kind]} · about {p.km} km · {p.best}
                  {HOLIDAY_PLANS.includes(p.id) ? ' · holiday' : ''}
                </span>
              </li>
            ))}
            <li className="pb-1 text-[11.5px] text-faint">
              Distances are rough road estimates from Baner (our own); check the map before you go. Holiday picks:{' '}
              {HOLIDAY_PLANS.map((id) => placeById(id).name).join(' and ')}.
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </Card>
  );
}

function Row({ icon, title, when, place }: { icon: ReactNode; title: string; when: string; place: Place }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[14px] font-medium text-fg">{place.name}</span>
          <Chip>{title}</Chip>
        </div>
        <p className="tnum text-[12px] text-muted">
          {when} · about {place.km} km
        </p>
      </div>
    </li>
  );
}
