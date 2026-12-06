import type { AppState } from '../types';
import { BLOCK_META } from './levels';
import { dateKey, nowMin, toMin } from './dates';
import { todayBlocks } from './stats';

export interface Reminder {
  key: string;
  title: string;
  body: string;
}

/** Các nhắc nhở đến hạn ngay lúc này (cửa sổ 2 phút), chưa từng bắn trong ngày. */
export function dueReminders(state: AppState, now: Date = new Date()): Reminder[] {
  const p = state.profile;
  if (!p || !p.remindersOn) return [];
  const today = dateKey(now);
  const m = nowMin(now);
  const within = (target: number) => {
    const diff = (m - target + 1440) % 1440;
    return diff >= 0 && diff < 2;
  };
  const out: Reminder[] = [];
  const push = (id: string, title: string, body: string) => {
    const key = `${today}|${id}`;
    if (!state.firedReminders[key]) out.push({ key, title, body });
  };

  for (const b of todayBlocks(state.schedule, now)) {
    if (b.type === 'sleep') continue;
    if (within(toMin(b.start))) {
      const meta = BLOCK_META[b.type];
      push(`blk-${b.id}`, `${meta.emoji} Đến giờ: ${b.title}`, `${b.start}–${b.end} · ${meta.label}`);
    }
    if (b.type === 'screen' && within(toMin(b.end))) {
      push(`blkend-${b.id}`, '⏰ Hết giờ giải trí', 'Cất máy và chuyển sang việc tiếp theo nhé.');
    }
  }
  const bed = toMin(p.bedtime);
  if (within(bed - p.screenOffBeforeBedMin)) {
    push('screenoff', '📵 Đến giờ cất máy', `Còn ${p.screenOffBeforeBedMin} phút nữa là đi ngủ. Đặt thiết bị ra ngoài phòng ngủ nhé.`);
  }
  if (within(bed)) push('bed', '🌙 Đi ngủ thôi', 'Ngủ đủ giấc giúp mai học tốt hơn. Chúc ngủ ngon!');
  return out;
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function showSystemNotification(r: Reminder): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(r.title, { body: r.body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: r.key });
      return true;
    }
    new Notification(r.title, { body: r.body, icon: '/icons/icon-192.png' });
    return true;
  } catch {
    return false;
  }
}
