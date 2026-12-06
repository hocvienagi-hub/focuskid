import { useState } from 'react';
import { Lock, Minus, Plus, ShieldCheck } from 'lucide-react';
import { useStore } from '../lib/store';
import { addScreenMinutes, patchLog } from '../lib/actions';
import { DAY_SHORT, addDays, dateKey, fmtDuration } from '../lib/dates';
import { dayStat } from '../lib/stats';
import { Bar, PageTitle, Ring } from '../components/ui';

const GUIDES = [
  {
    os: 'Android',
    steps: [
      'Mở Cài đặt → Sức khoẻ kỹ thuật số và quyền kiểm soát của cha mẹ (Digital Wellbeing).',
      'Xem "Thời gian sử dụng" hôm nay. Cộng số phút của các ứng dụng giải trí (video, game, mạng xã hội).',
      'Có thể đặt "Hẹn giờ ứng dụng" để máy tự khoá ứng dụng khi hết giờ.',
      'Bố mẹ có thể dùng Google Family Link để đặt giới hạn cho cả máy.',
    ],
  },
  {
    os: 'iPhone / iPad',
    steps: [
      'Mở Cài đặt → Thời gian sử dụng (Screen Time) → Xem tất cả hoạt động.',
      'Xem mục Giải trí, Mạng xã hội, Trò chơi của hôm nay và cộng số phút.',
      'Dùng "Giới hạn ứng dụng" để máy nhắc khi hết giờ.',
      'Bố mẹ có thể bật Chia sẻ trong gia đình để quản lý giới hạn từ máy của mình.',
    ],
  },
];

export function Device() {
  const { state, update } = useStore();
  const p = state.profile!;
  const key = dateKey();
  const today = dayStat(state, new Date());
  const [manual, setManual] = useState('');
  const left = p.dailyLimitMin - today.screenMin;
  const days = Array.from({ length: 7 }, (_, i) => dayStat(state, addDays(new Date(), i - 6)));
  const maxBar = Math.max(p.dailyLimitMin, ...days.map((d) => d.screenMin), 1);
  const locked = state.parent.lockLimits && !!state.parent.pinHash;

  return (
    <div>
      <PageTitle title="Thiết bị" subtitle="Giữ thời gian giải trí bằng điện thoại, máy tính bảng trong giới hạn mỗi ngày." />

      <section className="card p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
        <Ring value={today.screenMin} max={p.dailyLimitMin} size={180} stroke={18} color={left < 0 ? '#E11D48' : '#F97316'} track="#FFEDD5">
          <span className="num font-display text-[48px] font-extrabold leading-none">{today.screenMin}</span>
          <span className="text-sm text-muted">/ {p.dailyLimitMin} phút</span>
        </Ring>
        <div className="flex-1 w-full">
          <h2 className="text-2xl font-extrabold">{left >= 0 ? `Còn ${fmtDuration(left)}` : `Vượt ${fmtDuration(-left)}`}</h2>
          <p className="text-muted text-[15px] mt-1">
            Ghi lại mỗi lần chơi game, xem video, lướt mạng xã hội. Thời gian học online không tính vào đây.
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[5, 15, 30, 60].map((d) => (
              <button key={d} type="button" className="btn btn-play !px-0" onClick={() => update((s) => addScreenMinutes(s, d))}>
                <Plus className="w-4 h-4" />{d}
              </button>
            ))}
          </div>
          <form className="mt-3 flex gap-2" onSubmit={(e) => {
            e.preventDefault();
            const v = Math.round(Number(manual));
            if (Number.isFinite(v) && v >= 0 && v <= 1440) {
              update((s) => patchLog(s, key, { entertainmentMin: v }));
              setManual('');
            }
          }}>
            <input className="input" inputMode="numeric" pattern="[0-9]*" placeholder="Nhập tổng phút từ máy" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} aria-label="Tổng phút giải trí hôm nay" />
            <button type="submit" className="btn btn-soft shrink-0">Lưu</button>
            <button type="button" className="btn btn-ghost shrink-0 !px-3" aria-label="Bớt 5 phút" onClick={() => update((s) => addScreenMinutes(s, -5))}><Minus className="w-4 h-4" /></button>
          </form>
        </div>
      </section>

      <section className="card p-5 mt-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold">7 ngày qua</h2>
          <span className="text-xs text-muted flex items-center gap-1">{locked && <Lock className="w-3.5 h-3.5" />}Giới hạn {p.dailyLimitMin} phút/ngày</span>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-2 items-end h-40" aria-label="Biểu đồ phút giải trí theo ngày">
          {days.map((d) => {
            const h = Math.round((d.screenMin / maxBar) * 100);
            const over = d.screenMin > p.dailyLimitMin;
            return (
              <div key={d.key} className="flex flex-col items-center justify-end h-full gap-1">
                <span className="num text-[11px] text-muted">{d.screenMin || ''}</span>
                <div className="w-full max-w-[34px] rounded-t-lg rounded-b-sm" style={{ height: `${Math.max(h, d.screenMin ? 4 : 2)}%`, background: d.screenMin ? (over ? '#E11D48' : '#FB923C') : '#EAF6F4' }} />
                <span className={`text-xs font-semibold ${d.key === key ? 'text-brand' : 'text-muted'}`}>{DAY_SHORT[d.date.getDay()]}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-3"><Bar value={days.filter((d) => d.withinLimit).length} max={7} /></div>
        <p className="text-sm text-muted mt-1.5">{days.filter((d) => d.withinLimit).length}/7 ngày trong giới hạn gần nhất</p>
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-brand" /> Xem thời gian thật trên máy</h2>
        <p className="text-sm text-muted mt-1">
          Vì lý do bảo mật, ứng dụng web không đọc được thời gian sử dụng của điện thoại. Mỗi tối bạn mở mục dưới đây trên máy,
          xem số phút giải trí rồi nhập vào ô "Nhập tổng phút từ máy". Kết hợp giới hạn có sẵn của máy sẽ hiệu quả nhất.
        </p>
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          {GUIDES.map((g) => (
            <details key={g.os} className="rounded-2xl bg-canvas p-4" open={false}>
              <summary className="font-bold cursor-pointer select-none min-h-[28px]">{g.os}</summary>
              <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-sm">
                {g.steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
