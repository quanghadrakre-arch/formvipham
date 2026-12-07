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

const GET = async (req: NextRequest) => {
    const token = await getEnv('TELEGRAM_BOT_TOKEN');
    if (!token) return NextResponse.json({ ok: false, error: 'Missing TELEGRAM_BOT_TOKEN' }, { status: 500 });

    const url = new URL(req.url);
    const base = (await getEnv('PUBLIC_BASE_URL') || `${url.protocol}//${url.host}`).replace(/\/$/, '');
    const webhookUrl = `${base}/api/telegram/webhook`;
    const secret = await getEnv('TELEGRAM_WEBHOOK_SECRET');

    const body: Record<string, unknown> = {
        url: webhookUrl,
        allowed_updates: ['message', 'callback_query'],
        drop_pending_updates: true
    };
    if (secret) body.secret_token = secret;

    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ ok: res.ok, webhookUrl, telegram: data });
};

export { GET };
