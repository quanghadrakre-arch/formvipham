import { getCommand, normalizeMode, pullTelegramUpdates, setCommand } from '@/utils/tele-control';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const json = (data: unknown, status = 200) =>
    NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

const GET = async (req: NextRequest) => {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get('sessionId') || '';
    await pullTelegramUpdates().catch(() => undefined);
    if (!sessionId) return json({ ok: true, command: null });
    const command = await getCommand(sessionId);
    return json({ ok: true, command });
};

const POST = async (req: NextRequest) => {
    const body = (await req.json().catch(() => null)) as { sessionId?: string; mode?: string; action?: string } | null;
    const sessionId = String(body?.sessionId || '');
    const mode = normalizeMode(body?.mode ?? body?.action);
    if (!sessionId || !mode) return json({ ok: false }, 400);
    const command = { action: 'set_mode', mode, ts: Date.now() };
    await setCommand(sessionId, command);
    return json({ ok: true, command });
};

export { GET, POST };
