import { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { useStore } from '../lib/store';
import { LEVELS, levelOfGrade, templateSchedule } from '../lib/levels';
import { fmtDuration } from '../lib/dates';
import { BrandMark } from '../components/ui';

export function Onboarding() {
  const { update } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<number>(7);
  const [useTemplate, setUseTemplate] = useState(true);
  const level = levelOfGrade(grade);
  const preset = LEVELS[level];

  const finish = () => {
    const n = name.trim() || 'Bạn';
    update((s) => ({
      ...s,
      profile: {
        name: n,
        level,
        grade,
        dailyLimitMin: preset.dailyLimitMin,
        bedtime: preset.bedtime,
        wakeTime: preset.wakeTime,
        screenOffBeforeBedMin: preset.screenOffBeforeBedMin,
        focusMin: preset.focusMin,
        breakMin: preset.breakMin,
        remindersOn: true,
        soundOn: true,
        createdAt: new Date().toISOString(),
      },
      schedule: useTemplate ? templateSchedule(level) : s.schedule,
    }));
  };

  return (
    <div className="min-h-screen flex flex-col safe-top bg-[radial-gradient(ellipse_80%_50%_at_0%_0%,#CCFBF1_0,transparent_70%),radial-gradient(ellipse_70%_45%_at_100%_100%,#FFEDD5_0,transparent_70%)]">
      <header className="w-full max-w-xl mx-auto px-5 pt-[calc(16px+env(safe-area-inset-top,0px))] flex items-center gap-2.5">
        <BrandMark className="w-10 h-10" />
        <span className="font-display text-2xl font-extrabold text-brand-deep">FocusKid</span>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-5 py-6 flex flex-col page-in" key={step}>
        <div className="flex gap-1.5 mb-6" aria-label={`Bước ${step + 1} trên 3`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-brand' : 'bg-line'}`} />
          ))}
        </div>

        {step === 0 && (
          <section className="flex-1 flex flex-col">
            <h1 className="text-[40px] sm:text-5xl font-extrabold text-ink">Làm chủ thời gian, không để màn hình cuốn đi</h1>
            <p className="mt-4 text-[17px] text-muted leading-relaxed">
              FocusKid giúp bạn chia giờ học, giờ chơi, giờ ngủ hợp lý; hẹn giờ tập trung; đặt giới hạn dùng điện thoại,
              máy tính bảng; và xem mình tiến bộ thế nào mỗi tuần.
            </p>
            <ul className="mt-6 grid gap-3">
              {[
                ['⏱️', 'Hẹn giờ tập trung', 'Học từng phiên ngắn, nghỉ đúng lúc'],
                ['🗓️', 'Thời gian biểu + nhắc nhở', 'Biết lúc nào học, lúc nào chơi, lúc nào cất máy'],
                ['📱', 'Giới hạn thiết bị', 'Đặt mức giải trí mỗi ngày và giữ đúng hẹn'],
                ['📈', 'Báo cáo tuần', 'Chuỗi ngày đạt, huy hiệu, mục tiêu tuần'],
              ].map(([e, t, d]) => (
                <li key={t} className="card p-4 flex items-center gap-4">
                  <span className="text-3xl" aria-hidden="true">{e}</span>
                  <span>
                    <span className="block font-bold">{t}</span>
                    <span className="block text-sm text-muted">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-8">
              <button type="button" className="btn btn-primary w-full !min-h-[54px] text-lg" onClick={() => setStep(1)}>
                Bắt đầu <ArrowRight className="w-5 h-5" />
              </button>
              <p className="text-xs text-muted text-center mt-3">Dữ liệu chỉ lưu trên thiết bị này. Không cần tài khoản.</p>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="flex-1 flex flex-col">
            <h1 className="text-[34px] font-extrabold">Chào bạn! Mình là Cú Focus 🦉</h1>
            <p className="mt-2 text-muted text-[16px]">Cho mình biết tên và lớp để gợi ý thời lượng phù hợp nhé.</p>
            <label className="label mt-6" htmlFor="ob-name">Tên của bạn</label>
            <input id="ob-name" className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Minh Anh" autoComplete="given-name" />
            <span className="label mt-6">Bạn đang học lớp mấy?</span>
            <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Lớp">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                <button key={g} type="button" role="radio" aria-checked={grade === g} onClick={() => setGrade(g)}
                  className={`min-h-[48px] rounded-2xl font-bold text-lg border-2 transition ${grade === g ? 'bg-brand text-white border-brand' : 'bg-white border-line text-ink'}`}>
                  {g}
                </button>
              ))}
            </div>
            <div className="card mt-5 p-4 bg-brand-soft/60">
              <p className="font-bold text-brand-deep">{preset.label}</p>
              <p className="text-sm text-muted mt-1">
                Gợi ý ban đầu: tập trung {preset.focusMin} phút, nghỉ {preset.breakMin} phút · giải trí thiết bị tối đa {fmtDuration(preset.dailyLimitMin)}/ngày ·
                ngủ lúc {preset.bedtime}. Bố mẹ có thể chỉnh trong Góc phụ huynh.
              </p>
            </div>
            <div className="mt-auto pt-8 flex gap-3">
              <button type="button" className="btn btn-ghost" onClick={() => setStep(0)}><ArrowLeft className="w-5 h-5" /> Quay lại</button>
              <button type="button" className="btn btn-primary flex-1 !min-h-[54px]" onClick={() => setStep(2)}>Tiếp tục <ArrowRight className="w-5 h-5" /></button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="flex-1 flex flex-col">
            <h1 className="text-[34px] font-extrabold">Thời gian biểu của {name.trim() || 'bạn'}</h1>
            <p className="mt-2 text-muted text-[16px]">Bắt đầu nhanh với thời gian biểu mẫu cho {preset.short}, sau đó sửa cho đúng lịch học của bạn.</p>
            <div className="grid gap-3 mt-6">
              <button type="button" onClick={() => setUseTemplate(true)} aria-pressed={useTemplate}
                className={`card p-4 text-left border-2 ${useTemplate ? '!border-brand' : ''}`}>
                <span className="font-bold flex items-center gap-2"><Sparkles className="w-4 h-4 text-brand" /> Dùng thời gian biểu mẫu</span>
                <span className="block text-sm text-muted mt-1">Có sẵn giờ học, tự học, vận động, giải trí và giờ ngủ cho cả tuần.</span>
              </button>
              <button type="button" onClick={() => setUseTemplate(false)} aria-pressed={!useTemplate}
                className={`card p-4 text-left border-2 ${!useTemplate ? '!border-brand' : ''}`}>
                <span className="font-bold">Tự lập từ đầu</span>
                <span className="block text-sm text-muted mt-1">Hoặc nhờ Cú Focus (AI) lập giúp trong mục Lịch.</span>
              </button>
            </div>
            <div className="mt-auto pt-8 flex gap-3">
              <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}><ArrowLeft className="w-5 h-5" /> Quay lại</button>
              <button type="button" className="btn btn-primary flex-1 !min-h-[54px]" onClick={finish}>Vào FocusKid</button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
