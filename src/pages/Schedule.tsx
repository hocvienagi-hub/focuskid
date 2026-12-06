import { useMemo, useState } from 'react';
import { Bell, CalendarPlus, Copy, Pencil, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import type { BlockType, ScheduleBlock } from '../types';
import { newId, useStore } from '../lib/store';
import { BLOCK_META, LEVELS, templateSchedule } from '../lib/levels';
import { DAY_LONG, DAY_SHORT, toMin } from '../lib/dates';
import { blockMinutes } from '../lib/stats';
import { buildIcs, downloadText } from '../lib/ics';
import { notificationsSupported, requestNotificationPermission } from '../lib/reminders';
import { coachContext, postCoach } from '../lib/api';
import { Empty, Modal, PageTitle } from '../components/ui';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const TYPES = Object.keys(BLOCK_META) as BlockType[];

export function Schedule() {
  const { state, update } = useStore();
  const p = state.profile!;
  const [day, setDay] = useState<number>(new Date().getDay());
  const [editing, setEditing] = useState<ScheduleBlock | null>(null);
  const [confirmTemplate, setConfirmTemplate] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [perm, setPerm] = useState<string>(notificationsSupported() ? Notification.permission : 'unsupported');

  const blocks = useMemo(
    () => state.schedule.filter((b) => b.day === day).sort((a, b) => toMin(a.start) - toMin(b.start)),
    [state.schedule, day]
  );
  const screenMin = blocks.filter((b) => b.type === 'screen').reduce((a, b) => a + blockMinutes(b), 0);

  const saveBlock = (b: ScheduleBlock) => {
    update((s) => {
      const exists = s.schedule.some((x) => x.id === b.id);
      return { ...s, schedule: exists ? s.schedule.map((x) => (x.id === b.id ? b : x)) : [...s.schedule, b] };
    });
    setEditing(null);
  };

  const copyToWeekdays = () => {
    update((s) => {
      const source = s.schedule.filter((b) => b.day === day);
      const others = s.schedule.filter((b) => !(b.day >= 1 && b.day <= 5) || b.day === day);
      const copies = [1, 2, 3, 4, 5].filter((d) => d !== day).flatMap((d) => source.map((b) => ({ ...b, id: newId('b'), day: d })));
      return { ...s, schedule: [...others, ...copies] };
    });
  };

  return (
    <div>
      <PageTitle
        title="Thời gian biểu"
        subtitle="Chia rõ giờ học, giờ chơi, giờ ngủ. FocusKid sẽ nhắc khi đến giờ."
        action={
          <button type="button" className="btn btn-primary shrink-0" onClick={() => setEditing({ id: newId('b'), day, start: '19:30', end: '20:00', type: 'homework', title: '' })}>
            <Plus className="w-5 h-5" /> <span className="hidden sm:inline">Thêm</span>
          </button>
        }
      />

      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="tablist" aria-label="Ngày trong tuần">
        {ORDER.map((d) => (
          <button key={d} type="button" role="tab" aria-selected={day === d} onClick={() => setDay(d)}
            className={`min-w-[52px] min-h-[52px] rounded-2xl font-bold flex flex-col items-center justify-center border-2 transition ${day === d ? 'bg-brand text-white border-brand' : 'bg-white border-line'}`}>
            <span className="text-[15px]">{DAY_SHORT[d]}</span>
            {d === new Date().getDay() && <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${day === d ? 'bg-white' : 'bg-brand'}`} />}
          </button>
        ))}
      </div>

      <section className="card p-4 sm:p-5 mt-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-xl font-extrabold">{DAY_LONG[day]}</h2>
          {screenMin > 0 && (
            <span className={`text-xs font-bold rounded-full px-2.5 py-1 ${screenMin > p.dailyLimitMin ? 'bg-[#FFE4E6] text-warn' : 'bg-play-soft text-[#9A3412]'}`}>
              📱 {screenMin}/{p.dailyLimitMin} phút
            </span>
          )}
        </div>
        {blocks.length === 0 ? (
          <Empty title="Chưa có hoạt động nào">Bấm "Thêm" hoặc dùng thời gian biểu mẫu bên dưới.</Empty>
        ) : (
          <ol className="space-y-2">
            {blocks.map((b) => {
              const meta = BLOCK_META[b.type];
              return (
                <li key={b.id} className="flex items-stretch gap-3">
                  <div className="w-[54px] shrink-0 text-right pt-2.5">
                    <p className="num font-bold text-[15px] leading-none">{b.start}</p>
                    <p className="num text-xs text-muted mt-1">{b.end}</p>
                  </div>
                  <div className="flex-1 min-w-0 rounded-2xl p-3 flex items-center gap-3" style={{ background: meta.soft, borderLeft: `5px solid ${meta.color}` }}>
                    <span className="text-xl" aria-hidden="true">{meta.emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{b.title}</span>
                      <span className="block text-xs" style={{ color: meta.color }}>{meta.label} · {blockMinutes(b)} phút</span>
                    </span>
                    <button type="button" aria-label={`Sửa ${b.title}`} className="btn btn-ghost !min-h-[40px] !px-2" onClick={() => setEditing(b)}>
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {blocks.length > 0 && day >= 1 && day <= 5 && (
          <button type="button" className="btn btn-ghost mt-3 text-sm" onClick={copyToWeekdays}>
            <Copy className="w-4 h-4" /> Áp dụng lịch {DAY_LONG[day]} cho cả T2–T6
          </button>
        )}
      </section>

      <section className="grid sm:grid-cols-3 gap-3 mt-4">
        <button type="button" className="card p-4 text-left hover:border-brand" onClick={() => setAiOpen(true)}>
          <Wand2 className="w-6 h-6 text-brand" />
          <p className="font-bold mt-2">Nhờ Cú Focus lập lịch</p>
          <p className="text-sm text-muted">AI gợi ý thời gian biểu theo lịch học của bạn</p>
        </button>
        <button type="button" className="card p-4 text-left hover:border-brand" onClick={() => setConfirmTemplate(true)}>
          <Sparkles className="w-6 h-6 text-play" />
          <p className="font-bold mt-2">Dùng lịch mẫu {LEVELS[p.level].short}</p>
          <p className="text-sm text-muted">Thay toàn bộ bằng thời gian biểu mẫu</p>
        </button>
        <button type="button" className="card p-4 text-left hover:border-brand" disabled={state.schedule.length === 0}
          onClick={() => downloadText(`FocusKid-thoi-gian-bieu.ics`, buildIcs(state.schedule, p), 'text/calendar')}>
          <CalendarPlus className="w-6 h-6 text-night" />
          <p className="font-bold mt-2">Thêm vào Lịch điện thoại</p>
          <p className="text-sm text-muted">Tải tệp lịch (.ics) có báo thức, mở bằng Lịch Google / Lịch iPhone</p>
        </button>
      </section>

      <section className="card p-4 mt-4 flex items-start gap-3">
        <Bell className="w-5 h-5 text-brand mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-bold">Nhắc nhở</p>
          <p className="text-sm text-muted">
            FocusKid nhắc khi đến giờ hoạt động, giờ cất máy và giờ ngủ trong lúc app đang mở hoặc chạy nền.
            Để luôn được nhắc kể cả khi đóng app, hãy dùng "Thêm vào Lịch điện thoại".
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <label className="inline-flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="w-5 h-5 accent-[#0F8B86]" checked={p.remindersOn}
                onChange={(e) => update((s) => ({ ...s, profile: { ...s.profile!, remindersOn: e.target.checked } }))} />
              Bật nhắc nhở
            </label>
            {perm !== 'granted' && perm !== 'unsupported' && (
              <button type="button" className="btn btn-soft !min-h-[38px] text-sm" onClick={async () => setPerm(await requestNotificationPermission())}>
                Cho phép thông báo
              </button>
            )}
            {perm === 'granted' && <span className="text-xs text-ok font-semibold">✓ Đã cho phép thông báo</span>}
            {perm === 'denied' && <span className="text-xs text-muted">Thông báo đang bị chặn trong cài đặt trình duyệt.</span>}
          </div>
        </div>
      </section>

      <BlockEditor block={editing} onClose={() => setEditing(null)} onSave={saveBlock}
        onDelete={(id) => { update((s) => ({ ...s, schedule: s.schedule.filter((b) => b.id !== id) })); setEditing(null); }}
        exists={editing ? state.schedule.some((b) => b.id === editing.id) : false} />

      <Modal open={confirmTemplate} title="Dùng lịch mẫu?" onClose={() => setConfirmTemplate(false)}>
        <p className="text-muted">Toàn bộ thời gian biểu hiện tại sẽ được thay bằng lịch mẫu cho {LEVELS[p.level].label}.</p>
        <div className="flex gap-2 mt-5">
          <button type="button" className="btn btn-primary flex-1" onClick={() => { update((s) => ({ ...s, schedule: templateSchedule(p.level) })); setConfirmTemplate(false); }}>Thay bằng lịch mẫu</button>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmTemplate(false)}>Huỷ</button>
        </div>
      </Modal>

      <AiPlanner open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

function BlockEditor({ block, exists, onClose, onSave, onDelete }: {
  block: ScheduleBlock | null; exists: boolean; onClose: () => void; onSave: (b: ScheduleBlock) => void; onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState<ScheduleBlock | null>(block);
  const [lastId, setLastId] = useState<string | null>(null);
  if (block && block.id !== lastId) {
    setLastId(block.id);
    setDraft(block);
  }
  if (!block || !draft) return null;
  const valid = draft.start !== draft.end;
  return (
    <Modal open title={exists ? 'Sửa hoạt động' : 'Thêm hoạt động'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ ...draft, title: draft.title.trim() || BLOCK_META[draft.type].label }); }} className="space-y-4">
        <div>
          <span className="label">Loại</span>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <button key={t} type="button" className="chip" aria-pressed={draft.type === t} onClick={() => setDraft({ ...draft, type: t })}>
                {BLOCK_META[t].emoji} {BLOCK_META[t].label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="blk-title">Tên hoạt động</label>
          <input id="blk-title" className="input" maxLength={60} value={draft.title} placeholder={BLOCK_META[draft.type].label} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="blk-start">Bắt đầu</label>
            <input id="blk-start" type="time" className="input" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} required />
          </div>
          <div>
            <label className="label" htmlFor="blk-end">Kết thúc</label>
            <input id="blk-end" type="time" className="input" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} required />
          </div>
        </div>
        <div>
          <span className="label">Ngày</span>
          <div className="flex flex-wrap gap-1.5">
            {ORDER.map((d) => (
              <button key={d} type="button" className="chip !min-w-[48px] justify-center" aria-pressed={draft.day === d} onClick={() => setDraft({ ...draft, day: d })}>{DAY_SHORT[d]}</button>
            ))}
          </div>
        </div>
        {!valid && <p className="text-sm text-warn">Giờ bắt đầu và kết thúc phải khác nhau.</p>}
        <div className="flex gap-2 pt-1">
          <button type="submit" className="btn btn-primary flex-1">Lưu</button>
          {exists && (
            <button type="button" className="btn btn-ghost text-warn" onClick={() => onDelete(draft.id)}><Trash2 className="w-4 h-4" /> Xoá</button>
          )}
        </div>
      </form>
    </Modal>
  );
}

function AiPlanner({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, update } = useStore();
  const p = state.profile!;
  const [request, setRequest] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<{ summary: string; blocks: Omit<ScheduleBlock, 'id'>[] } | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await postCoach<{ summary: string; blocks: Omit<ScheduleBlock, 'id'>[] }>({
        mode: 'plan', level: p.level, grade: p.grade, name: p.name, context: coachContext(state),
        request: `${request.trim() || 'Lập thời gian biểu cân bằng.'} Giờ ngủ mong muốn ${p.bedtime}, dậy ${p.wakeTime}, giải trí thiết bị tối đa ${p.dailyLimitMin} phút/ngày, mỗi phiên tự học ${p.focusMin} phút.`,
      });
      setPlan(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra.');
    } finally {
      setBusy(false);
    }
  };

  const apply = () => {
    if (!plan) return;
    update((s) => ({ ...s, schedule: plan.blocks.map((b) => ({ ...b, id: newId('b') })) }));
    setPlan(null);
    onClose();
  };

  return (
    <Modal open={open} title="Cú Focus lập lịch" onClose={onClose}>
      {!plan ? (
        <div className="space-y-3">
          <label className="label" htmlFor="ai-req">Kể cho Cú Focus về lịch của bạn</label>
          <textarea id="ai-req" className="input min-h-[120px]" maxLength={500} value={request} onChange={(e) => setRequest(e.target.value)}
            placeholder="Ví dụ: Sáng học ở trường 7h–11h30, chiều thứ 3 và thứ 5 học thêm Toán 17h–19h, tối thứ 7 đi đá bóng…" />
          {error && <p className="text-sm text-warn">{error}</p>}
          <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={generate}>
            <Wand2 className="w-5 h-5" /> {busy ? 'Cú Focus đang suy nghĩ…' : 'Tạo thời gian biểu'}
          </button>
        </div>
      ) : (
        <div>
          <p className="text-[15px] whitespace-pre-line">{plan.summary}</p>
          <div className="mt-3 max-h-[40vh] overflow-y-auto rounded-2xl border border-line divide-y divide-line">
            {ORDER.map((d) => {
              const list = plan.blocks.filter((b) => b.day === d).sort((a, b) => toMin(a.start) - toMin(b.start));
              if (!list.length) return null;
              return (
                <div key={d} className="p-3">
                  <p className="font-bold text-sm">{DAY_LONG[d]}</p>
                  <ul className="mt-1 text-sm space-y-0.5">
                    {list.map((b, i) => <li key={i} className="num">{b.start}–{b.end} · {BLOCK_META[b.type].emoji} {b.title}</li>)}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 mt-4">
            <button type="button" className="btn btn-primary flex-1" onClick={apply}>Dùng lịch này</button>
            <button type="button" className="btn btn-ghost" onClick={() => setPlan(null)}>Làm lại</button>
          </div>
          <p className="text-xs text-muted mt-2">Lịch hiện tại sẽ được thay thế. Bạn vẫn sửa từng hoạt động được sau đó.</p>
        </div>
      )}
    </Modal>
  );
}
