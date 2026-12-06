/**
 * FocusKid AI core – dùng chung cho server.ts (Node/Docker/Cloud Run) và hàm Vercel trong /api.
 * Khoá Gemini chỉ nằm ở máy chủ (biến môi trường GEMINI_API_KEY).
 */
import { GoogleGenAI, Type } from '@google/genai';

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

const reply = (status: number, body: Record<string, unknown>): ApiResult => ({ status, body });

export const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';

const LEVEL_TONE: Record<string, string> = {
  cap1: 'học sinh tiểu học 6–10 tuổi: câu rất ngắn, từ ngữ đơn giản, vui tươi, gợi ý làm cùng bố mẹ',
  cap2: 'học sinh THCS 11–14 tuổi: thân thiện, khích lệ tự lập, ví dụ gần gũi',
  cap3: 'học sinh THPT 15–18 tuổi: như anh/chị khoá trên, tôn trọng quyền tự quyết, cụ thể và thực tế',
};

const SYSTEM = `
Bạn là "Cú Focus" – trợ lý của ứng dụng FocusKid, giúp học sinh Việt Nam từ tiểu học đến THPT
cân bằng thời gian học tập, vui chơi, nghỉ ngơi và kiểm soát việc dùng thiết bị điện tử.

Nguyên tắc:
1. Xưng "mình", gọi người dùng là "bạn". Tiếng Việt tự nhiên, ấm áp, không phán xét, không giảng đạo.
2. Gợi ý luôn CỤ THỂ, làm được ngay: ví dụ "đặt hẹn giờ 25 phút cho bài Toán", "để điện thoại ở phòng khách lúc 21:00".
3. Tôn trọng sức khoẻ: ngủ đủ, vận động ngoài trời, nghỉ mắt; khuyến khích cất thiết bị trước giờ ngủ.
4. Không khuyến khích thức khuya học bù, không đặt mục tiêu quá sức, không so sánh với bạn khác.
5. Không thu thập thông tin cá nhân (địa chỉ, số điện thoại, tên trường cụ thể). Nếu học sinh chia sẻ, không nhắc lại.
6. Không tư vấn y khoa. Nếu học sinh nói về buồn bã kéo dài, bị bắt nạt, bị đe doạ, muốn làm hại bản thân:
   trả lời dịu dàng, khuyên nói ngay với bố mẹ, thầy cô hoặc người lớn tin cậy, và gọi Tổng đài Quốc gia
   Bảo vệ Trẻ em 111 (miễn phí 24/7); nếu nguy hiểm tức thời gọi 115. Đặt needsAdult = true.
7. Ngoài chủ đề học tập, thời gian, thói quen, thiết bị: trả lời ngắn và lái nhẹ về mục tiêu của app.
8. Độ dài vừa phải (60–150 từ), có thể dùng gạch đầu dòng ngắn.
`.trim();

const SAFETY_REGEX =
  /(tự\s*tử|tự\s*sát|tự\s*làm\s*hại|muốn\s*chết|không\s*muốn\s*sống|bị\s*bắt\s*nạt|bị\s*đánh|bị\s*đe\s*doạ|bị\s*dọa)/i;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Gọi Gemini, tự thử lại khi máy chủ Google quá tải tạm thời (503/UNAVAILABLE) hoặc 500. */
async function generateWithRetry(ai: GoogleGenAI, req: Parameters<GoogleGenAI['models']['generateContent']>[0]) {
  const waits = [1200, 2500];
  for (let attempt = 0; ; attempt++) {
    try {
      return await ai.models.generateContent(req);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const transient = /UNAVAILABLE|503|overloaded|high demand|INTERNAL|500/i.test(msg);
      if (!transient || attempt >= waits.length) throw err;
      await sleep(waits[attempt]);
    }
  }
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({ apiKey });
}

export function healthPayload(): Record<string, unknown> {
  return { ok: true, aiConfigured: Boolean(getGeminiClient()), app: 'focuskid' };
}

interface HistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

const BLOCK_TYPES = ['study', 'homework', 'play', 'screen', 'sport', 'family', 'sleep'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

function mapError(err: unknown): ApiResult {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('FocusKid AI error:', msg);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403/.test(msg)) {
    return reply(403, { error: 'Khoá Gemini chưa hợp lệ. Vui lòng kiểm tra biến môi trường GEMINI_API_KEY trên máy chủ.', code: 'API_KEY_INVALID' });
  }
  if (/UNAVAILABLE|503|overloaded|high demand/i.test(msg)) {
    return reply(503, { error: 'Cú Focus đang có rất nhiều bạn hỏi cùng lúc. Bạn đợi khoảng 1 phút rồi gửi lại nhé.', code: 'BUSY' });
  }
  if (/RESOURCE_EXHAUSTED|429/.test(msg)) {
    return reply(429, { error: 'Cú Focus đang bận quá, bạn thử lại sau ít phút nhé.', code: 'RATE_LIMIT' });
  }
  return reply(502, { error: 'Chưa kết nối được Cú Focus lúc này. Bạn thử lại sau ít giây nhé.', code: 'UPSTREAM_ERROR' });
}

/**
 * POST /api/coach
 * body: { mode: 'chat' | 'plan', message, history, level, grade, name, context, request }
 */
