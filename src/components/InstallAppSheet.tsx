import { useEffect } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import type { InstallPlatform } from '../pwa/useInstallPrompt';

interface InstallAppSheetProps {
  open: boolean;
  platform: InstallPlatform;
  onClose: () => void;
}

const STEPS: Record<InstallPlatform, Array<{ icon: typeof Share; text: string }>> = {
  ios: [
    { icon: Share, text: 'Mở FocusKid bằng Safari, chạm nút Chia sẻ ở thanh dưới màn hình.' },
    { icon: PlusSquare, text: 'Kéo xuống và chọn “Thêm vào MH chính” (Add to Home Screen).' },
    { icon: Smartphone, text: 'Chạm “Thêm”. Biểu tượng FocusKid sẽ xuất hiện như một ứng dụng.' },
  ],
  android: [
    { icon: MoreVertical, text: 'Mở FocusKid bằng Chrome, chạm biểu tượng ⋮ ở góc trên bên phải.' },
    { icon: Download, text: 'Chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.' },
    { icon: Smartphone, text: 'Xác nhận “Cài đặt”. FocusKid sẽ có mặt trong danh sách ứng dụng.' },
  ],
  desktop: [
    { icon: Download, text: 'Trên Chrome hoặc Edge, bấm biểu tượng Cài đặt ở cuối thanh địa chỉ.' },
    { icon: PlusSquare, text: 'Hoặc mở menu trình duyệt → “Cài đặt FocusKid…”.' },
    { icon: Smartphone, text: 'Trên điện thoại, mở cùng đường link này để cài như ứng dụng.' },
  ],
};

const TITLES: Record<InstallPlatform, string> = {
  ios: 'Cài FocusKid trên iPhone / iPad',
  android: 'Cài FocusKid trên Android',
  desktop: 'Cài FocusKid trên máy tính',
};

export function InstallAppSheet({ open, platform, onClose }: InstallAppSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="install-sheet-title">
      <button type="button" aria-label="Đóng hướng dẫn cài đặt" onClick={onClose} className="absolute inset-0 bg-[#1F1B2E]/45 backdrop-blur-sm" />
      <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-[calc(24px+env(safe-area-inset-bottom,0px))] animate-sheet-up">
        <div className="sm:hidden mx-auto -mt-2 mb-4 h-1.5 w-10 rounded-full bg-[#E6DDF7]" aria-hidden="true" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] rounded-xl text-[#5C5470] hover:bg-[#F3EFFB] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5">
          <img src="/icons/icon-192.png" alt="" className="w-14 h-14 rounded-2xl shrink-0" />
          <div className="min-w-0">
            <h2 id="install-sheet-title" className="text-lg font-bold text-[#1F1B2E] leading-snug pr-8">
              {TITLES[platform]}
            </h2>
            <p className="text-sm text-[#5C5470]">Miễn phí · Không cần kho ứng dụng · Dữ liệu lưu riêng trên máy bạn</p>
          </div>
        </div>

        <ol className="mt-6 space-y-3">
          {STEPS[platform].map((step, idx) => {
            const Icon = step.icon;
            return (
              <li key={idx} className="flex items-start gap-3.5 rounded-2xl bg-[#F8F5FE] border border-[#ECE5FB] p-3.5">
                <span className="w-9 h-9 rounded-xl bg-white border border-[#E6DDF7] text-[#6B4EE6] flex items-center justify-center shrink-0 font-bold text-sm">
                  {idx + 1}
                </span>
                <p className="text-sm text-[#1F1B2E] leading-relaxed flex-1 pt-1.5">{step.text}</p>
                <Icon className="w-5 h-5 text-[#8B5CF6] shrink-0 mt-2" aria-hidden="true" />
              </li>
            );
          })}
        </ol>

        <button type="button" onClick={onClose} className="mt-6 w-full min-h-[48px] rounded-xl bg-[var(--app-accent,#6B4EE6)] text-white text-sm font-semibold">
          Mình đã hiểu
        </button>
      </div>
    </div>
  );
}
