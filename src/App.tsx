import { useCallback, useEffect, useState } from 'react';
import { BarChart3, CalendarDays, Download, Home, MessageCircleHeart, ShieldCheck, Smartphone, Timer, X } from 'lucide-react';
import type { Page } from './types';
import { useStore } from './lib/store';
import { useTimerEngine, remainingSec } from './lib/timer';
import { dueReminders, showSystemNotification, type Reminder } from './lib/reminders';
import { fmtClock } from './lib/dates';
import { useInstallPrompt } from './pwa/useInstallPrompt';
import { InstallAppSheet } from './components/InstallAppSheet';
import { AppStatusToasts } from './components/AppStatusToasts';
import { BrandMark } from './components/ui';
import { Onboarding } from './pages/Onboarding';
import { Today } from './pages/Today';
import { Focus } from './pages/Focus';
import { Schedule } from './pages/Schedule';
import { Device } from './pages/Device';
import { Week } from './pages/Week';
import { Coach } from './pages/Coach';
import { Parent } from './pages/Parent';

const NAV: Array<{ id: Page; label: string; full: string; icon: typeof Home }> = [
  { id: 'today', label: 'Hôm nay', full: 'Hôm nay', icon: Home },
  { id: 'focus', label: 'Tập trung', full: 'Hẹn giờ tập trung', icon: Timer },
  { id: 'schedule', label: 'Lịch', full: 'Thời gian biểu', icon: CalendarDays },
  { id: 'device', label: 'Thiết bị', full: 'Giới hạn thiết bị', icon: Smartphone },
  { id: 'week', label: 'Tuần', full: 'Báo cáo tuần', icon: BarChart3 },
];
const EXTRA: Array<{ id: Page; label: string; icon: typeof Home }> = [
  { id: 'coach', label: 'Cú Focus (AI)', icon: MessageCircleHeart },
  { id: 'parent', label: 'Góc phụ huynh', icon: ShieldCheck },
];
const TITLES: Record<Page, string> = {
  today: 'FocusKid', focus: 'Tập trung', schedule: 'Thời gian biểu', device: 'Thiết bị', week: 'Tuần này', coach: 'Cú Focus', parent: 'Phụ huynh',
};
const ALL: Page[] = ['today', 'focus', 'schedule', 'device', 'week', 'coach', 'parent'];
const BANNER_KEY = 'focuskid.installBannerDismissed';

function initialPage(): Page {
  try {
    const q = new URLSearchParams(window.location.search).get('page') as Page | null;
    return q && ALL.includes(q) ? q : 'today';
  } catch {
    return 'today';
  }
}

