import type { Profile, ScheduleBlock } from '../types';
import { BLOCK_META } from './levels';
import { addDays, toMin, weekStart } from './dates';

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
}

function esc(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Xuất thời gian biểu thành tệp lịch (.ics) lặp hằng tuần, có báo thức.
 * Nhập vào Lịch Google / Lịch iPhone để điện thoại nhắc đúng giờ kể cả khi không mở FocusKid.
 */
export function buildIcs(blocks: ScheduleBlock[], profile: Profile): string {
  const monday = weekStart(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FocusKid//Thoi gian bieu//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:FocusKid – ${esc(profile.name)}`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];
  const now = stamp(new Date());
  for (const b of blocks) {
    const offset = (b.day + 6) % 7; // thứ Hai = 0
    const day = addDays(monday, offset);
    const s = toMin(b.start);
    let e = toMin(b.end);
    if (e <= s) e += 1440;
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, s);
    const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, e);
    const meta = BLOCK_META[b.type];
    lines.push(
      'BEGIN:VEVENT',
      `UID:${b.id}@focuskid`,
      `DTSTAMP:${now}`,
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${stamp(start)}`,
      `DTEND;TZID=Asia/Ho_Chi_Minh:${stamp(end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[b.day]}`,
      `SUMMARY:${esc(`${meta.emoji} ${b.title}`)}`,
      `DESCRIPTION:${esc(`${meta.label} · FocusKid`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(b.title)}`,
      `TRIGGER:-PT${b.type === 'sleep' ? profile.screenOffBeforeBedMin : 5}M`,
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
