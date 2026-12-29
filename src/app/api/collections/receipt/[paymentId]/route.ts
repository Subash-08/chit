import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAuth } from '@/lib/auth';
import { getDemoStore, isValidId } from '@/lib/demo-store';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ paymentId: string }> },
) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const { paymentId } = await context.params;
  if (!isValidId(paymentId)) {
    return NextResponse.json({ message: 'Receipt not found.' }, { status: 404 });
  }

  const store = getDemoStore();
  const p = store.payments.find((x) => x._id === paymentId);
  if (!p) return NextResponse.json({ message: 'Receipt not found.' }, { status: 404 });

  const access = await assertChitAccess(p.chitId, auth.user);
  if ('error' in access) return access.error;

  const chit = store.chits.find((c) => c._id === p.chitId);
  const member = store.members.find((m) => m._id === p.memberId);
  const collector = store.users.find((u) => u._id === p.collectedBy);
  const canceller = p.cancelledBy ? store.users.find((u) => u._id === p.cancelledBy) : null;

  return NextResponse.json({
    id: p._id,
    receiptNo: p.receiptNo,
    chitTitle: chit?.title || '',
    chitType: chit?.type || '',
    memberName: member?.name || '',
    memberMobile: member?.mobile || '',
    amount: p.amount,
    mode: p.mode,
    paidAt: p.paidAt,
    allocations: p.allocations,
    note: p.note,
    status: p.status,
    cancelReason: p.cancelReason,
    cancelledAt: p.cancelledAt,
    collectedBy: collector?.name || '',
    cancelledBy: canceller?.name || '',
  });
}
