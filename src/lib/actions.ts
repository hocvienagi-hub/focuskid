import type { AppState, Level, ScreenLog } from '../types';
import { dateKey } from './dates';

export const SESSION_GOAL: Record<Level, number> = { cap1: 2, cap2: 3, cap3: 4 };

export function emptyLog(date: string): ScreenLog {
  return { date, entertainmentMin: 0, offBeforeBed: null, sleptOnTime: null, mood: null, note: '' };
}

export function patchLog(s: AppState, date: string, patch: Partial<ScreenLog>): AppState {
  const prev = s.screenLogs[date] ?? emptyLog(date);
  return { ...s, screenLogs: { ...s.screenLogs, [date]: { ...prev, ...patch } } };
}

export function addScreenMinutes(s: AppState, delta: number, date: string = dateKey()): AppState {
  const prev = s.screenLogs[date] ?? emptyLog(date);
  return patchLog(s, date, { entertainmentMin: Math.max(0, Math.min(1440, prev.entertainmentMin + delta)) });
}
