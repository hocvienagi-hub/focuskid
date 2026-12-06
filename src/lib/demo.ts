import type { AppState, FocusSession, ScreenLog } from '../types';
import { LEVELS, SUBJECTS, templateSchedule } from './levels';
import { addDays, dateKey, weekKey } from './dates';
import { EMPTY_STATE } from './store';

/** Dữ liệu mẫu để trình diễn (mở bằng ?demo=1). Không dùng cho học sinh thật. */
export function demoState(): AppState {
  const preset = LEVELS.cap2;
  const sessions: FocusSession[] = [];
  const logs: Record<string, ScreenLog> = {};
  const screen = [70, 95, 60, 85, 110, 75, 40];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(new Date(), -i);
    const key = dateKey(d);
    const n = i === 0 ? 1 : 2 + (i % 2);
    for (let k = 0; k < n; k++) {
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 19, 30 + k * 30);
      sessions.push({
        id: `demo-${key}-${k}`, date: key, startedAt: start.toISOString(), plannedMin: 25, actualMin: 25,
        subject: SUBJECTS[(i + k) % 4], completed: true, leftAppCount: (i + k) % 3 === 0 ? 1 : 0,
      });
    }
    logs[key] = {
      date: key, entertainmentMin: i === 0 ? 40 : screen[i], offBeforeBed: i === 0 ? null : i % 3 !== 0,
      sleptOnTime: i === 0 ? null : i !== 2, mood: null, note: '',
    };
  }
  return {
    ...EMPTY_STATE,
    profile: {
      name: 'Minh Anh', level: 'cap2', grade: 7, dailyLimitMin: preset.dailyLimitMin, bedtime: preset.bedtime,
      wakeTime: preset.wakeTime, screenOffBeforeBedMin: preset.screenOffBeforeBedMin, focusMin: preset.focusMin,
      breakMin: preset.breakMin, remindersOn: false, soundOn: true, createdAt: new Date().toISOString(),
    },
    schedule: templateSchedule('cap2'),
    sessions,
    screenLogs: logs,
    goals: [
      { id: 'demo-g1', weekKey: weekKey(), title: 'Đọc sách 20 phút trước khi ngủ', target: 5, done: 3, unit: 'lần' },
      { id: 'demo-g2', weekKey: weekKey(), title: 'Vận động ngoài trời', target: 4, done: 2, unit: 'buổi' },
    ],
    parent: { pinHash: null, message: 'Mẹ tự hào vì con giữ đúng giờ cất máy mấy hôm nay. Cố lên nhé!', lockLimits: false },
  };
}
