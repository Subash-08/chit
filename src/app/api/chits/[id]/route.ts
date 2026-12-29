import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAdmin, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const { id } = await context.params;
  const access = await assertChitAccess(id, auth.user);
  if ('error' in access) return access.error;
  return NextResponse.json(access.chit);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRouteRateLimit(req, 'chits-update', 20, 60_000);
  if (limited) return limited;

  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const { id } = await context.params;
  const access = await assertChitAccess(id, auth.user);
  if ('error' in access) return access.error;

  const body = await req.json();
  const store = getDemoStore();
  const chit = store.chits.find((c) => c._id === id);
  if (!chit) return NextResponse.json({ message: 'Chit not found.' }, { status: 404 });

  const changes: string[] = [];

  if (body.commissionPercent !== undefined) {
    const nextComm = Number(body.commissionPercent);
    if (!Number.isFinite(nextComm) || nextComm < 0 || nextComm > 100) {
      return NextResponse.json({ message: 'Commission % must be between 0 and 100.' }, { status: 400 });
    }
    const prev = chit.commissionPercent ?? 5;
    chit.commissionPercent = nextComm;
    changes.push(`commission ${prev}% → ${nextComm}%${nextComm > 7 ? ' [WARNING: > 7%]' : ''}`);
  }

  if (body.status === 'Active' || body.status === 'Completed') {
    chit.status = body.status;
    for (const e of store.enrolments) {
      if (e.chitId === chit._id) {
        e.status = body.status;
        e.updatedAt = new Date();
      }
    }
    changes.push(`status → ${body.status}`);
  }
  if (body.title !== undefined) {
    chit.title = String(body.title).trim();
    changes.push(`title → "${chit.title}"`);
  }
  if (body.notes !== undefined) chit.notes = String(body.notes).trim();
  chit.updatedAt = new Date();

  const unpaidCount = store.dues.filter((d) => d.chitId === chit._id && d.paidAmount < d.amount).length;
  const pendingPayouts = store.enrolments.filter((e) => e.chitId === chit._id && !e.hasTakenPayout).length;

  const action =
    body.status === 'Completed'
      ? 'CHIT_COMPLETED'
      : body.status === 'Active'
      ? 'CHIT_REOPENED'
      : 'CHIT_COMMISSION_UPDATED';

  await logAudit({
    actor: auth.user,
    action,
    entity: 'chit',
    entityId: chit._id,
    chitId: chit._id,
    summary: `Updated chit "${chit.title}": ${changes.join(', ') || 'notes updated'}${
      body.status === 'Completed' ? ` (${unpaidCount} unpaid dues, ${pendingPayouts} pending payouts)` : ''
    }`,
  });

  return NextResponse.json({
    id: chit._id,
    title: chit.title,
    status: chit.status,
    commissionPercent: chit.commissionPercent ?? 5,
    unpaidCount,
    pendingPayouts,
  });
}
