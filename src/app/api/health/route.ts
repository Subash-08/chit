import { NextResponse } from 'next/server';
import { getDemoStore } from '@/lib/demo-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const started = Date.now();
  const store = getDemoStore();
  return NextResponse.json(
    {
      status: 'ok',
      database: 'demo',
      mode: 'in-memory',
      counts: {
        users: store.users.length,
        chits: store.chits.length,
        enrolments: store.enrolments.length,
      },
      latencyMs: Date.now() - started,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
