import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, isValidId, nextObjectId } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';
import { computeDueStatus } from '@/lib/date';

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'collections-pay', 30, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const enrolmentId = String(body.enrolmentId || '');
    const amount = Number(body.amount);
    const mode = body.mode as 'Cash' | 'UPI' | 'Bank';
    const note = String(body.note || '').trim();

    if (!isValidId(enrolmentId) || !Number.isFinite(amount) || amount <= 0 || !['Cash', 'UPI', 'Bank'].includes(mode)) {
      return NextResponse.json({ message: 'Valid enrolment, amount > 0, and payment mode are required.' }, { status: 400 });
    }

    const store = getDemoStore();
    const enrolment = store.enrolments.find((e) => e._id === enrolmentId);
    if (!enrolment) return NextResponse.json({ message: 'Enrolment not found.' }, { status: 404 });

    const access = await assertChitAccess(enrolment.chitId, auth.user);
    if ('error' in access) return access.error;
    const chit = access.chit;

    const member = store.members.find((m) => m._id === enrolment.memberId);
    const unpaidDues = store.dues
      .filter((d) => d.enrolmentId === enrolment._id && d.paidAmount < d.amount)
      .sort((a, b) => a.dueNo - b.dueNo);

    if (unpaidDues.length === 0) {
      return NextResponse.json({ message: 'All dues for this member are already paid in full.' }, { status: 400 });
    }

    const totalRemaining = unpaidDues.reduce((s, d) => s + (d.amount - d.paidAmount), 0);
    if (amount > totalRemaining) {
      return NextResponse.json(
        { message: `Amount ₹${amount} exceeds total remaining balance ₹${totalRemaining}.` },
        { status: 400 },
      );
    }

    let remaining = amount;
    const now = new Date();
    const allocations: { dueId: string; dueNo: number; amountApplied: number }[] = [];

    for (const due of unpaidDues) {
      if (remaining <= 0) break;
      const apply = Math.min(due.amount - due.paidAmount, remaining);
      due.paidAmount += apply;
      due.status = computeDueStatus(due.amount, due.paidAmount, due.dueDate, now);
      due.lastPaidAt = now;
      due.lastPaymentMode = mode;
      due.updatedAt = now;
      allocations.push({ dueId: due._id, dueNo: due.dueNo, amountApplied: apply });
      remaining -= apply;
    }

    const count = store.payments.length;
    const receiptNo = `RCP-${now.getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const payment = {
      _id: nextObjectId(store),
      receiptNo,
      chitId: chit._id,
      enrolmentId: enrolment._id,
      memberId: enrolment.memberId,
      amount,
      mode,
      paidAt: now,
      allocations,
      collectedBy: auth.user.userId,
      note,
      status: 'Active' as const,
      cancelReason: '',
      cancelledBy: null,
      cancelledAt: null,
      createdAt: now,
      updatedAt: now,
    };
    store.payments.push(payment);

    await logAudit({
      actor: auth.user,
      action: 'PAYMENT_COLLECTED',
      entity: 'payment',
      entityId: payment._id,
      chitId: chit._id,
      summary: `Collected ₹${amount} (${mode}) from ${member?.name || 'member'} for ${chit.title} — ${receiptNo}`,
      metadata: { receiptNo, amount, mode, allocations },
    });

    return NextResponse.json(
      {
        id: payment._id,
        receiptNo,
        chitTitle: chit.title,
        memberName: member?.name || '',
        memberMobile: member?.mobile || '',
        amount,
        mode,
        paidAt: now,
        allocations,
        collectedBy: auth.user.name,
        note,
        status: 'Active',
      },
      { status: 201 },
    );
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || 'Failed to record payment.' }, { status: 500 });
  }
}
