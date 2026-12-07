import { ALLOWED_ACTIONS, buildKeyboard, getCommand, normalizeMode, setCommand, TELE_MODE_LABELS, TELE_MODES, type TeleMode } from '@/utils/tele-control';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const getEnv = async (key: string) => {
    const p = (process.env[key] || '').trim();
    if (p) return p;
    try {
        const mod = await import('cloudflare:workers');
        const e = (mod as unknown as { env?: Record<string, unknown> }).env;
        const v = e?.[key];
        return typeof v === 'string' ? v.trim() : '';
    } catch {
        return '';
    }
};

const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
const tgApi = (token: string, method: string) => `https://api.telegram.org/bot${token}/${method}`;

async function tg(token: string, method: string, body: unknown) {
    const res = await fetch(tgApi(token, method), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    return res.json().catch(() => ({}));
}

const statusText = (mode: TeleMode, sessionId: string, ts: number) =>
    `🎛 FORMVIPHAM CONTROL\n\nSession: ${sessionId}\nTrạng thái: ${TELE_MODE_LABELS[mode]}\nLúc: ${new Date(ts || Date.now()).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`;

const POST = async (req: NextRequest) => {
    const token = await getEnv('TELEGRAM_BOT_TOKEN');
    if (!token) return json({ ok: false, error: 'Missing TELEGRAM_BOT_TOKEN' }, 500);

    const secret = await getEnv('TELEGRAM_WEBHOOK_SECRET');
    if (secret) {
        const got = req.headers.get('x-telegram-bot-api-secret-token') || '';
        if (got !== secret) return json({ ok: false, error: 'Unauthorized' }, 401);
    }

    let update: unknown;
    try {
        update = await req.json();
    } catch {
        return json({ ok: false, error: 'Bad JSON' }, 400);
    }

    const u = update as { message?: any; callback_query?: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const msg = u?.message;
    const cb = u?.callback_query;
    const chatId = String(cb?.message?.chat?.id ?? msg?.chat?.id ?? '');
    const fromId = String(cb?.from?.id ?? msg?.from?.id ?? '');
    if (!chatId) return json({ ok: true });

    const allowed = await getEnv('TELEGRAM_ALLOWED_CHAT_ID');
    if (allowed && chatId !== allowed && fromId !== allowed) {
        if (cb?.id) await tg(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Không được phép.', show_alert: true });
        return json({ ok: true });
    }

    const text = String(msg?.text || '').trim();
    if (text.startsWith('/start') || text.startsWith('/status')) {
        await tg(token, 'sendMessage', {
            chat_id: chatId,
            text: 'Gửi lệnh: /mode <auto|init|password|verify|final|off> <sessionId>\nHoặc bấm nút trên tin nhắn form (có session).'
        });
        return json({ ok: true });
    }

    if (text.startsWith('/mode')) {
        const parts = text.split(/\s+/);
        const mode = normalizeMode(parts[1]);
        const sessionId = String(parts[2] || '').trim();
        if (!mode || !sessionId) {
            await tg(token, 'sendMessage', { chat_id: chatId, text: `Dùng: /mode <${TELE_MODES.join('|')}> <sessionId>` });
            return json({ ok: true });
        }
        const command = { action: 'set_mode', mode, ts: Date.now() };
        await setCommand(sessionId, command);
        await tg(token, 'sendMessage', { chat_id: chatId, text: statusText(mode, sessionId, command.ts), reply_markup: buildKeyboard(sessionId, mode) });
        return json({ ok: true });
    }

    if (cb?.id) {
        const data = String(cb.data || '');
        const go = data.match(/^go:([^:]+):(.+)$/);
        if (go) {
            const sessionId = go[1];
            const page = go[2];
            if (!sessionId || !page) {
                await tg(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Lệnh không hợp lệ' });
                return json({ ok: true });
            }
            await setCommand(sessionId, { action: 'go', page, ts: Date.now() });
            await tg(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Đã chuyển: ' + page });
            return json({ ok: true });
        }
        const m = data.match(/^act:([^:]+):([a-z_]+)$/i);
        if (!m) {
            await tg(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Lệnh không hợp lệ' });
            return json({ ok: true });
        }
        const sessionId = m[1];
        const raw = String(m[2] || '').toLowerCase();
        const mode = normalizeMode(raw);
        if (sessionId && mode) {
            const command = { action: 'set_mode', mode, ts: Date.now() };
            await setCommand(sessionId, command);
            await tg(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: `Đã chuyển: ${TELE_MODE_LABELS[mode]}` });
            await tg(token, 'editMessageReplyMarkup', {
                chat_id: chatId,
                message_id: cb.message?.message_id,
                reply_markup: buildKeyboard(sessionId, mode)
            }).catch(() => null);
            return json({ ok: true });
        }
        if (sessionId && ALLOWED_ACTIONS.has(raw)) {
            await setCommand(sessionId, { action: raw, ts: Date.now() });
            await tg(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'OK: ' + raw });
            return json({ ok: true });
        }
        await tg(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Lệnh không hợp lệ' });
        return json({ ok: true });
    }

    return json({ ok: true });
};

export { POST };
