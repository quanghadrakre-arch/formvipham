import { getCommand } from '@/utils/tele-control';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GET = async (req: NextRequest) => {
    const sessionId = new URL(req.url).searchParams.get('sessionId') || '';
    const command = sessionId ? await getCommand(sessionId) : null;
    return NextResponse.json({ ok: true, command }, { headers: { 'Cache-Control': 'no-store' } });
};

export { GET };