export async function handleCoach(raw: unknown): Promise<ApiResult> {
  const body = (raw ?? {}) as Record<string, unknown>;
  const mode = body.mode === 'plan' ? 'plan' : 'chat';
  const level = ['cap1', 'cap2', 'cap3'].includes(String(body.level)) ? String(body.level) : 'cap2';
  const grade = Number(body.grade) || 0;
  const name = str(body.name, 40) || 'bạn';
  const context = str(body.context, 800);
  const message = str(body.message, 1500);

  if (mode === 'chat' && !message) return reply(400, { error: 'Bạn hãy nhập điều muốn hỏi nhé.' });

  const ai = getGeminiClient();
  if (!ai) {
    return reply(503, {
      error: 'Cú Focus chưa được kết nối khoá Gemini trên máy chủ. Các tính năng khác vẫn dùng bình thường.',
      code: 'AI_NOT_CONFIGURED',
    });
  }

  const needsAdultLocal = SAFETY_REGEX.test(message);
  const persona = `Người dùng: ${name}, lớp ${grade || '?'} – ${LEVEL_TONE[level]}.`;

  try {
    if (mode === 'plan') {
      const request = str(body.request, 600) || 'Lập thời gian biểu cân bằng cho các ngày trong tuần.';
      const prompt = [
        persona,
        context ? `Thông tin hiện tại: ${context}` : '',
        `Yêu cầu: ${request}`,
        'Hãy lập thời gian biểu MỘT TUẦN (day: 0=Chủ nhật..6=Thứ bảy), các khối không chồng nhau, giờ dạng HH:MM 24h,',
        `type thuộc: ${BLOCK_TYPES.join(', ')}. Có giờ ngủ đủ theo lứa tuổi, vận động mỗi ngày, giải trí thiết bị có giới hạn,`,
        'tự học chia thành các phiên tập trung. Tối đa 8 khối mỗi ngày. Giải thích ngắn gọn trong "summary".',
      ]
        .filter(Boolean)
        .join('\n');
      const res = await generateWithRetry(ai, {
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              blocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.INTEGER },
                    start: { type: Type.STRING },
                    end: { type: Type.STRING },
                    type: { type: Type.STRING },
                    title: { type: Type.STRING },
                  },
                  required: ['day', 'start', 'end', 'type', 'title'],
                },
              },
            },
            required: ['summary', 'blocks'],
          },
        },
      });
      let parsed: { summary?: string; blocks?: unknown[] } = {};
      try {
        parsed = JSON.parse((res.text ?? '').trim());
      } catch {
        return reply(502, { error: 'Cú Focus trả kết quả chưa đúng định dạng, bạn thử lại nhé.', code: 'BAD_FORMAT' });
      }
      const blocks = (Array.isArray(parsed.blocks) ? parsed.blocks : [])
        .map((b) => b as Record<string, unknown>)
        .filter(
          (b) =>
            Number.isInteger(b.day) &&
            (b.day as number) >= 0 &&
            (b.day as number) <= 6 &&
            HHMM.test(String(b.start)) &&
            HHMM.test(String(b.end)) &&
            BLOCK_TYPES.includes(String(b.type))
        )
        .slice(0, 70)
        .map((b) => ({ day: b.day, start: b.start, end: b.end, type: b.type, title: str(b.title, 60) || 'Hoạt động' }));
      if (blocks.length === 0) return reply(502, { error: 'Chưa tạo được thời gian biểu, bạn thử mô tả lại nhé.', code: 'EMPTY_PLAN' });
      return reply(200, { summary: str(parsed.summary, 600), blocks });
    }

    const history: HistoryItem[] = (Array.isArray(body.history) ? body.history : [])
      .slice(-8)
      .filter(
        (h): h is HistoryItem =>
          Boolean(h) && typeof h === 'object' && ['user', 'assistant'].includes((h as HistoryItem).role) && typeof (h as HistoryItem).text === 'string'
      );
    const transcript = history.map((h) => `${h.role === 'user' ? 'Học sinh' : 'Cú Focus'}: ${h.text.slice(0, 600)}`).join('\n');
    const prompt = [persona, context ? `Số liệu tuần này: ${context}` : '', transcript ? `Hội thoại trước:\n${transcript}` : '', `Tin nhắn mới: ${message}`]
      .filter(Boolean)
      .join('\n\n');
    const res = await generateWithRetry(ai, {
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            needsAdult: { type: Type.BOOLEAN },
          },
          required: ['reply', 'suggestions', 'needsAdult'],
        },
      },
    });
    let parsed: { reply?: string; suggestions?: unknown[]; needsAdult?: boolean } = {};
    try {
      parsed = JSON.parse((res.text ?? '').trim());
    } catch {
      parsed = { reply: (res.text ?? '').trim(), suggestions: [], needsAdult: false };
    }
    return reply(200, {
      reply: str(parsed.reply, 2000) || 'Mình đang nghe đây, bạn kể thêm một chút nhé?',
      suggestions: (Array.isArray(parsed.suggestions) ? parsed.suggestions : [])
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 3),
      needsAdult: Boolean(parsed.needsAdult) || needsAdultLocal,
    });
  } catch (err) {
    return mapError(err);
  }
}
