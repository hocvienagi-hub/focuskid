let ctx: AudioContext | null = null;

/** Mở khoá âm thanh – gọi trong sự kiện bấm nút (iOS yêu cầu). */
export function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx?.state === 'suspended') void ctx.resume();
  } catch {
    // không hỗ trợ
  }
}

/** Chuông nhẹ 3 nốt khi hết giờ. */
export function chime() {
  try {
    unlockAudio();
    if (!ctx) return;
    const notes = [659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = ctx!.currentTime + i * 0.22;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 0.65);
    });
  } catch {
    // bỏ qua
  }
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    // bỏ qua
  }
}
