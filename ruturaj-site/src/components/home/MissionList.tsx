import type { ReactNode } from 'react';
import { Code2, BrainCircuit, RotateCcw } from 'lucide-react';
import { Card, PriorityPill, Chip } from '@/components/ui/primitives';
import { TaskCheckbox } from '@/components/ui/controls';
import { MissButton, MissedNote } from '@/components/ui/MissButton';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { todayISO } from '@/engine/dates';
import { formatHM } from '@/engine/schedule';
import { missedIds, setMissed } from '@/engine/missed';
import type { DailyPlan, Mission } from '@/engine/planner';
import { coachFor, TIER_SHORT } from '@/data/foundation';
import { MissionCard, CarriedChip } from './MissionCard';
import { splitText } from './LessonMeta';

/**
 * Today's work in the order the day runs: revise first, then the AI track,
 * then the DSA track. Ticking writes the course and the day log together, so
 * the day score and the roadmap can never disagree. The cross marks a task
 * not done: it stays on today's score and comes back first tomorrow.
 */
export function MissionList({ plan }: { plan: DailyPlan }) {
  const state = useAppState();
  const update = useUpdateState();
  const today = todayISO();
  const completed = new Set(state.days[today]?.completed ?? []);
  const crossed = missedIds(state, today);
  const miss = (id: string, next: boolean) => update((draft) => setMissed(draft, today, id, next, plan.plannedIds));

  const isDone = (id: string): boolean => {
    if (!plan.gateOpen) return Boolean(state.foundation[id]);
    return state.tasks[id]?.status === 'done';
  };

  /** Marks the day log; for a course item also the course itself. */
  const toggle = (id: string, next: boolean, course = true) => {
    update((draft) => {
      if (course && !plan.gateOpen) {
        if (next) draft.foundation[id] = true;
        else delete draft.foundation[id];
      } else if (course) {
        draft.tasks[id] = { ...draft.tasks[id], status: next ? 'done' : 'todo', completedOn: next ? today : undefined };
      }
      const log = (draft.days[today] ??= { planned: plan.plannedIds, completed: [] });
      const set = new Set(log.completed);
      if (next) set.add(id);
      else set.delete(id);
      log.completed = [...set];
      if (next) setMissed(draft, today, id, false, plan.plannedIds);
    });
  };

  if (plan.missions.length === 0 && !plan.recall) {
    return (
      <Card>
        <p className="text-[14px]">Nothing queued.</p>
        <p className="mt-1 text-[13px] text-muted">
          {plan.gateOpen
            ? 'Every unblocked task is done. Open the roadmap and pull the next milestone forward.'
            : 'All foundation milestones are ticked. Open the roadmap to clear the gate.'}
        </p>
      </Card>
    );
  }

  const ai = plan.missions.filter((m) => m.kind !== 'foundation' || m.stream === 'ai');
  const dsa = plan.missions.filter((m) => m.kind === 'foundation' && m.stream === 'dsa');
  let n = 0;
  const card = (m: Mission) => {
    n += 1;
    return <MissionRow key={m.kind === 'foundation' ? m.milestone.id : m.scored.task.id} m={m} index={n - 1} isDone={isDone} toggle={toggle} crossed={crossed} miss={miss} />;
  };

  return (
    <div className="space-y-5">
      {plan.recall && (
        <Group icon={<RotateCcw size={13} />} title="Revise first" tone="text-warn" hint={formatHM(plan.recall.minutes)}>
          <Card tone="warn" className="flex items-start gap-1 p-1">
            <TaskCheckbox
              checked={completed.has(plan.recall.id)}
              onChange={(v) => toggle(plan.recall!.id, v, false)}
              label="Write what you remember, then check your notes"
              sublabel={
                <span className="mt-1 block">
                  {plan.recall.modules.map((t) => (
                    <span key={t} className="block text-[12.5px] text-muted">
                      {t}
                    </span>
                  ))}
                  {crossed.has(plan.recall.id) && <MissedNote />}
                </span>
              }
            />
            {!completed.has(plan.recall.id) && (
              <MissButton missed={crossed.has(plan.recall.id)} onChange={(v) => miss(plan.recall!.id, v)} label="Revision" />
            )}
          </Card>
        </Group>
      )}

      {ai.length > 0 && (
        <Group
          icon={<BrainCircuit size={13} />}
          title={plan.gateOpen ? 'Next up' : 'AI track · first'}
          tone="text-accent"
          hint={formatHM(ai.reduce((x, m) => x + (m.kind === 'foundation' ? m.milestone.estMinutes : m.scored.task.estMinutes), 0))}
        >
          <div className="space-y-3">{ai.map(card)}</div>
        </Group>
      )}

      {dsa.length > 0 && (
        <Group
          icon={<Code2 size={13} />}
          title="DSA track · Java"
          tone="text-dsa"
          hint={formatHM(dsa.reduce((x, m) => x + (m.kind === 'foundation' ? m.milestone.estMinutes : 0), 0))}
        >
          <div className="space-y-3">{dsa.map(card)}</div>
        </Group>
      )}

      {plan.dsa.active && (
        <Card>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 text-dsa">
              <Code2 size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-medium">{plan.dsa.headline}</p>
                <Chip tone="dsa">DSA</Chip>
              </div>
              <p className="mt-1.5 text-[13px] text-muted">{plan.dsa.note}</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function Group({ icon, title, tone, hint, children }: { icon: ReactNode; title: string; tone: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <p className={`inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] ${tone}`}>
          {icon}
          {title}
        </p>
        {hint && <span className="tnum text-[11px] text-faint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function MissionRow({
  m,
  index,
  isDone,
  toggle,
  crossed,
  miss,
}: {
  m: Mission;
  index: number;
  isDone: (id: string) => boolean;
  toggle: (id: string, next: boolean) => void;
  crossed: ReadonlySet<string>;
  miss: (id: string, next: boolean) => void;
}) {
  if (m.kind === 'foundation') {
    return (
      <MissionCard
        index={index}
        id={m.milestone.id}
        title={m.milestone.title}
        meta={
          <>
            {m.carriedFrom && <CarriedChip from={m.carriedFrom} />}
            <Chip tone={m.stream === 'dsa' ? 'dsa' : 'accent'}>{TIER_SHORT[m.subject.tier]}</Chip>
            <Chip>{formatHM(m.milestone.estMinutes)}</Chip>
            <Chip>{m.subject.name}</Chip>
            {!m.milestone.mandatory && <Chip>Optional</Chip>}
          </>
        }
        coach={coachFor(m.subject.id)}
        split={splitText(m.milestone.estMinutes, m.milestone.proof)}
        {...(m.milestone.link ? { link: m.milestone.link } : {})}
        checked={isDone(m.milestone.id)}
        onToggle={(v) => toggle(m.milestone.id, v)}
        missed={crossed.has(m.milestone.id)}
        onMiss={(v) => miss(m.milestone.id, v)}
      />
    );
  }
  const { task, reasons, score } = m.scored;
  return (
    <MissionCard
      index={index}
      id={task.id}
      title={task.title}
      priority={<PriorityPill priority={task.priority} />}
      meta={
        <>
          {m.carriedFrom && <CarriedChip from={m.carriedFrom} />}
          <Chip>{formatHM(task.estMinutes)}</Chip>
          {task.source && <Chip>{task.source}</Chip>}
          {task.interviewCritical && <Chip tone="accent">Interview-critical</Chip>}
          {task.portfolioCritical && <Chip tone="info">Portfolio</Chip>}
        </>
      }
      rationale={task.rationale}
      reasons={reasons}
      score={score}
      checked={isDone(task.id)}
      onToggle={(v) => toggle(task.id, v)}
      missed={crossed.has(task.id)}
      onMiss={(v) => miss(task.id, v)}
    />
  );
}
