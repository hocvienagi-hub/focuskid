import { useState } from 'react';
import { Bar as RBar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Check, MessageCircleHeart, Plus, Trash2 } from 'lucide-react';
import type { Page } from '../types';
import { newId, useStore } from '../lib/store';
import { DAY_SHORT, fmtDayMonth, fmtDuration, weekDays, weekKey } from '../lib/dates';
import { badges, streak, weekStats } from '../lib/stats';
import { Bar, Empty, Modal, PageTitle } from '../components/ui';

export function Week({ go, askCoach }: { go: (p: Page) => void; askCoach: (text: string) => void }) {
  const { state, update } = useStore();
  const p = state.profile!;
  const w = weekStats(state);
  const wk = weekKey();
  const goals = state.goals.filter((g) => g.weekKey === wk);
  const days = weekDays();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('5');
  const [unit, setUnit] = useState('lần');
  const bs = badges(state);
  const chart = w.days.map((d) => ({ name: DAY_SHORT[d.date.getDay()], focus: d.focusMin, screen: d.screenMin }));

  return (
    <div>
      <PageTitle title="Tuần này" subtitle={`${fmtDayMonth(days[0])} – ${fmtDayMonth(days[6])} · nhìn lại để tuần sau tốt hơn`} />

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Học tập trung', value: fmtDuration(w.focusMin), sub: `${w.sessions} phiên hoàn thành` },
          { label: 'Chuỗi ngày đạt', value: `${streak(state)} ngày`, sub: 'có phiên tập trung & trong giới hạn' },
          { label: 'Trong giới hạn', value: `${w.daysWithinLimit}/${w.daysLogged || 0}`, sub: `TB ${w.avgScreen} phút giải trí/ngày` },
          { label: 'Ngủ đúng giờ', value: `${w.daysSleptOnTime}/${w.elapsedDays}`, sub: `${w.daysOffBeforeBed} lần cất máy trước giờ ngủ` },
        ].map((x) => (
          <div key={x.label} className="card p-4">
            <p className="text-xs font-semibold text-muted">{x.label}</p>
            <p className="num font-display text-[26px] font-extrabold leading-tight mt-1">{x.value}</p>
            <p className="text-xs text-muted mt-0.5">{x.sub}</p>
          </div>
        ))}
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold">Học tập trung và giải trí mỗi ngày (phút)</h2>
        <div className="flex gap-4 text-xs mt-2 text-muted">
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-sm bg-brand inline-block" /> Học tập trung</span>
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-sm bg-[#FB923C] inline-block" /> Giải trí thiết bị</span>
          <span className="flex items-center gap-1.5"><i className="w-4 border-t-2 border-dashed border-warn inline-block" /> Giới hạn</span>
        </div>
        <div className="h-60 mt-3 -ml-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} barGap={3}>
              <CartesianGrid vertical={false} stroke="#E4F1EF" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis tickLine={false} axisLine={false} fontSize={11} width={36} />
              <Tooltip cursor={{ fill: '#F3FAF8' }} formatter={(v, n) => [`${v ?? 0} phút`, n === 'focus' ? 'Học tập trung' : 'Giải trí']} />
              <ReferenceLine y={p.dailyLimitMin} stroke="#E11D48" strokeDasharray="5 4" />
              <RBar dataKey="focus" fill="#0F8B86" radius={[6, 6, 0, 0]} maxBarSize={22} />
              <RBar dataKey="screen" fill="#FB923C" radius={[6, 6, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card p-5 mt-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold">Mục tiêu tuần</h2>
          <button type="button" className="btn btn-soft !min-h-[40px] text-sm" onClick={() => setAdding(true)}><Plus className="w-4 h-4" /> Thêm</button>
        </div>
        {goals.length === 0 ? (
          <div className="mt-3">
            <Empty title="Chưa có mục tiêu tuần này">Ví dụ: "Đọc sách 5 lần", "Chạy bộ 3 buổi", "Không chơi game ngày thường 4 ngày".</Empty>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {goals.map((g) => (
              <li key={g.id} className="rounded-2xl bg-canvas p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold min-w-0">{g.title}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    <span className="num text-sm font-bold">{g.done}/{g.target} {g.unit}</span>
                    <button type="button" aria-label={`Ghi thêm cho ${g.title}`} className="btn btn-primary !min-h-[38px] !px-3"
                      onClick={() => update((s) => ({ ...s, goals: s.goals.map((x) => (x.id === g.id ? { ...x, done: Math.min(x.target * 2, x.done + 1) } : x)) }))}>
                      <Check className="w-4 h-4" />
                    </button>
                    <button type="button" aria-label={`Xoá ${g.title}`} className="btn btn-ghost !min-h-[38px] !px-2"
                      onClick={() => update((s) => ({ ...s, goals: s.goals.filter((x) => x.id !== g.id) }))}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </span>
                </div>
                <div className="mt-2"><Bar value={Math.min(g.done, g.target)} max={g.target} color={g.done >= g.target ? '#16A34A' : '#0F8B86'} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold">Huy hiệu</h2>
        <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {bs.map((b) => (
            <li key={b.id} className={`rounded-2xl p-3 border ${b.earned ? 'bg-[#FFFBEB] border-[#FDE68A]' : 'bg-canvas border-line opacity-60'}`}>
              <span className={`text-3xl ${b.earned ? '' : 'grayscale'}`} aria-hidden="true">{b.emoji}</span>
              <p className="font-bold mt-1 text-[15px]">{b.title}</p>
              <p className="text-xs text-muted">{b.desc}</p>
              <p className={`text-[11px] font-bold mt-1 ${b.earned ? 'text-ok' : 'text-muted'}`}>{b.earned ? 'Đã đạt' : 'Chưa đạt'}</p>
            </li>
          ))}
        </ul>
      </section>

      <button type="button" className="btn btn-primary w-full mt-5 !min-h-[54px]"
        onClick={() => { askCoach('Hãy nhận xét tuần này của mình và gợi ý 3 việc cụ thể để tuần sau tốt hơn.'); go('coach'); }}>
        <MessageCircleHeart className="w-5 h-5" /> Nhờ Cú Focus nhận xét tuần này
      </button>

      <Modal open={adding} title="Mục tiêu tuần mới" onClose={() => setAdding(false)}>
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          const t = Math.max(1, Math.min(50, Number(target) || 1));
          if (!title.trim()) return;
          update((s) => ({ ...s, goals: [...s.goals, { id: newId('g'), weekKey: wk, title: title.trim().slice(0, 60), target: t, done: 0, unit: unit.trim().slice(0, 12) || 'lần' }] }));
          setTitle(''); setTarget('5'); setAdding(false);
        }}>
          <div>
            <label className="label" htmlFor="g-title">Mục tiêu</label>
            <input id="g-title" className="input" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Đọc sách trước khi ngủ" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="g-target">Số lần</label>
              <input id="g-target" className="input" inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value.replace(/\D/g, ''))} />
            </div>
            <div>
              <label className="label" htmlFor="g-unit">Đơn vị</label>
              <input id="g-unit" className="input" maxLength={12} value={unit} onChange={(e) => setUnit(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {['Đọc sách 20 phút', 'Vận động ngoài trời', 'Cất máy trước 21:00', 'Không chơi game ngày thường'].map((s) => (
              <button key={s} type="button" className="chip" onClick={() => setTitle(s)}>{s}</button>
            ))}
          </div>
          <button type="submit" className="btn btn-primary w-full">Thêm mục tiêu</button>
        </form>
      </Modal>
    </div>
  );
}
