import { useEffect } from 'react';
import type { SlotItem } from '@/engine/schedule';

/**
 * Opens the day editor or the move sheet from any card without threading
 * props through the timetable: a window event carries the date (and the task),
 * and the one copy of each sheet mounted on My Day listens.
 */

const EDIT = 'blueprint:edit-day';
const MOVE = 'blueprint:move-task';

export interface MoveRequest {
  date: string;
  item: Pick<SlotItem, 'id' | 'title' | 'minutes'>;
}

export function openDayEditor(date: string): void {
  window.dispatchEvent(new CustomEvent<string>(EDIT, { detail: date }));
}

export function openMoveSheet(req: MoveRequest): void {
  window.dispatchEvent(new CustomEvent<MoveRequest>(MOVE, { detail: req }));
}

export function useDayEditorRequests(onOpen: (date: string) => void): void {
  useEffect(() => {
    const handler = (e: Event) => onOpen((e as CustomEvent<string>).detail);
    window.addEventListener(EDIT, handler);
    return () => window.removeEventListener(EDIT, handler);
  }, [onOpen]);
}

export function useMoveRequests(onOpen: (req: MoveRequest) => void): void {
  useEffect(() => {
    const handler = (e: Event) => onOpen((e as CustomEvent<MoveRequest>).detail);
    window.addEventListener(MOVE, handler);
    return () => window.removeEventListener(MOVE, handler);
  }, [onOpen]);
}
