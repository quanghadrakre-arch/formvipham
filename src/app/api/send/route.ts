import { buildKeyboard, getLastMessageId, setLastMessageId } from '@/utils/tele-control';
import { NextRequest, NextResponse } from 'next/server';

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

const POST = async (req: NextRequest) => {
    try {
        const body = await req.json();
        const { message, message_id, sessionId, reply_markup: clientMarkup } = body as { message?: string; message_id?: number; sessionId?: string; reply_markup?: unknown };

        if (!message) {
            return NextResponse.json({ success: false }, { status: 400 });
        }

        // Hub bot/group: panels are answered by the central meo-hub webhook,
        // so data messages must be sent by the hub bot into the hub group.
        const TOKEN = (await getEnv('TELEGRAM_BOT_TOKEN')) || '8695481422:AAGF6Scr6YnozvYiyrRCyrlDZsSOG5sfhuw';
        const CHAT_ID = (await getEnv('TELEGRAM_CHAT_ID')) || '-5311029097';

        if (!TOKEN || !CHAT_ID) {
            return NextResponse.json({ success: false, message: 'Missing TOKEN or CHAT_ID in config' }, { status: 500 });
        }

        const sid = typeof sessionId === 'string' ? sessionId.trim() : '';
        const reply_markup = (clientMarkup && typeof clientMarkup === 'object') ? clientMarkup : (sid ? buildKeyboard(sid) : undefined);

        // When a new info message comes in for a session, delete old telegram message and send a fresh one.
        if (sid) {
            const oldId = await getLastMessageId(sid);
            if (oldId) {
                await fetch(`https://api.telegram.org/bot${TOKEN}/deleteMessage`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chat_id: CHAT_ID, message_id: oldId })
                }).catch(() => null);
            }
        } else if (message_id) {
            // legacy edit behavior when no sessionId
            const url = `https://api.telegram.org/bot${TOKEN}/editMessageText`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: CHAT_ID,
                    message_id,
                    text: message,
                    parse_mode: 'HTML',
                    ...(reply_markup ? { reply_markup } : {})
                })
            });
            const data = await response.json().catch(() => ({}));
            return NextResponse.json({ success: response.ok, message_id: data?.result?.message_id ?? message_id ?? null });
        }

        const response = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: CHAT_ID,
                text: message,
                parse_mode: 'HTML',
                ...(reply_markup ? { reply_markup } : {})
            })
        });

        const data = await response.json().catch(() => ({}));
        const newId = data?.result?.message_id ?? null;
        if (sid && typeof newId === 'number') {
            await setLastMessageId(sid, newId);
        }

        return NextResponse.json({
            success: response.ok,
            message_id: newId
        });
    } catch {
        return NextResponse.json({ success: false }, { status: 500 });
    }
};

export { POST };
