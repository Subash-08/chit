import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;

  const store = getDemoStore();
  const chitIds = new Set(
    store.chits
      .filter((c) => auth.user.role === 'admin' || c.inChargeId === auth.user.userId)
      .map((c) => c._id),
  );

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();

  const payments = store.payments.filter(
    (p) => chitIds.has(p.chitId) && p.status === 'Active' && new Date(p.paidAt).getTime() >= todayMs,
  );
  const recentSettlements = [...store.auditLogs]
    .filter((l) => l.action === 'CASH_SETTLEMENT')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  const cashToday = payments.filter((p) => p.mode === 'Cash').reduce((s, p) => s + p.amount, 0);
  const onlineToday = payments.filter((p) => p.mode !== 'Cash').reduce((s, p) => s + p.amount, 0);

  return NextResponse.json({
    cashToday,
    onlineToday,
    receiptCount: payments.length,
    recentSettlements,
  });
}

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'settlement-save', 20, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const totalCounted = Number(body.totalCounted || 0);
  const expectedCash = Number(body.expectedCash || 0);
  const denominations = body.denominations || {};
  const note = String(body.note || '').trim();

  const diff = totalCounted - expectedCash;
  const log = await logAudit({
    actor: auth.user,
    action: 'CASH_SETTLEMENT',
    entity: 'settlement',
    summary: `Day closing settlement by ${auth.user.name}: Counted ₹${totalCounted.toLocaleString('en-IN')} (System cash ₹${expectedCash.toLocaleString('en-IN')}, Diff ${diff >= 0 ? '+' : ''}₹${diff.toLocaleString('en-IN')})${note ? ` — ${note}` : ''}`,
    metadata: { totalCounted, expectedCash, diff, denominations, note },
  });

  return NextResponse.json({ id: log._id, totalCounted, expectedCash, diff }, { status: 201 });
}
