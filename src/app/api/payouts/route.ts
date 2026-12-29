import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAdmin, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, nextObjectId } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;

  const store = getDemoStore();
  const chitId = req.nextUrl.searchParams.get('chitId');
  let allowedChitIds: Set<string>;

  if (chitId) {
    const access = await assertChitAccess(chitId, auth.user);
    if ('error' in access) return access.error;
    allowedChitIds = new Set([chitId]);
  } else if (auth.user.role !== 'admin') {
    allowedChitIds = new Set(store.chits.filter((c) => c.inChargeId === auth.user.userId).map((c) => c._id));
  } else {
    allowedChitIds = new Set(store.chits.map((c) => c._id));
  }

  const chitMap = new Map(store.chits.map((c) => [c._id, c]));
  const memberMap = new Map(store.members.map((m) => [m._id, m]));
  const userMap = new Map(store.users.map((u) => [u._id, u]));

  const payouts = store.payouts
    .filter((p) => allowedChitIds.has(p.chitId))
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());

  return NextResponse.json(
    payouts.map((p) => {
      const chit = chitMap.get(p.chitId);
      const member = memberMap.get(p.memberId);
      const paidBy = userMap.get(p.paidBy);
      return {
        id: p._id,
        chitId: p.chitId,
        chitTitle: chit?.title || '',
        chitType: chit?.type || '',
        memberId: p.memberId,
        memberName: member?.name || '',
        memberMobile: member?.mobile || '',
        turnNo: p.turnNo,
        grossAmount: p.grossAmount,
        commissionPercent: p.commissionPercent,
        commissionAmount: p.commissionAmount,
        reductionAmount: p.reductionAmount,
        netPayoutAmount: p.netPayoutAmount,
        mode: p.mode,
        paidAt: p.paidAt,
        paidByName: paidBy?.name || '',
        kulukkalDraw: p.kulukkalDraw,
        complianceWarning: p.complianceWarning,
        note: p.note,
      };
    }),
  );
}

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'payouts-confirm', 15, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const body = await req.json();
  const {
    chitId,
    enrolmentId,
    commissionPercent,
    reductionAmount = 0,
    mode,
    wasDrawn = false,
    candidateEnrolmentIds = [],
    note = '',
  } = body;

  const access = await assertChitAccess(String(chitId || ''), auth.user);
  if ('error' in access) return access.error;
  const chit = access.chit;

  const store = getDemoStore();
  const enrolment = store.enrolments.find((e) => e._id === String(enrolmentId) && e.chitId === chit._id);
  if (!enrolment) return NextResponse.json({ message: 'Enrolment not found.' }, { status: 404 });
  if (enrolment.hasTakenPayout) {
    return NextResponse.json({ message: 'This member has already taken their payout.' }, { status: 400 });
  }

  const member = store.members.find((m) => m._id === enrolment.memberId);
  const totalMembers = store.enrolments.filter((e) => e.chitId === chit._id).length;
  const turnNo = store.payouts.filter((p) => p.chitId === chit._id).length + 1;
  const grossAmount = chit.instalmentAmount * totalMembers;
  const commPct =
    commissionPercent !== undefined ? Number(commissionPercent) : chit.commissionPercent ?? 5;
  const commissionAmount = Math.round((grossAmount * commPct) / 100);
  const redAmt = Number(reductionAmount) || 0;
  const netPayoutAmount = Math.max(0, grossAmount - commissionAmount - redAmt);
  const complianceWarning = commPct > 7;
  const now = new Date();

  let candidates: { enrolmentId: string; memberId: string; name: string; mobile: string }[] = [];
  if (wasDrawn && Array.isArray(candidateEnrolmentIds) && candidateEnrolmentIds.length) {
    const idSet = new Set(candidateEnrolmentIds.map(String));
    candidates = store.enrolments
      .filter((e) => idSet.has(e._id))
      .map((e) => {
        const m = store.members.find((x) => x._id === e.memberId);
        return {
          enrolmentId: e._id,
          memberId: e.memberId,
          name: m?.name || '',
          mobile: m?.mobile || '',
        };
      });
  }

  const payout = {
    _id: nextObjectId(store),
    chitId: chit._id,
    enrolmentId: enrolment._id,
    memberId: enrolment.memberId,
    turnNo,
    grossAmount,
    commissionPercent: commPct,
    commissionAmount,
    reductionAmount: redAmt,
    netPayoutAmount,
    mode,
    paidAt: now,
    paidBy: auth.user.userId,
    kulukkalDraw: {
      wasDrawn: Boolean(wasDrawn),
      drawnAt: wasDrawn ? now : null,
      candidates,
      winnerMemberId: wasDrawn ? enrolment.memberId : null,
      winnerName: wasDrawn ? member?.name || '' : '',
    },
    complianceWarning,
    note: String(note || '').trim(),
    createdAt: now,
    updatedAt: now,
  };
  store.payouts.push(payout);

  enrolment.hasTakenPayout = true;
  enrolment.payoutTakenAt = now;
  enrolment.payoutId = payout._id;
  enrolment.updatedAt = now;

  await logAudit({
    actor: auth.user,
    action: 'PAYOUT_CONFIRMED',
    entity: 'payout',
    entityId: payout._id,
    chitId: chit._id,
    summary: `Payout #${turnNo} confirmed for ${member?.name || ''} in ${chit.title}: ₹${netPayoutAmount} (${mode})${complianceWarning ? ' [WARNING: Commission > 7%]' : ''}`,
  });

  return NextResponse.json({
    id: payout._id,
    turnNo,
    memberName: member?.name || '',
    netPayoutAmount,
    mode,
    complianceWarning,
  });
}
