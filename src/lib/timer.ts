import { useEffect, useRef, useState } from 'react';
import type { AppState, RunningTimer } from '../types';
import { useStore, newId } from './store';
import { dateKey } from './dates';
import { chime } from './sound';
import { showSystemNotification } from './reminders';

export function elapsedMs(t: RunningTimer, now = Date.now()): number {
  const end = t.pausedAt ?? now;
  return Math.max(0, end - t.startedAt - t.pausedTotalMs);
}

export function remainingSec(t: RunningTimer, now = Date.now()): number {
  return Math.max(0, t.plannedMin * 60 - elapsedMs(t, now) / 1000);
}

export function startTimer(s: AppState, mode: 'focus' | 'break', subject: string, plannedMin: number): AppState {
  return { ...s, timer: { mode, subject, plannedMin, startedAt: Date.now(), pausedAt: null, pausedTotalMs: 0, leftAppCount: 0 } };
}

export function pauseTimer(s: AppState): AppState {
  if (!s.timer || s.timer.pausedAt) return s;
  return { ...s, timer: { ...s.timer, pausedAt: Date.now() } };
}

export function resumeTimer(s: AppState): AppState {
  if (!s.timer || !s.timer.pausedAt) return s;
  return { ...s, timer: { ...s.timer, pausedTotalMs: s.timer.pausedTotalMs + (Date.now() - s.timer.pausedAt), pausedAt: null } };
}

/** Dừng phiên. Phiên tập trung >= 1 phút được ghi lại (completed nếu chạy hết giờ). */
export function stopTimer(s: AppState, completed: boolean): AppState {
  const t = s.timer;
  if (!t) return s;
  if (t.mode === 'break') return { ...s, timer: null };
  const actualMin = Math.round(elapsedMs(t) / 60000);
  if (actualMin < 1) return { ...s, timer: null };
  const session = {
    id: newId('fs'),
    date: dateKey(new Date(t.startedAt)),
    startedAt: new Date(t.startedAt).toISOString(),
    plannedMin: t.plannedMin,
    actualMin: completed ? t.plannedMin : actualMin,
    subject: t.subject,
    completed,
    leftAppCount: t.leftAppCount,
  };
  return { ...s, timer: null, sessions: [...s.sessions, session] };
}

/**
 * Bộ máy hẹn giờ chạy ở cấp App: phát hiện hết giờ kể cả khi đang ở trang khác,
 * đếm số lần rời app trong phiên tập trung, phát chuông + thông báo.
 */
export function useTimerEngine() {
  const { state, update } = useStore();
  const [, force] = useState(0);
  const [justFinished, setJustFinished] = useState<null | 'focus' | 'break'>(null);
  const timerRef = useRef(state.timer);
  timerRef.current = state.timer;
  const soundOn = state.profile?.soundOn ?? true;

  useEffect(() => {
    if (!state.timer) return;
    const id = window.setInterval(() => {
      const t = timerRef.current;
      if (!t) return;
      force((n) => n + 1);
      if (!t.pausedAt && remainingSec(t) <= 0) {
        const mode = t.mode;
        update((s) => stopTimer(s, true));
        if (soundOn) chime();
        void showSystemNotification({
          key: `timer-${t.startedAt}`,
          title: mode === 'focus' ? '🎉 Hoàn thành phiên tập trung!' : '⏰ Hết giờ nghỉ',
          body: mode === 'focus' ? 'Đứng dậy vươn vai, uống nước rồi nghỉ ngắn nhé.' : 'Sẵn sàng cho phiên tiếp theo chưa?',
        });
        setJustFinished(mode);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [state.timer, update, soundOn]);

  useEffect(() => {
    const onVis = () => {
      const t = timerRef.current;
      if (document.visibilityState === 'hidden' && t && t.mode === 'focus' && !t.pausedAt) {
        update((s) => (s.timer ? { ...s, timer: { ...s.timer, leftAppCount: s.timer.leftAppCount + 1 } } : s));
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [update]);

  return { justFinished, clearFinished: () => setJustFinished(null) };
}
