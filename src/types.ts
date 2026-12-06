export type Level = 'cap1' | 'cap2' | 'cap3';
export type Page = 'today' | 'focus' | 'schedule' | 'device' | 'week' | 'coach' | 'parent';
export type BlockType = 'study' | 'homework' | 'play' | 'screen' | 'sport' | 'family' | 'sleep';

export interface Profile {
  name: string;
  level: Level;
  grade: number;
  /** Giới hạn phút giải trí bằng thiết bị mỗi ngày */
  dailyLimitMin: number;
  bedtime: string; // HH:MM
  wakeTime: string; // HH:MM
  /** Cất máy trước giờ ngủ bao nhiêu phút */
  screenOffBeforeBedMin: number;
  focusMin: number;
  breakMin: number;
  remindersOn: boolean;
  soundOn: boolean;
  createdAt: string;
}

export interface ScheduleBlock {
  id: string;
  day: number; // 0 = Chủ nhật ... 6 = Thứ bảy
  start: string; // HH:MM
  end: string; // HH:MM
  type: BlockType;
  title: string;
}

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD (giờ địa phương)
  startedAt: string; // ISO
  plannedMin: number;
  actualMin: number;
  subject: string;
  completed: boolean;
  leftAppCount: number;
}

export interface ScreenLog {
  date: string; // YYYY-MM-DD
  entertainmentMin: number;
  /** Đã cất máy trước giờ ngủ đúng hẹn */
  offBeforeBed: boolean | null;
  /** Ngủ đúng giờ */
  sleptOnTime: boolean | null;
  mood: 1 | 2 | 3 | null; // 1 mệt, 2 bình thường, 3 sảng khoái (sáng hôm sau)
  note: string;
}

export interface WeeklyGoal {
  id: string;
  weekKey: string; // YYYY-MM-DD của thứ Hai
  title: string;
  target: number;
  done: number;
  unit: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestions?: string[];
  createdAt: string;
}

export interface ParentSettings {
  pinHash: string | null;
  message: string; // lời nhắn của bố mẹ hiển thị ở trang Hôm nay
  lockLimits: boolean; // khoá giới hạn & giờ ngủ, chỉ sửa được bằng PIN
}

export interface RunningTimer {
  mode: 'focus' | 'break';
  subject: string;
  plannedMin: number;
  startedAt: number; // epoch ms
  pausedAt: number | null;
  pausedTotalMs: number;
  leftAppCount: number;
}

export interface AppState {
  version: 1;
  profile: Profile | null;
  schedule: ScheduleBlock[];
  sessions: FocusSession[];
  screenLogs: Record<string, ScreenLog>;
  goals: WeeklyGoal[];
  chat: ChatMessage[];
  parent: ParentSettings;
  timer: RunningTimer | null;
  firedReminders: Record<string, true>;
}
