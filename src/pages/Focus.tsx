import { useEffect, useRef, useState } from 'react';
import { Coffee, Pause, Play, Square, Sun } from 'lucide-react';
import { useStore } from '../lib/store';
import { SUBJECTS } from '../lib/levels';
import { dateKey, fmtClock, fmtDuration } from '../lib/dates';
import { pauseTimer, remainingSec, resumeTimer, startTimer, stopTimer } from '../lib/timer';
import { unlockAudio } from '../lib/sound';
import { requestNotificationPermission } from '../lib/reminders';
import { PageTitle, Ring } from '../components/ui';

type WakeLockSentinelLike = { release: () => Promise<void> };

export function Focus({ justFinished, clearFinished }: { justFinished: null | 'focus' | 'break'; clearFinished: () => void }) {
  const { state, update } = useStore();
  const p = state.profile!;
  const t = state.timer;
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [minutes, setMinutes] = useState(p.focusMin);
  const [keepAwake, setKeepAwake] = useState(true);
  const lockRef = useRef<WakeLockSentinelLike | null>(null);

  // Giữ màn hình sáng trong khi hẹn giờ (nếu trình duyệt hỗ trợ)
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } };
    const want = Boolean(t && !t.pausedAt && keepAwake);
    if (want && nav.wakeLock && !lockRef.current) {
      nav.wakeLock.request('screen').then((l) => (lockRef.current = l)).catch(() => undefined);
    }
    if (!want && lockRef.current) {
      void lockRef.current.release().catch(() => undefined);
      lockRef.current = null;
    }
  }, [t, keepAwake]);

  useEffect(() => () => void lockRef.current?.release().catch(() => undefined), []);

  const begin = (mode: 'focus' | 'break', subj: string, mins: number) => {
    unlockAudio();
    void requestNotificationPermission();
    clearFinished();
    update((s) => startTimer(s, mode, subj, mins));
  };

  const todayKey = dateKey();
  const todaySessions = state.sessions.filter((s) => s.date === todayKey).slice().reverse();
  const presets = Array.from(new Set([Math.max(10, p.focusMin - 10), p.focusMin, p.focusMin + 10, p.focusMin + 20])).filter((x) => x <= 90);

  if (t) {
    const rem = remainingSec(t);
    const total = t.plannedMin * 60;
    const isFocus = t.mode === 'focus';
    return (
      <div className="max-w-md mx-auto text-center">
        <p className={`text-sm font-bold ${isFocus ? 'text-brand' : 'text-play'}`}>{isFocus ? `ĐANG TẬP TRUNG · ${t.subject.toUpperCase()}` : 'ĐANG NGHỈ'}</p>
        <div className={`mt-4 flex justify-center ${t.pausedAt ? '' : 'timer-running'}`}>
          <Ring value={total - rem} max={total} size={280} stroke={20} color={isFocus ? '#0F8B86' : '#F97316'} track={isFocus ? '#DDF5F1' : '#FFEDD5'}>
            <span className="num font-display text-[72px] font-extrabold leading-none" aria-live="off">{fmtClock(rem)}</span>
            <span className="text-muted mt-2">{t.pausedAt ? 'Đang tạm dừng' : isFocus ? 'Úp máy xuống, tập trung nhé' : 'Đứng dậy, uống nước, nhìn xa'}</span>
          </Ring>
        </div>
        {isFocus && t.leftAppCount > 0 && (
          <p className="mt-4 text-sm rounded-2xl bg-play-soft text-[#9A3412] px-4 py-2 inline-block">
            Bạn đã rời app {t.leftAppCount} lần trong phiên này. Thử để máy xa tầm tay nhé!
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          {t.pausedAt ? (
            <button type="button" className="btn btn-primary !min-h-[56px] !px-6 text-lg" onClick={() => update(resumeTimer)}><Play className="w-5 h-5" /> Tiếp tục</button>
          ) : (
            <button type="button" className="btn btn-soft !min-h-[56px] !px-6 text-lg" onClick={() => update(pauseTimer)}><Pause className="w-5 h-5" /> Tạm dừng</button>
          )}
          <button type="button" className="btn btn-ghost !min-h-[56px] border border-line" onClick={() => update((s) => stopTimer(s, false))}>
            <Square className="w-5 h-5" /> Kết thúc
          </button>
        </div>
        <label className="mt-6 inline-flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={keepAwake} onChange={(e) => setKeepAwake(e.target.checked)} className="w-5 h-5 accent-[#0F8B86]" />
          Giữ màn hình sáng khi hẹn giờ
        </label>
      </div>
    );
  }

  return (
    <div>
      <PageTitle title="Hẹn giờ tập trung" subtitle="Học từng phiên ngắn, nghỉ đúng lúc. Mỗi phiên hoàn thành giúp giữ chuỗi ngày đạt." />

      {justFinished && (
        <section className="card p-5 mb-5 bg-[linear-gradient(135deg,#ECFDF5,#FFFFFF)]">
          {justFinished === 'focus' ? (
            <>
              <h2 className="text-2xl font-extrabold">🎉 Xong một phiên rồi!</h2>
              <p className="text-muted mt-1">Nghỉ {p.breakMin} phút: đứng dậy, uống nước, nhìn ra xa. Không lướt mạng trong giờ nghỉ nhé.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="btn btn-play" onClick={() => begin('break', 'Nghỉ', p.breakMin)}><Coffee className="w-5 h-5" /> Nghỉ {p.breakMin} phút</button>
                <button type="button" className="btn btn-ghost" onClick={clearFinished}>Để sau</button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-extrabold">Hết giờ nghỉ</h2>
              <p className="text-muted mt-1">Sẵn sàng cho phiên tiếp theo chưa?</p>
              <button type="button" className="btn btn-primary mt-4" onClick={() => begin('focus', subject, minutes)}><Play className="w-5 h-5" /> Học tiếp {minutes} phút</button>
            </>
          )}
        </section>
      )}

      <section className="card p-5 sm:p-6">
        <span className="label">Bạn sẽ học gì?</span>
        <div className="flex flex-wrap gap-2">
          {SUBJECTS.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={subject === s} onClick={() => setSubject(s)}>{s}</button>
          ))}
        </div>
        <span className="label mt-5">Thời lượng</span>
        <div className="flex flex-wrap gap-2">
          {presets.map((mn) => (
            <button key={mn} type="button" className="chip" aria-pressed={minutes === mn} onClick={() => setMinutes(mn)}>{mn} phút</button>
          ))}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row items-center gap-5">
          <Ring value={0} max={1} size={150}>
            <span className="num font-display text-[44px] font-extrabold leading-none">{minutes}:00</span>
            <span className="text-xs text-muted mt-1">{subject}</span>
          </Ring>
          <div className="flex-1 w-full space-y-2">
            <button type="button" className="btn btn-primary w-full !min-h-[56px] text-lg" onClick={() => begin('focus', subject, minutes)}>
              <Play className="w-5 h-5" /> Bắt đầu tập trung
            </button>
            <p className="text-sm text-muted flex items-start gap-2">
              <Sun className="w-4 h-4 mt-0.5 shrink-0 text-play" aria-hidden="true" />
              Mẹo: tắt thông báo, để điện thoại xa tầm tay. Nếu bạn chuyển sang app khác, FocusKid sẽ đếm số lần rời app.
            </p>
          </div>
        </div>
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold">Hôm nay</h2>
        {todaySessions.length === 0 ? (
          <p className="text-sm text-muted mt-2">Chưa có phiên nào. Bắt đầu phiên đầu tiên thôi!</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {todaySessions.map((s) => (
              <li key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="font-semibold">{s.subject}</span>
                  <span className="block text-xs text-muted">
                    {new Date(s.startedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    {s.leftAppCount > 0 ? ` · rời app ${s.leftAppCount} lần` : ' · không rời app 🎯'}
                  </span>
                </span>
                <span className={`num text-sm font-bold whitespace-nowrap ${s.completed ? 'text-ok' : 'text-muted'}`}>
                  {fmtDuration(s.actualMin)}{s.completed ? ' ✓' : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
