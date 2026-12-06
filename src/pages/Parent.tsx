import { useRef, useState } from 'react';
import { Download, KeyRound, Lock, LogOut, Upload } from 'lucide-react';
import type { AppState, Level } from '../types';
import { hashPin, useStore } from '../lib/store';
import { LEVELS, levelOfGrade } from '../lib/levels';
import { dateKey, fmtDuration } from '../lib/dates';
import { streak, weekStats } from '../lib/stats';
import { downloadText } from '../lib/ics';
import { Modal, PageTitle } from '../components/ui';

export function Parent() {
  const { state, update, reset, replace } = useStore();
  const p = state.profile!;
  const hasPin = !!state.parent.pinHash;
  const [unlocked, setUnlocked] = useState(!hasPin);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [newPin, setNewPin] = useState('');
  const [msg, setMsg] = useState(state.parent.message);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const w = weekStats(state);

  if (!unlocked) {
    return (
      <div className="max-w-sm mx-auto">
        <PageTitle title="Góc phụ huynh" subtitle="Nhập mã PIN của bố mẹ để xem và chỉnh cài đặt." />
        <form className="card p-5 space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          if ((await hashPin(pin)) === state.parent.pinHash) { setUnlocked(true); setPinError(null); }
          else setPinError('Mã PIN chưa đúng.');
          setPin('');
        }}>
          <label className="label" htmlFor="pin">Mã PIN (4–6 số)</label>
          <input id="pin" className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric" type="password" maxLength={6} value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} autoComplete="off" />
          {pinError && <p className="text-sm text-warn">{pinError}</p>}
          <button type="submit" className="btn btn-primary w-full"><Lock className="w-4 h-4" /> Mở khoá</button>
          <p className="text-xs text-muted">Quên mã PIN? Bố mẹ có thể xoá dữ liệu ứng dụng trong cài đặt trình duyệt để đặt lại từ đầu.</p>
        </form>
      </div>
    );
  }

  const setProfile = (patch: Partial<typeof p>) => update((s) => ({ ...s, profile: { ...s.profile!, ...patch } }));
  const num = (v: string, min: number, max: number, fallback: number) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };

  return (
    <div>
      <PageTitle title="Góc phụ huynh" subtitle={`Đồng hành cùng ${p.name} – lớp ${p.grade}`}
        action={hasPin ? <button type="button" className="btn btn-ghost shrink-0 text-sm" onClick={() => setUnlocked(false)}><LogOut className="w-4 h-4" /> Khoá</button> : undefined} />

      <section className="card p-5">
        <h2 className="text-xl font-extrabold">Tóm tắt tuần này</h2>
        <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[15px]">
          <li>Học tập trung: <b>{fmtDuration(w.focusMin)}</b> ({w.sessions} phiên)</li>
          <li>Chuỗi ngày đạt mục tiêu: <b>{streak(state)} ngày</b></li>
          <li>Giải trí thiết bị TB: <b>{w.avgScreen} phút/ngày</b> (giới hạn {p.dailyLimitMin})</li>
          <li>Ngày trong giới hạn: <b>{w.daysWithinLimit}/{w.daysLogged}</b> ngày có ghi</li>
          <li>Cất máy trước giờ ngủ: <b>{w.daysOffBeforeBed}</b> lần</li>
          <li>Ngủ đúng giờ: <b>{w.daysSleptOnTime}</b> lần</li>
        </ul>
        <p className="text-xs text-muted mt-3">Số liệu thiết bị do con tự ghi. Hãy cùng con xem mục "Thời gian sử dụng" trên máy để đối chiếu, khen ngợi khi con giữ đúng hẹn.</p>
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold">Lời nhắn cho con</h2>
        <textarea className="input mt-3 min-h-[90px]" maxLength={200} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ví dụ: Mẹ tự hào vì con giữ đúng giờ cất máy tuần này!" />
        <button type="button" className="btn btn-soft mt-2" onClick={() => update((s) => ({ ...s, parent: { ...s.parent, message: msg.trim() } }))}>Lưu lời nhắn</button>
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold">Giới hạn và thói quen</h2>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="label" htmlFor="pf-name">Tên của con</label>
            <input id="pf-name" className="input" maxLength={30} defaultValue={p.name} onBlur={(e) => setProfile({ name: e.target.value.trim() || p.name })} />
          </div>
          <div>
            <label className="label" htmlFor="pf-grade">Lớp</label>
            <select id="pf-grade" className="input" value={p.grade} onChange={(e) => {
              const g = Number(e.target.value);
              const lv: Level = levelOfGrade(g);
              setProfile({ grade: g, level: lv });
            }}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => <option key={g} value={g}>Lớp {g}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="pf-limit">Giải trí thiết bị tối đa (phút/ngày)</label>
            <input id="pf-limit" className="input" inputMode="numeric" defaultValue={p.dailyLimitMin} key={`l${p.dailyLimitMin}`}
              onBlur={(e) => setProfile({ dailyLimitMin: num(e.target.value, 0, 600, p.dailyLimitMin) })} />
          </div>
          <div>
            <label className="label" htmlFor="pf-off">Cất máy trước giờ ngủ (phút)</label>
            <input id="pf-off" className="input" inputMode="numeric" defaultValue={p.screenOffBeforeBedMin} key={`o${p.screenOffBeforeBedMin}`}
              onBlur={(e) => setProfile({ screenOffBeforeBedMin: num(e.target.value, 0, 180, p.screenOffBeforeBedMin) })} />
          </div>
          <div>
            <label className="label" htmlFor="pf-bed">Giờ đi ngủ</label>
            <input id="pf-bed" type="time" className="input" value={p.bedtime} onChange={(e) => e.target.value && setProfile({ bedtime: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="pf-wake">Giờ thức dậy</label>
            <input id="pf-wake" type="time" className="input" value={p.wakeTime} onChange={(e) => e.target.value && setProfile({ wakeTime: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="pf-focus">Một phiên tập trung (phút)</label>
            <input id="pf-focus" className="input" inputMode="numeric" defaultValue={p.focusMin} key={`f${p.focusMin}`}
              onBlur={(e) => setProfile({ focusMin: num(e.target.value, 5, 90, p.focusMin) })} />
          </div>
          <div>
            <label className="label" htmlFor="pf-break">Nghỉ giữa phiên (phút)</label>
            <input id="pf-break" className="input" inputMode="numeric" defaultValue={p.breakMin} key={`b${p.breakMin}`}
              onBlur={(e) => setProfile({ breakMin: num(e.target.value, 1, 30, p.breakMin) })} />
          </div>
        </div>
        <button type="button" className="btn btn-ghost mt-3 text-sm" onClick={() => {
          const pr = LEVELS[p.level];
          setProfile({ dailyLimitMin: pr.dailyLimitMin, bedtime: pr.bedtime, wakeTime: pr.wakeTime, screenOffBeforeBedMin: pr.screenOffBeforeBedMin, focusMin: pr.focusMin, breakMin: pr.breakMin });
        }}>Dùng mức gợi ý cho {LEVELS[p.level].label}</button>
        <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="w-5 h-5 accent-[#0F8B86]" checked={p.soundOn} onChange={(e) => setProfile({ soundOn: e.target.checked })} /> Chuông khi hết giờ
        </label>
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold flex items-center gap-2"><KeyRound className="w-5 h-5 text-brand" /> Mã PIN phụ huynh</h2>
        <p className="text-sm text-muted mt-1">{hasPin ? 'Đã đặt mã PIN. Có thể đổi mã mới.' : 'Đặt mã PIN để chỉ bố mẹ mở được Góc phụ huynh và đổi giới hạn.'}</p>
        <div className="flex gap-2 mt-3">
          <input className="input" inputMode="numeric" type="password" maxLength={6} placeholder="4–6 số" value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} aria-label="Mã PIN mới" autoComplete="new-password" />
          <button type="button" className="btn btn-primary shrink-0" disabled={newPin.length < 4}
            onClick={async () => { const h = await hashPin(newPin); update((s) => ({ ...s, parent: { ...s.parent, pinHash: h, lockLimits: true } })); setNewPin(''); }}>
            {hasPin ? 'Đổi PIN' : 'Đặt PIN'}
          </button>
        </div>
        {hasPin && (
          <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="w-5 h-5 accent-[#0F8B86]" checked={state.parent.lockLimits}
              onChange={(e) => update((s) => ({ ...s, parent: { ...s.parent, lockLimits: e.target.checked } }))} />
            Khoá giới hạn – chỉ đổi được trong Góc phụ huynh
          </label>
        )}
      </section>

      <section className="card p-5 mt-5">
        <h2 className="text-xl font-extrabold">Dữ liệu</h2>
        <p className="text-sm text-muted mt-1">Mọi dữ liệu chỉ lưu trên thiết bị này. Sao lưu để chuyển sang máy khác.</p>
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" className="btn btn-soft" onClick={() => downloadText(`FocusKid-sao-luu-${dateKey()}.json`, JSON.stringify(state, null, 2), 'application/json')}>
            <Download className="w-4 h-4" /> Sao lưu
          </button>
          <button type="button" className="btn btn-soft" onClick={() => fileRef.current?.click()}><Upload className="w-4 h-4" /> Khôi phục</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const data = JSON.parse(await f.text()) as AppState;
              if (data.version !== 1 || !data.profile) throw new Error('bad');
              replace(data);
              setImportError(null);
            } catch {
              setImportError('Tệp sao lưu không hợp lệ.');
            }
          }} />
          <button type="button" className="btn btn-ghost text-warn" onClick={() => setConfirmReset(true)}>Xoá toàn bộ dữ liệu</button>
        </div>
        {importError && <p className="text-sm text-warn mt-2">{importError}</p>}
      </section>

      <Modal open={confirmReset} title="Xoá toàn bộ dữ liệu?" onClose={() => setConfirmReset(false)}>
        <p className="text-muted">Thời gian biểu, các phiên tập trung, nhật ký thiết bị, mục tiêu và mã PIN sẽ bị xoá khỏi máy này. Không thể hoàn tác.</p>
        <div className="flex gap-2 mt-5">
          <button type="button" className="btn btn-danger flex-1" onClick={() => { reset(); setConfirmReset(false); }}>Xoá hết</button>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>Huỷ</button>
        </div>
      </Modal>
    </div>
  );
}
