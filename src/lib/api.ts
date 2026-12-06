import type { AppState } from '../types';
import { weekStats } from './stats';
import { fmtDuration } from './dates';

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';
export const API_BASE = RAW_BASE.replace(/\/+$/, '');
export const apiUrl = (path: string) => `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;

export class ApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export async function postCoach<T>(body: Record<string, unknown>): Promise<T> {
  if (!navigator.onLine) throw new ApiError('Bạn đang ngoại tuyến. Cú Focus cần có mạng để trả lời.', 'OFFLINE');
  let res: Response;
  try {
    res = await fetch(apiUrl('/api/coach'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Bạn thử lại sau nhé.', 'NETWORK');
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!res.ok) throw new ApiError(data.error || 'Có lỗi xảy ra, bạn thử lại nhé.', data.code);
  return data;
}

/** Tóm tắt số liệu tuần gửi kèm cho AI (không có thông tin định danh). */
export function coachContext(state: AppState): string {
  const p = state.profile;
  if (!p) return '';
  const w = weekStats(state);
  return [
    `Mục tiêu: tập trung ${p.focusMin} phút/phiên, giải trí thiết bị tối đa ${p.dailyLimitMin} phút/ngày, ngủ lúc ${p.bedtime}.`,
    `Tuần này: ${w.sessions} phiên tập trung (${fmtDuration(w.focusMin)}), giải trí TB ${w.avgScreen} phút/ngày,`,
    `${w.daysWithinLimit}/${w.daysLogged} ngày trong giới hạn, ${w.daysOffBeforeBed} lần cất máy trước giờ ngủ, ${w.daysSleptOnTime} lần ngủ đúng giờ.`,
  ].join(' ');
}
