import type { AppState, ScheduleBlock } from '../types';
import { addDays, dateKey, toMin, weekDays } from './dates';

export interface DayStat {
  key: string;
  date: Date;
  focusMin: number;
  sessions: number;
  screenMin: number;
  withinLimit: boolean | null; // null = chưa ghi
  offBeforeBed: boolean | null;
  sleptOnTime: boolean | null;
}

export function dayStat(state: AppState, d: Date): DayStat {
  const key = dateKey(d);
  const ss = state.sessions.filter((s) => s.date === key);
  const log = state.screenLogs[key];
  const limit = state.profile?.dailyLimitMin ?? 90;
  return {
    key,
    date: d,
    focusMin: ss.reduce((a, s) => a + s.actualMin, 0),
    sessions: ss.filter((s) => s.completed).length,
    screenMin: log?.entertainmentMin ?? 0,
    withinLimit: log ? log.entertainmentMin <= limit : null,
    offBeforeBed: log?.offBeforeBed ?? null,
    sleptOnTime: log?.sleptOnTime ?? null,
  };
}

export function weekStats(state: AppState, ref: Date = new Date()) {
  const days = weekDays(ref).map((d) => dayStat(state, d));
  const todayKey = dateKey();
  const elapsed = days.filter((d) => d.key <= todayKey);
  const logged = elapsed.filter((d) => d.withinLimit !== null);
  return {
    days,
    focusMin: days.reduce((a, d) => a + d.focusMin, 0),
    sessions: days.reduce((a, d) => a + d.sessions, 0),
    screenMin: days.reduce((a, d) => a + d.screenMin, 0),
    avgScreen: logged.length ? Math.round(logged.reduce((a, d) => a + d.screenMin, 0) / logged.length) : 0,
    daysWithinLimit: logged.filter((d) => d.withinLimit).length,
    daysLogged: logged.length,
    daysOffBeforeBed: elapsed.filter((d) => d.offBeforeBed).length,
    daysSleptOnTime: elapsed.filter((d) => d.sleptOnTime).length,
    elapsedDays: elapsed.length,
  };
}

/** Một ngày "đạt" khi: có ít nhất 1 phiên tập trung hoàn thành VÀ (chưa ghi màn hình hoặc trong giới hạn). */
export function dayAchieved(s: DayStat): boolean {
  return s.sessions > 0 && s.withinLimit !== false;
}

export function streak(state: AppState): number {
  let n = 0;
  let d = new Date();
  // hôm nay chưa đạt thì bắt đầu đếm từ hôm qua (không làm mất chuỗi giữa ngày)
  if (!dayAchieved(dayStat(state, d))) d = addDays(d, -1);
  for (let i = 0; i < 365; i++) {
    if (!dayAchieved(dayStat(state, d))) break;
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

export interface Badge {
  id: string;
  title: string;
  desc: string;
  earned: boolean;
  emoji: string;
}

export function badges(state: AppState): Badge[] {
  const totalSessions = state.sessions.filter((s) => s.completed).length;
  const noLeave = state.sessions.filter((s) => s.completed && s.leftAppCount === 0).length;
  const logs = Object.values(state.screenLogs);
  const st = streak(state);
  const w = weekStats(state);
  return [
    { id: 'first', title: 'Khởi động', desc: 'Hoàn thành phiên tập trung đầu tiên', earned: totalSessions >= 1, emoji: '🌱' },
    { id: 'ten', title: 'Chăm chỉ', desc: 'Hoàn thành 10 phiên tập trung', earned: totalSessions >= 10, emoji: '📚' },
    { id: 'steady', title: 'Không rời máy', desc: '5 phiên tập trung không thoát ra ngoài', earned: noLeave >= 5, emoji: '🎯' },
    { id: 'streak3', title: 'Chuỗi 3 ngày', desc: '3 ngày liên tiếp đạt mục tiêu', earned: st >= 3, emoji: '🔥' },
    { id: 'streak7', title: 'Cả tuần vững vàng', desc: '7 ngày liên tiếp đạt mục tiêu', earned: st >= 7, emoji: '🏆' },
    { id: 'limit', title: 'Làm chủ màn hình', desc: '5 ngày trong tuần không vượt giới hạn', earned: w.daysWithinLimit >= 5, emoji: '🛡️' },
    { id: 'sleep', title: 'Ngủ ngon', desc: '5 lần cất máy trước giờ ngủ', earned: logs.filter((l) => l.offBeforeBed).length >= 5, emoji: '🌙' },
  ];
}

/** Khối thời gian biểu đang diễn ra / sắp tới trong hôm nay. */
export function todayBlocks(schedule: ScheduleBlock[], d: Date = new Date()) {
  const day = d.getDay();
  return schedule
    .filter((b) => b.day === day)
    .sort((a, b) => toMin(a.start) - toMin(b.start));
}

export function blockMinutes(b: ScheduleBlock): number {
  const s = toMin(b.start);
  let e = toMin(b.end);
  if (e <= s) e += 1440;
  return e - s;
}
