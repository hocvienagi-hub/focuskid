import { useEffect, useRef, useState } from 'react';
import { Phone, RotateCcw, Send } from 'lucide-react';
import type { ChatMessage } from '../types';
import { newId, useStore } from '../lib/store';
import { coachContext, postCoach } from '../lib/api';
import { PageTitle } from '../components/ui';

const QUICK = [
  'Mình hay bị cuốn vào điện thoại khi học, làm sao bây giờ?',
  'Giúp mình chia bài tập tối nay thành các phiên tập trung',
  'Làm sao để đi ngủ đúng giờ?',
  'Gợi ý hoạt động giải trí không cần màn hình',
];

const WELCOME = (name: string): ChatMessage => ({
  id: 'welcome',
  role: 'assistant',
  text: `Chào ${name}! Mình là Cú Focus 🦉. Mình giúp bạn lên kế hoạch học, chia thời gian chơi và bớt bị điện thoại cuốn đi. Hôm nay bạn muốn bắt đầu từ đâu?`,
  createdAt: new Date().toISOString(),
});

export function Coach({ draft, clearDraft }: { draft: string | null; clearDraft: () => void }) {
  const { state, update } = useStore();
  const p = state.profile!;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAdult, setNeedsAdult] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const messages = state.chat.length ? state.chat : [WELCOME(p.name)];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, busy]);

  const send = async (msg: string) => {
    const m = msg.trim();
    if (!m || busy) return;
    setError(null);
    setText('');
    const userMsg: ChatMessage = { id: newId('m'), role: 'user', text: m, createdAt: new Date().toISOString() };
    const history = state.chat.slice(-8).map((x) => ({ role: x.role, text: x.text }));
    update((s) => ({ ...s, chat: [...s.chat, userMsg] }));
    setBusy(true);
    try {
      const data = await postCoach<{ reply: string; suggestions: string[]; needsAdult: boolean }>({
        mode: 'chat', message: m, history, level: p.level, grade: p.grade, name: p.name, context: coachContext(state),
      });
      if (data.needsAdult) setNeedsAdult(true);
      update((s) => ({ ...s, chat: [...s.chat, { id: newId('m'), role: 'assistant', text: data.reply, suggestions: data.suggestions, createdAt: new Date().toISOString() }] }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (draft) {
      clearDraft();
      void send(draft);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  return (
    <div className="flex flex-col">
      <PageTitle title="Cú Focus" subtitle="Trợ lý AI giúp bạn lên kế hoạch và giữ thói quen tốt."
        action={state.chat.length > 0 ? (
          <button type="button" className="btn btn-ghost shrink-0 text-sm" onClick={() => { update((s) => ({ ...s, chat: [] })); setNeedsAdult(false); }}>
            <RotateCcw className="w-4 h-4" /> Mới
          </button>
        ) : undefined} />

      {needsAdult && (
        <div role="alert" className="card p-4 mb-4 !border-[#F9A8D4] bg-[#FDF2F8]">
          <p className="font-bold text-[#9D174D]">Bạn không phải một mình đâu</p>
          <p className="text-sm mt-1">Hãy nói ngay với bố mẹ, thầy cô hoặc một người lớn bạn tin tưởng. Bạn có thể gọi miễn phí 24/7:</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <a href="tel:111" className="btn btn-danger !min-h-[42px]"><Phone className="w-4 h-4" /> 111 – Bảo vệ trẻ em</a>
            <a href="tel:115" className="btn btn-ghost border border-line !min-h-[42px]"><Phone className="w-4 h-4" /> 115 – Cấp cứu</a>
          </div>
        </div>
      )}

      <section className="card p-4 sm:p-5 space-y-3" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[88%] rounded-3xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-line ${m.role === 'user' ? 'bg-brand text-white rounded-br-lg' : 'bg-canvas rounded-bl-lg'}`}>
              {m.text}
              {m.suggestions && m.suggestions.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {m.suggestions.map((s) => <li key={s} className="text-sm">✅ {s}</li>)}
                </ul>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="rounded-3xl rounded-bl-lg bg-canvas px-4 py-3 text-muted text-sm">Cú Focus đang suy nghĩ…</div>
          </div>
        )}
        <div ref={endRef} />
      </section>

      {error && <p className="text-sm text-warn mt-3">{error}</p>}

      {state.chat.length === 0 && (
        <div className="flex flex-wrap gap-2 mt-4">
          {QUICK.map((q) => <button key={q} type="button" className="chip text-left !h-auto py-2" onClick={() => void send(q)}>{q}</button>)}
        </div>
      )}

      <form className="mt-4 flex gap-2 sticky bottom-[calc(76px+env(safe-area-inset-bottom,0px))] lg:bottom-4 bg-canvas py-2" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <input className="input" value={text} maxLength={600} onChange={(e) => setText(e.target.value)} placeholder="Nhắn cho Cú Focus…" aria-label="Tin nhắn cho Cú Focus" />
        <button type="submit" className="btn btn-primary shrink-0" disabled={busy || !text.trim()} aria-label="Gửi"><Send className="w-5 h-5" /></button>
      </form>
      <p className="text-xs text-muted mt-1">Cú Focus là AI nên có thể nhầm. Đừng chia sẻ địa chỉ, số điện thoại hay mật khẩu.</p>
    </div>
  );
}