export default function App() {
  const { state, update } = useStore();
  const [page, setPage] = useState<Page>(() => initialPage());
  const [coachDraft, setCoachDraft] = useState<string | null>(null);
  const [toast, setToast] = useState<Reminder | null>(null);
  const install = useInstallPrompt();
  const [sheet, setSheet] = useState(false);
  const [bannerHidden, setBannerHidden] = useState(() => {
    try { return localStorage.getItem(BANNER_KEY) === '1'; } catch { return false; }
  });
  const { justFinished, clearFinished } = useTimerEngine();

  const onInstall = useCallback(async () => {
    if (!(await install.promptInstall())) setSheet(true);
  }, [install]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('qa') === '1') {
      (window as unknown as { __nav?: (p: Page) => void }).__nav = setPage;
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);

  // Khi hết giờ một phiên, đưa người dùng về trang Tập trung để thấy bước tiếp theo
  useEffect(() => {
    if (justFinished) setPage('focus');
  }, [justFinished]);

  // Bộ nhắc nhở: kiểm tra mỗi 30 giây
  useEffect(() => {
    if (!state.profile) return;
    const tick = () => {
      const due = dueReminders(state);
      if (!due.length) return;
      update((s) => ({ ...s, firedReminders: { ...Object.fromEntries(Object.entries(s.firedReminders).slice(-200)), ...Object.fromEntries(due.map((d) => [d.key, true])) } }));
      due.forEach((r) => void showSystemNotification(r));
      setToast(due[due.length - 1]);
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [state, update]);

  if (!state.profile) return <Onboarding />;

  const t = state.timer;
  const timerChip = t && page !== 'focus' ? (
    <button type="button" onClick={() => setPage('focus')} className={`btn !min-h-[40px] !px-3 text-sm num ${t.mode === 'focus' ? 'btn-soft' : 'btn-play'}`} aria-label="Mở hẹn giờ đang chạy">
      <Timer className="w-4 h-4" /> {fmtClock(remainingSec(t))}
    </button>
  ) : null;

  return (
    <div className="min-h-screen lg:flex">
      {/* Thanh bên – máy tính */}
      <aside className="app-chrome hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-line z-30">
        <button type="button" onClick={() => setPage('today')} className="px-6 py-5 flex items-center gap-2.5">
          <BrandMark className="w-10 h-10" />
          <span className="font-display text-2xl font-extrabold text-brand-deep">FocusKid</span>
        </button>
        <nav className="flex-1 px-3 space-y-1" aria-label="Điều hướng chính">
          {[...NAV.map((n) => ({ id: n.id, label: n.full, icon: n.icon })), ...EXTRA].map((n) => {
            const Icon = n.icon;
            const active = page === n.id;
            return (
              <button key={n.id} type="button" aria-current={active ? 'page' : undefined} onClick={() => setPage(n.id)}
                className={`w-full min-h-[46px] px-4 rounded-2xl flex items-center gap-3 font-semibold transition ${active ? 'bg-brand-soft text-brand-deep' : 'text-muted hover:bg-canvas hover:text-ink'}`}>
                <Icon className="w-5 h-5" aria-hidden="true" /> {n.label}
              </button>
            );
          })}
        </nav>
        {!install.installed && (
          <div className="px-3 pb-3">
            <button type="button" className="btn btn-soft w-full" onClick={() => void onInstall()}><Download className="w-4 h-4" /> Cài ứng dụng</button>
          </div>
        )}
        <div className="p-4 border-t border-line text-sm">
          <p className="font-bold">{state.profile.name}</p>
          <p className="text-muted">Lớp {state.profile.grade}</p>
        </div>
      </aside>

      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        <header className="app-chrome app-header sticky top-0 z-20 bg-[#F3FAF8]/90 backdrop-blur-xl border-b border-line/70 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <button type="button" className="flex items-center gap-2 min-w-0" onClick={() => setPage('today')}>
            <BrandMark className="w-9 h-9 lg:hidden" />
            <span className="font-display text-[22px] font-extrabold truncate text-ink">
              <span className="lg:hidden text-brand-deep">FocusKid</span>
              <span className="hidden lg:inline">{page === 'today' ? 'Hôm nay' : NAV.find((n) => n.id === page)?.full ?? TITLES[page]}</span>
            </span>
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            {timerChip}
            {!install.installed && !(page === 'today' && !bannerHidden) && (
              <button type="button" className="btn btn-ghost !min-h-[40px] !px-2.5 lg:hidden" aria-label="Cài ứng dụng FocusKid" onClick={() => void onInstall()}>
                <Download className="w-5 h-5" />
              </button>
            )}
            {page !== 'coach' && (
              <button type="button" className="btn btn-primary !min-h-[40px] !px-3 text-sm" onClick={() => setPage('coach')} aria-label="Mở Cú Focus">
                <MessageCircleHeart className="w-4 h-4" /> <span className="hidden sm:inline">Cú Focus</span>
              </button>
            )}
            <button type="button" className={`btn !min-h-[40px] !px-2.5 lg:hidden ${page === 'parent' ? 'btn-soft' : 'btn-ghost'}`} aria-label="Góc phụ huynh" onClick={() => setPage('parent')}>
              <ShieldCheck className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main key={page} className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 main-bottom-space page-in">
          {page === 'today' && !install.installed && !bannerHidden && (
            <div className="card p-3.5 mb-5 flex items-center gap-3">
              <BrandMark className="w-11 h-11" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[15px] leading-snug">Cài FocusKid lên máy</p>
                <p className="text-xs text-muted leading-snug">Mở nhanh từ màn hình chính, nhận nhắc nhở.</p>
              </div>
              <button type="button" className="btn btn-primary !min-h-[40px] !px-3.5 text-sm" onClick={() => void onInstall()}>Cài đặt</button>
              <button type="button" aria-label="Ẩn gợi ý cài đặt" className="btn btn-ghost !min-h-[40px] !px-1.5" onClick={() => {
                setBannerHidden(true);
                try { localStorage.setItem(BANNER_KEY, '1'); } catch { /* bỏ qua */ }
              }}><X className="w-4 h-4" /></button>
            </div>
          )}

          {page === 'today' && <Today go={setPage} />}
          {page === 'focus' && <Focus justFinished={justFinished} clearFinished={clearFinished} />}
          {page === 'schedule' && <Schedule />}
          {page === 'device' && <Device />}
          {page === 'week' && <Week go={setPage} askCoach={setCoachDraft} />}
          {page === 'coach' && <Coach draft={coachDraft} clearDraft={() => setCoachDraft(null)} />}
          {page === 'parent' && <Parent />}
        </main>
      </div>

      {/* Thanh điều hướng dưới – điện thoại */}
      <nav aria-label="Điều hướng nhanh" className="app-chrome bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-line grid grid-cols-5 px-1">
        {NAV.map((n) => {
          const Icon = n.icon;
          const active = page === n.id;
          return (
            <button key={n.id} type="button" aria-current={active ? 'page' : undefined} onClick={() => setPage(n.id)}
              className={`h-[66px] flex flex-col items-center justify-center gap-1 ${active ? 'text-brand-deep font-bold' : 'text-muted'}`}>
              <span className={`h-8 w-14 rounded-full flex items-center justify-center transition ${active ? 'bg-brand-soft' : ''}`}>
                <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
              </span>
              <span className="text-[11px] leading-none">{n.label}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div role="status" className="fixed left-1/2 -translate-x-1/2 z-[55] w-[calc(100%-2rem)] max-w-sm bottom-[calc(80px+env(safe-area-inset-bottom,0px))] lg:bottom-6 card p-4 flex gap-3 animate-sheet-up">
          <div className="min-w-0 flex-1">
            <p className="font-bold">{toast.title}</p>
            <p className="text-sm text-muted">{toast.body}</p>
          </div>
          <button type="button" aria-label="Đóng nhắc nhở" className="btn btn-ghost !min-h-[36px] !px-1.5" onClick={() => setToast(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      <InstallAppSheet open={sheet} platform={install.platform} onClose={() => setSheet(false)} />
      <AppStatusToasts />
    </div>
  );
}
