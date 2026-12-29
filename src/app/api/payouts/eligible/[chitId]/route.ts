import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAuth } from '@/lib/auth';
import { getDemoStore } from '@/lib/demo-store';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ chitId: string }> },
) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const { chitId } = await context.params;

  const access = await assertChitAccess(chitId, auth.user);
  if ('error' in access) return access.error;
  const chit = access.chit;

  const store = getDemoStore();
  const memberMap = new Map(store.members.map((m) => [m._id, m]));
  const enrolments = store.enrolments
    .filter((e) => e.chitId === chit._id)
    .sort((a, b) => a.ticketNo - b.ticketNo);

  return NextResponse.json({
    chitId: chit._id,
    title: chit.title,
    instalmentAmount: chit.instalmentAmount,
    commissionPercent: chit.commissionPercent ?? 5,
    memberCount: enrolments.length,
    grossPoolAmount: chit.instalmentAmount * enrolments.length,
    eligible: enrolments
      .filter((e) => !e.hasTakenPayout)
      .map((e) => {
        const m = memberMap.get(e.memberId);
        return {
          enrolmentId: e._id,
          ticketNo: e.ticketNo,
          memberId: e.memberId,
          name: m?.name || '',
          mobile: m?.mobile || '',
        };
      }),
    taken: enrolments
      .filter((e) => e.hasTakenPayout)
      .map((e) => {
        const m = memberMap.get(e.memberId);
        return {
          enrolmentId: e._id,
          ticketNo: e.ticketNo,
          memberId: e.memberId,
          name: m?.name || '',
          mobile: m?.mobile || '',
          payoutTakenAt: e.payoutTakenAt,
        };
      }),
  });
}
