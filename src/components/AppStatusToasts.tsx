import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { onServiceWorkerUpdate } from '../pwa/registerSW';

/** Small, unobtrusive status toasts: offline notice and "new version available". */
export function AppStatusToasts() {
  const [online, setOnline] = useState<boolean>(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [applyUpdate, setApplyUpdate] = useState<(() => void) | null>(null);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    const unsub = onServiceWorkerUpdate((apply) => setApplyUpdate(() => apply));
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
      unsub();
    };
  }, []);

  if (online && !applyUpdate) return null;

  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-[55] w-[calc(100%-2rem)] max-w-sm space-y-2 bottom-[calc(76px+env(safe-area-inset-bottom,0px))] lg:bottom-6" role="status" aria-live="polite">
      {!online && (
        <div className="rounded-2xl bg-[#1F1B2E] text-white px-4 py-3 shadow-xl flex items-center gap-3 animate-sheet-up">
          <WifiOff className="w-4 h-4 shrink-0 text-[#FDE68A]" aria-hidden="true" />
          <p className="text-sm leading-snug">
            Bạn đang ngoại tuyến. Các tính năng lưu trên máy vẫn dùng được; tính năng AI/đồng bộ cần có mạng.
          </p>
        </div>
      )}
      {applyUpdate && (
        <div className="rounded-2xl bg-white border border-[#E6DDF7] px-4 py-3 shadow-xl flex items-center gap-3 animate-sheet-up">
          <RefreshCw className="w-4 h-4 shrink-0 text-[#6B4EE6]" aria-hidden="true" />
          <p className="text-sm text-[#1F1B2E] flex-1">Đã có phiên bản mới của ứng dụng.</p>
          <button
            type="button"
            onClick={() => applyUpdate()}
            className="min-h-[36px] px-3 rounded-lg bg-[#6B4EE6] text-white text-xs font-semibold whitespace-nowrap"
          >
            Cập nhật
          </button>
        </div>
      )}
    </div>
  );
}
