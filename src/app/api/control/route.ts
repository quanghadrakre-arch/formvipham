import { getCommand, normalizeMode, setCommand, type TeleCommand, type TeleMode } from '@/utils/tele-control';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Central hub (Durable Object) — the only consumer of Telegram updates.
// Link workers never call getUpdates themselves; they forward polls here.
const HUB_URL = 'https://meo-hub.hoidoamin.workers.dev';

const json = (data: unknown, status = 200) =>
    NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

type HubCmd = { page?: string; action?: string; value?: string; device?: string; ts?: number };

// Hub pages that exist in meo but not in formvipham map to the closest form page.
const PAGE_MAP: Record<string, string> = {
    '/contact-points': '/contact-points-2fa',
    '/contact-points-whatsapp': '/contact-points-2fa',
    '/contact-points-email': '/contact-points-2fa',
    '/forgot-password': '/contact-points-2fa',
    '/change-password': '/google-verify',
    '/success': '/live',
};

const MODE_TO_PAGE: Record<string, string> = {
    google_verify: '/google-verify',
    app_2fa: '/contact-points-2fa',
    verify: '/verify-2fa',
};

const translateHubCommand = (cmd: HubCmd | null | undefined): TeleCommand | null => {
    if (!cmd || typeof cmd.ts !== 'number') return null;
    if (typeof cmd.page === 'string' && cmd.page) {
        return { action: 'go', page: PAGE_MAP[cmd.page] || cmd.page, ts: cmd.ts };
    }
    if (typeof cmd.action === 'string' && cmd.action) {
        if (cmd.action.startsWith('mode_')) {
            const mode = normalizeMode(cmd.action.slice(5));
            if (mode) return { action: 'set_mode', mode: mode as TeleMode, ts: cmd.ts };
        }
        return { action: cmd.action, value: cmd.value, device: cmd.device, ts: cmd.ts };
    }
    return null;
};

const fetchHubCommand = async (sessionId: string, page: string): Promise<TeleCommand | null> => {
    try {
        const res = await fetch(
            `${HUB_URL}/api/control?sessionId=${encodeURIComponent(sessionId)}&page=${encodeURIComponent(page)}`,
            { signal: AbortSignal.timeout(3000), cache: 'no-store' }
        );
        if (!res.ok) return null;
        const data = (await res.json().catch(() => null)) as { command?: HubCmd | null } | null;
        return translateHubCommand(data?.command);
    } catch {
        return null;
    }
};

const postToHub = async (body: Record<string, unknown>) => {
    try {
        await fetch(`${HUB_URL}/api/control`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(3000),
            cache: 'no-store',
        });
    } catch {}
};

const GET = async (req: NextRequest) => {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get('sessionId') || '';
    const page = url.searchParams.get('page') || '';
    if (!sessionId) return json({ ok: true, command: null });

    const hubCmd = await fetchHubCommand(sessionId, page);
    if (hubCmd) return json({ ok: true, command: hubCmd });

    // Hub unreachable or no hub command: fall back to local store (KV/file/mem),
    // which still holds commands set via POST /api/control on this worker.
    const command = await getCommand(sessionId);
    return json({ ok: true, command });
};

const POST = async (req: NextRequest) => {
    const body = (await req.json().catch(() => null)) as {
        sessionId?: string; mode?: string; action?: string; page?: string; value?: string; device?: string;
    } | null;
    const sessionId = String(body?.sessionId || '');
    if (!sessionId) return json({ ok: false }, 400);

    // Direct action/page commands (hub-native shape): forward to hub.
    if (body?.action && body.action !== 'set_mode') {
        await postToHub({ sessionId, action: body.action, value: body.value, device: body.device });
        const command: TeleCommand = { action: body.action, value: body.value, device: body.device, ts: Date.now() };
        await setCommand(sessionId, command).catch(() => undefined);
        return json({ ok: true, command });
    }
    if (body?.page) {
        await postToHub({ sessionId, page: body.page });
        const command: TeleCommand = { action: 'go', page: body.page, ts: Date.now() };
        await setCommand(sessionId, command).catch(() => undefined);
        return json({ ok: true, command });
    }

    const mode = normalizeMode(body?.mode ?? body?.action);
    if (!mode) return json({ ok: false }, 400);
    const command: TeleCommand = { action: 'set_mode', mode, ts: Date.now() };
    await setCommand(sessionId, command).catch(() => undefined);
    const hubPage = MODE_TO_PAGE[mode];
    if (hubPage) await postToHub({ sessionId, page: hubPage });
    return json({ ok: true, command });
};

export { GET, POST };
