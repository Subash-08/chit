import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAdmin, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'payouts-kulukkal', 15, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const { chitId, enrolmentIds } = await req.json();
  if (!Array.isArray(enrolmentIds) || enrolmentIds.length < 2) {
    return NextResponse.json({ message: 'Select at least 2 members for kulukkal draw.' }, { status: 400 });
  }

  const access = await assertChitAccess(String(chitId || ''), auth.user);
  if ('error' in access) return access.error;
  const chit = access.chit;

  const store = getDemoStore();
  const idSet = new Set(enrolmentIds.map(String));
  const enrolments = store.enrolments.filter(
    (e) => idSet.has(e._id) && e.chitId === chit._id && !e.hasTakenPayout,
  );

  if (enrolments.length < 2) {
    return NextResponse.json({ message: 'Need at least 2 eligible members.' }, { status: 400 });
  }

  const memberMap = new Map(store.members.map((m) => [m._id, m]));
  const winnerIdx = crypto.randomInt(0, enrolments.length);
  const winner = enrolments[winnerIdx];
  const winnerMember = memberMap.get(winner.memberId);
  const drawnAt = new Date();
  const candidates = enrolments.map((e) => {
    const m = memberMap.get(e.memberId);
    return {
      enrolmentId: e._id,
      memberId: e.memberId,
      name: m?.name || '',
      mobile: m?.mobile || '',
    };
  });

  await logAudit({
    actor: auth.user,
    action: 'KULUKKAL_DRAWN',
    entity: 'payout',
    chitId: chit._id,
    summary: `Kulukkal draw for ${chit.title}: ${winnerMember?.name || ''} won among ${candidates.length} candidates (${candidates.map((c) => c.name).join(', ')})`,
  });

  return NextResponse.json({
    drawnAt,
    candidates,
    winner: {
      enrolmentId: winner._id,
      memberId: winner.memberId,
      name: winnerMember?.name || '',
      mobile: winnerMember?.mobile || '',
    },
  });
}
