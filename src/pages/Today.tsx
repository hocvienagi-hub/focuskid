import { BedDouble, CheckCircle2, Flame, MessageCircleHeart, Play, Smartphone, Timer } from 'lucide-react';
import type { Page } from '../types';
import { useStore } from '../lib/store';
import { BLOCK_META, LEVELS, TIPS } from '../lib/levels';
import { addDays, dateKey, fmtDuration, fromMin, greeting, nowMin, toMin } from '../lib/dates';
import { dayStat, streak, todayBlocks } from '../lib/stats';
import { addScreenMinutes, patchLog, SESSION_GOAL } from '../lib/actions';
import { Bar, Ring } from '../components/ui';

export function Today({ go }: { go: (p: Page) => void }) {
  const { state, update } = useStore();
  const p = state.profile!;
  const now = new Date();
  const today = dayStat(state, now);
  const goal = SESSION_GOAL[p.level];
  const st = streak(state);
  const blocks = todayBlocks(state.schedule, now);
  const m = nowMin(now);
  const current = blocks.find((b) => {
    const s = toMin(b.start);
    let e = toMin(b.end);
    if (e <= s) e += 1440;
    return m >= s && m < e && b.type !== 'sleep';
  });
  const next = blocks.find((b) => toMin(b.start) > m && b.type !== 'sleep');
  const offAt = toMin(p.bedtime) - p.screenOffBeforeBedMin;
  const isNight = m < toMin(p.wakeTime);
  const minsToOff = isNight ? 0 : offAt - m;
  const tips = TIPS[p.level];
  const tip = tips[now.getDate() % tips.length];
  const yKey = dateKey(addDays(now, -1));
  const yLog = state.screenLogs[yKey];
  const screenLeft = p.dailyLimitMin - today.screenMin;

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden">
        <div className="p-5 sm:p-6 bg-[linear-gradient(135deg,#E6FBF7_0%,#FFFFFF_60%,#FFF4E8_100%)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-brand">{greeting(now)}, {p.name} · Lớp {p.grade}</p>
              <h1 className="text-[30px] sm:text-[38px] font-extrabold mt-1">
                {today.sessions >= goal ? 'Hôm nay bạn làm rất tốt!' : 'Hôm nay mình cùng tập trung nhé'}
              </h1>
            </div>
            <div className="shrink-0 rounded-2xl bg-white border border-line px-3 py-2 text-center" title="Chuỗi ngày đạt mục tiêu">
              <Flame className={`w-6 h-6 mx-auto ${st > 0 ? 'text-play' : 'text-line'}`} aria-hidden="true" />
              <p className="num font-display text-2xl font-extrabold leading-none mt-0.5">{st}</p>
              <p className="text-[11px] text-muted">ngày</p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-5">
            <Ring value={today.sessions} max={goal} size={136}>
              <span className="num font-display text-[34px] font-extrabold leading-none">{today.sessions}<span className="text-muted text-xl">/{goal}</span></span>
              <span className="text-[11px] text-muted mt-1 leading-tight">phiên<br />tập trung</span>
            </Ring>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[15px] text-muted">Đã học tập trung <b className="text-ink">{fmtDuration(today.focusMin)}</b></p>
              <button type="button" className="btn btn-primary w-full !min-h-[52px] text-[17px]" onClick={() => go('focus')}>
                <Play className="w-5 h-5" /> Bắt đầu {p.focusMin} phút
              </button>
            </div>
          </div>
        </div>
      </section>

      {state.parent.message.trim() && (
        <section className="card p-4 flex gap-3 items-start !bg-[#FAF5FF] !border-[#E9D5FF]">
          <MessageCircleHeart className="w-5 h-5 text-[#9333EA] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-[#7E22CE]">Lời nhắn của bố mẹ</p>
            <p className="text-[15px] mt-0.5 whitespace-pre-line">{state.parent.message}</p>
          </div>
        </section>
      )}

      <section className="grid sm:grid-cols-2 gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold flex items-center gap-2"><Smartphone className="w-5 h-5 text-play" /> Giải trí thiết bị</h2>
            <button type="button" className="text-sm font-semibold text-brand" onClick={() => go('device')}>Chi tiết</button>
          </div>
          <p className="mt-3 num">
            <span className="font-display text-3xl font-extrabold">{today.screenMin}</span>
            <span className="text-muted"> / {p.dailyLimitMin} phút</span>
          </p>
          <div className="mt-2"><Bar value={today.screenMin} max={p.dailyLimitMin} color="#F97316" /></div>
          <p className={`text-sm mt-2 ${screenLeft < 0 ? 'text-warn font-semibold' : 'text-muted'}`}>
            {screenLeft >= 0 ? `Còn ${screenLeft} phút cho hôm nay` : `Đã vượt ${-screenLeft} phút. Cất máy và nghỉ mắt nhé.`}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[15, 30].map((d) => (
              <button key={d} type="button" className="btn btn-play !min-h-[40px] !px-3 text-sm" onClick={() => update((s) => addScreenMinutes(s, d))}>
                + {d} phút
              </button>
            ))}
            <button type="button" className="btn btn-ghost !min-h-[40px] !px-3 text-sm" onClick={() => update((s) => addScreenMinutes(s, -15))}>− 15</button>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-xl font-extrabold flex items-center gap-2"><Timer className="w-5 h-5 text-brand" /> Lịch hôm nay</h2>
          {current || next ? (
            <ul className="mt-3 space-y-2.5">
              {current && (
                <li className="rounded-2xl p-3" style={{ background: BLOCK_META[current.type].soft }}>
                  <p className="text-xs font-bold" style={{ color: BLOCK_META[current.type].color }}>ĐANG DIỄN RA · {current.start}–{current.end}</p>
                  <p className="font-semibold mt-0.5">{BLOCK_META[current.type].emoji} {current.title}</p>
                </li>
              )}
              {next && (
                <li className="rounded-2xl p-3 border border-line">
                  <p className="text-xs font-bold text-muted">TIẾP THEO · {next.start}–{next.end}</p>
                  <p className="font-semibold mt-0.5">{BLOCK_META[next.type].emoji} {next.title}</p>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-sm text-muted mt-3">Hôm nay không còn hoạt động nào trong lịch.</p>
          )}
          <p className="mt-3 text-sm flex items-center gap-2 text-night">
            <BedDouble className="w-4 h-4" aria-hidden="true" />
            {minsToOff > 0 ? <>Cất máy lúc <b>{fromMin(offAt)}</b> (còn {fmtDuration(minsToOff)}) · ngủ lúc <b>{p.bedtime}</b></> : <>Đã đến giờ cất máy. Ngủ lúc <b>{p.bedtime}</b> nhé.</>}
          </p>
          <button type="button" className="btn btn-soft w-full mt-3" onClick={() => go('schedule')}>Xem cả tuần</button>
        </div>
      </section>

      {(!yLog || yLog.offBeforeBed === null || yLog.sleptOnTime === null) && (
        <section className="card p-5">
          <h2 className="text-xl font-extrabold">Tối qua thế nào?</h2>
          <p className="text-sm text-muted mt-1">Trả lời thật lòng nhé, chỉ mình bạn và bố mẹ xem.</p>
          <div className="mt-3 grid gap-2">
            {[
              { key: 'offBeforeBed' as const, q: `Đã cất máy trước giờ ngủ ${p.screenOffBeforeBedMin} phút?` },
              { key: 'sleptOnTime' as const, q: `Đã đi ngủ trước ${p.bedtime}?` },
            ].map(({ key, q }) => (
              <div key={key} className="flex items-center justify-between gap-3 rounded-2xl bg-canvas p-3">
                <span className="text-[15px]">{q}</span>
                <span className="flex gap-1.5 shrink-0">
                  {[true, false].map((v) => (
                    <button key={String(v)} type="button" aria-pressed={yLog?.[key] === v} className="chip !min-h-[38px]"
                      onClick={() => update((s) => patchLog(s, yKey, { [key]: v }))}>
                      {v ? 'Có' : 'Chưa'}
                    </button>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card p-5 flex gap-3 items-start bg-[#FFFBEB] !border-[#FDE68A]">
        <span className="text-2xl" aria-hidden="true">🦉</span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#92400E]">Mẹo của Cú Focus · {LEVELS[p.level].short}</p>
          <p className="text-[15px] mt-0.5">{tip}</p>
          <button type="button" className="text-sm font-semibold text-brand mt-2 inline-flex items-center gap-1" onClick={() => go('coach')}>
            <CheckCircle2 className="w-4 h-4" /> Hỏi Cú Focus cách lên kế hoạch
          </button>
        </div>
      </section>
    </div>
  );
}
