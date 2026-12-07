import { normalizeMode, setCommand } from '@/utils/tele-control';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const POST = async (req: NextRequest) => {
    let body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ ok: false, error: 'Bad JSON' }, { status: 400 });
    }

    const sessionId = String(body?.sessionId || '');
    const mode = normalizeMode(body?.mode ?? body?.action);
    if (!sessionId || !mode) return NextResponse.json({ ok: false, error: 'Missing sessionId/mode' }, { status: 400 });

    const command = { action: 'set_mode', mode, ts: Date.now() };
    await setCommand(sessionId, command);
    return NextResponse.json({ ok: true, command });
};

export { POST };
