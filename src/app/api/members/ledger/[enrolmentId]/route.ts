import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAuth } from '@/lib/auth';
import { getDemoStore, isValidId } from '@/lib/demo-store';
import { maskAadhaar } from '@/lib/crypto';
import { computeDueStatus } from '@/lib/date';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ enrolmentId: string }> },
) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const { enrolmentId } = await context.params;

  if (!isValidId(enrolmentId)) {
    return NextResponse.json({ message: 'Enrolment not found.' }, { status: 404 });
  }
  const store = getDemoStore();
  const enrolment = store.enrolments.find((e) => e._id === enrolmentId);
  if (!enrolment) return NextResponse.json({ message: 'Enrolment not found.' }, { status: 404 });

  const access = await assertChitAccess(enrolment.chitId, auth.user);
  if ('error' in access) return access.error;

  const member = store.members.find((m) => m._id === enrolment.memberId);
  const chit = store.chits.find((c) => c._id === enrolment.chitId);
  if (!member || !chit) {
    return NextResponse.json({ message: 'Enrolment not found.' }, { status: 404 });
  }

  const userMap = new Map(store.users.map((u) => [u._id, u]));
  const dues = store.dues
    .filter((d) => d.enrolmentId === enrolment._id)
    .sort((a, b) => a.dueNo - b.dueNo);
  const payments = store.payments
    .filter((p) => p.enrolmentId === enrolment._id)
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());

  const mappedDues = dues.map((d) => ({
    id: d._id,
    dueNo: d.dueNo,
    dueDate: d.dueDate,
    amount: d.amount,
    paidAmount: d.paidAmount,
    balance: Math.max(0, d.amount - d.paidAmount),
    status: computeDueStatus(d.amount, d.paidAmount, d.dueDate),
    lastPaidAt: d.lastPaidAt,
    lastPaymentMode: d.lastPaymentMode,
  }));

  const totalScheduled = mappedDues.reduce((s, d) => s + d.amount, 0);
  const totalPaid = mappedDues.reduce((s, d) => s + d.paidAmount, 0);

  return NextResponse.json({
    enrolmentId: enrolment._id,
    ticketNo: enrolment.ticketNo,
    hasTakenPayout: enrolment.hasTakenPayout,
    payoutTakenAt: enrolment.payoutTakenAt,
    member: {
      id: member._id,
      name: member.name,
      mobile: member.mobile,
      nomineeName: member.nomineeName,
      nomineeMobile: member.nomineeMobile,
      aadhaarLast4: member.aadhaarLast4 || '',
      aadhaarMasked: maskAadhaar(member.aadhaarLast4),
      address: member.address || '',
    },
    chit: {
      id: chit._id,
      title: chit.title,
      type: chit.type,
      instalmentAmount: chit.instalmentAmount,
      duration: chit.duration,
      totalPerPerson: chit.totalPerPerson,
      collectByDay: chit.collectByDay,
    },
    summary: {
      totalScheduled,
      totalPaid,
      remainingTotal: Math.max(0, totalScheduled - totalPaid),
      pendingBalance: mappedDues
        .filter((d) => d.status === 'Overdue' || d.status === 'Pending' || d.status === 'Partial')
        .reduce((s, d) => s + d.balance, 0),
      paidDuesCount: mappedDues.filter((d) => d.status === 'Paid').length,
      totalDuesCount: mappedDues.length,
    },
    dues: mappedDues,
    payments: payments.map((p) => ({
      id: p._id,
      receiptNo: p.receiptNo,
      amount: p.amount,
      mode: p.mode,
      paidAt: p.paidAt,
      allocations: p.allocations,
      note: p.note,
      status: p.status,
      cancelReason: p.cancelReason,
      cancelledAt: p.cancelledAt,
      collectedBy: userMap.get(p.collectedBy)?.name || '',
      cancelledBy: p.cancelledBy ? userMap.get(p.cancelledBy)?.name || '' : '',
    })),
  });
}
