import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, ParentSettings } from '../types';
import { demoState } from './demo';

const KEY = 'focuskid.state.v1';

export const EMPTY_STATE: AppState = {
  version: 1,
  profile: null,
  schedule: [],
  sessions: [],
  screenLogs: {},
  goals: [],
  chat: [],
  parent: { pinHash: null, message: '', lockLimits: false } satisfies ParentSettings,
  timer: null,
  firedReminders: {},
};

function load(): AppState {
  try {
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      const existing = window.localStorage.getItem(KEY);
      const hasProfile = existing ? Boolean((JSON.parse(existing) as Partial<AppState>).profile) : false;
      if (!hasProfile) return demoState();
    }
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return { ...EMPTY_STATE, ...parsed, parent: { ...EMPTY_STATE.parent, ...(parsed.parent ?? {}) } };
  } catch {
    return EMPTY_STATE;
  }
}

function save(state: AppState) {
  try {
    // giữ gọn: chỉ lưu 400 phiên tập trung và 60 tin nhắn gần nhất
    const trimmed: AppState = {
      ...state,
      sessions: state.sessions.slice(-400),
      chat: state.chat.slice(-60),
    };
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    // bộ nhớ đầy hoặc bị chặn: bỏ qua, app vẫn chạy trong phiên này
  }
}

interface StoreValue {
  state: AppState;
  update: (fn: (prev: AppState) => AppState) => void;
  reset: () => void;
  replace: (next: AppState) => void;
}

const StoreCtx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => load());
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    save(state);
  }, [state]);

  // đồng bộ khi mở app ở 2 tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setState(load());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((fn: (prev: AppState) => AppState) => setState((p) => fn(p)), []);
  const reset = useCallback(() => setState(EMPTY_STATE), []);
  const replace = useCallback((next: AppState) => setState({ ...EMPTY_STATE, ...next }), []);
  const value = useMemo(() => ({ state, update, reset, replace }), [state, update, reset, replace]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreCtx);
  if (!v) throw new Error('StoreProvider missing');
  return v;
}

let idSeq = 0;
export function newId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${idSeq.toString(36)}`;
}

/** Băm PIN phụ huynh (không lưu PIN thô). Đủ để trẻ không đọc được trong bộ nhớ trình duyệt. */
export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`focuskid:${pin}`);
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 0;
  for (const c of data) h = (h * 31 + c) >>> 0;
  return `x${h.toString(16)}`;
}
