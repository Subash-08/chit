import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, isValidId } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';
import { computeDueStatus } from '@/lib/date';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ paymentId: string }> },
) {
  const limited = enforceRouteRateLimit(req, 'collections-cancel', 15, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const { paymentId } = await context.params;
  if (!isValidId(paymentId)) {
    return NextResponse.json({ message: 'Payment not found.' }, { status: 404 });
  }
  const body = await req.json();
  const reason = String(body.reason || '').trim();
  if (reason.length < 5) {
    return NextResponse.json({ message: 'Please provide a clear reason (min 5 characters).' }, { status: 400 });
  }

  const store = getDemoStore();
  const payment = store.payments.find((p) => p._id === paymentId);
  if (!payment) return NextResponse.json({ message: 'Payment not found.' }, { status: 404 });
  if (payment.status === 'Cancelled') {
    return NextResponse.json({ message: 'This payment entry is already cancelled.' }, { status: 400 });
  }

  const now = new Date();
  for (const alloc of payment.allocations) {
    const due = store.dues.find((d) => d._id === alloc.dueId);
    if (due) {
      due.paidAmount = Math.max(0, due.paidAmount - alloc.amountApplied);
      due.status = computeDueStatus(due.amount, due.paidAmount, due.dueDate, now);
      if (due.paidAmount === 0) {
        due.lastPaidAt = null;
        due.lastPaymentMode = null;
      }
      due.updatedAt = now;
    }
  }

  payment.status = 'Cancelled';
  payment.cancelReason = reason;
  payment.cancelledBy = auth.user.userId;
  payment.cancelledAt = now;
  payment.updatedAt = now;

  await logAudit({
    actor: auth.user,
    action: 'PAYMENT_CANCELLED',
    entity: 'payment',
    entityId: payment._id,
    chitId: payment.chitId,
    summary: `Cancelled payment ${payment.receiptNo} (₹${payment.amount}). Reason: ${reason}`,
  });

  return NextResponse.json({ id: payment._id, status: 'Cancelled', cancelReason: reason });
}
