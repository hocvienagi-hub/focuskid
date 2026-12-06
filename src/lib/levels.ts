import type { BlockType, Level, ScheduleBlock } from '../types';

export interface LevelPreset {
  label: string;
  short: string;
  grades: number[];
  focusMin: number;
  breakMin: number;
  dailyLimitMin: number;
  bedtime: string;
  wakeTime: string;
  screenOffBeforeBedMin: number;
  tone: string;
}

/** Mức gợi ý ban đầu – phụ huynh/học sinh điều chỉnh được trong Góc phụ huynh. */
export const LEVELS: Record<Level, LevelPreset> = {
  cap1: {
    label: 'Tiểu học (lớp 1–5)',
    short: 'Cấp 1',
    grades: [1, 2, 3, 4, 5],
    focusMin: 15,
    breakMin: 5,
    dailyLimitMin: 60,
    bedtime: '21:00',
    wakeTime: '06:30',
    screenOffBeforeBedMin: 60,
    tone: 'Ngắn gọn, vui, có bố mẹ đồng hành',
  },
  cap2: {
    label: 'THCS (lớp 6–9)',
    short: 'Cấp 2',
    grades: [6, 7, 8, 9],
    focusMin: 25,
    breakMin: 5,
    dailyLimitMin: 90,
    bedtime: '22:00',
    wakeTime: '06:15',
    screenOffBeforeBedMin: 60,
    tone: 'Thân thiện, khuyến khích tự lập',
  },
  cap3: {
    label: 'THPT (lớp 10–12)',
    short: 'Cấp 3',
    grades: [10, 11, 12],
    focusMin: 40,
    breakMin: 10,
    dailyLimitMin: 120,
    bedtime: '22:30',
    wakeTime: '06:00',
    screenOffBeforeBedMin: 45,
    tone: 'Như một người anh/chị, tôn trọng tự chủ',
  },
};

export function levelOfGrade(grade: number): Level {
  if (grade <= 5) return 'cap1';
  if (grade <= 9) return 'cap2';
  return 'cap3';
}

export const BLOCK_META: Record<BlockType, { label: string; color: string; soft: string; emoji: string }> = {
  study: { label: 'Học trên lớp', color: '#2563EB', soft: '#DBEAFE', emoji: '🏫' },
  homework: { label: 'Tự học', color: '#0D9488', soft: '#CCFBF1', emoji: '📚' },
  play: { label: 'Vui chơi', color: '#F59E0B', soft: '#FEF3C7', emoji: '🪁' },
  screen: { label: 'Giải trí thiết bị', color: '#E11D48', soft: '#FFE4E6', emoji: '📱' },
  sport: { label: 'Vận động', color: '#16A34A', soft: '#DCFCE7', emoji: '⚽' },
  family: { label: 'Gia đình', color: '#9333EA', soft: '#F3E8FF', emoji: '🏠' },
  sleep: { label: 'Ngủ', color: '#475569', soft: '#E2E8F0', emoji: '🌙' },
};

let seq = 0;
const uid = () => `b-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/** Thời gian biểu mẫu theo cấp học (không cần AI, dùng được khi mất mạng). */
export function templateSchedule(level: Level): ScheduleBlock[] {
  const p = LEVELS[level];
  const blocks: ScheduleBlock[] = [];
  const add = (day: number, start: string, end: string, type: BlockType, title: string) =>
    blocks.push({ id: uid(), day, start, end, type, title });
  for (let day = 1; day <= 5; day++) {
    if (level === 'cap1') {
      add(day, '07:00', '16:30', 'study', 'Học ở trường');
      add(day, '17:00', '17:45', 'sport', 'Chơi ngoài trời / vận động');
      add(day, '19:00', '19:45', 'homework', 'Ôn bài cùng bố mẹ');
      add(day, '19:45', '20:15', 'screen', 'Xem hoạt hình / trò chơi');
      add(day, '20:15', '20:45', 'family', 'Đọc sách, trò chuyện với gia đình');
    } else if (level === 'cap2') {
      add(day, '07:00', '11:30', 'study', 'Học ở trường');
      add(day, '14:00', '17:00', 'study', 'Học buổi chiều');
      add(day, '17:15', '18:00', 'sport', 'Thể thao / đi bộ');
      add(day, '19:30', '21:00', 'homework', 'Tự học (2–3 phiên tập trung)');
      add(day, '21:00', '21:30', 'screen', 'Giải trí thiết bị');
    } else {
      add(day, '07:00', '11:30', 'study', 'Học ở trường');
      add(day, '14:00', '17:00', 'study', 'Học buổi chiều / học thêm');
      add(day, '17:15', '18:00', 'sport', 'Vận động');
      add(day, '19:30', '21:30', 'homework', 'Tự học (3 phiên tập trung)');
      add(day, '21:30', '22:00', 'screen', 'Giải trí thiết bị');
    }
    add(day, p.bedtime, p.wakeTime, 'sleep', 'Ngủ đủ giấc');
  }
  for (const day of [6, 0]) {
    add(day, '08:30', '10:00', 'homework', 'Ôn tập tuần');
    add(day, '10:00', '11:00', 'sport', 'Vận động ngoài trời');
    add(day, '15:00', '16:00', 'screen', 'Giải trí thiết bị');
    add(day, '16:00', '18:00', 'family', 'Hoạt động cùng gia đình');
    add(day, p.bedtime, p.wakeTime, 'sleep', 'Ngủ đủ giấc');
  }
  return blocks;
}

export const SUBJECTS = ['Toán', 'Tiếng Việt / Ngữ văn', 'Tiếng Anh', 'Khoa học', 'Lịch sử – Địa lí', 'Đọc sách', 'Khác'];

/** Mẹo ngắn theo cấp học, xoay vòng theo ngày. */
export const TIPS: Record<Level, string[]> = {
  cap1: [
    'Học xong một bài, đứng dậy vươn vai và uống nước nhé.',
    'Để máy tính bảng ở phòng khách khi đi ngủ.',
    'Hẹn giờ trước khi chơi game, chuông reo là dừng.',
    'Ra ngoài chơi ít nhất 30 phút mỗi ngày.',
    'Kể cho bố mẹ nghe một điều vui ở trường hôm nay.',
  ],
  cap2: [
    'Tắt thông báo mạng xã hội trong giờ tự học.',
    'Làm bài khó nhất vào phiên tập trung đầu tiên.',
    'Úp điện thoại xuống hoặc để sang phòng khác khi học.',
    'Cất máy 1 tiếng trước khi ngủ để ngủ ngon hơn.',
    'Sau 2 phiên tập trung, nghỉ dài 15 phút, không lướt mạng.',
  ],
  cap3: [
    'Lên kế hoạch cho ngày mai trước khi ngủ, chỉ 5 phút.',
    'Chia mục tiêu lớn thành việc nhỏ làm xong trong một phiên.',
    'Tắt tự phát video tiếp theo trên các ứng dụng xem video.',
    'Ngủ đủ giấc giúp nhớ bài tốt hơn thức khuya ôn thêm.',
    'Gom việc trả lời tin nhắn vào giờ nghỉ, không vừa học vừa nhắn.',
  ],
};
