import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAuth } from '@/lib/auth';
import { getDemoStore } from '@/lib/demo-store';
import { computeDueStatus, generateDueDates, getActiveDueNo } from '@/lib/date';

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

  const dueNoParam = Number(req.nextUrl.searchParams.get('dueNo') || 0);
  const statusFilter = req.nextUrl.searchParams.get('status') || 'all';
  const search = (req.nextUrl.searchParams.get('search') || '').trim().toLowerCase();

  const dueDates = generateDueDates(chit.type, chit.startDate, chit.duration, chit.collectByDay);
  const activeDueNo = getActiveDueNo(dueDates);
  const dueNo = dueNoParam >= 1 && dueNoParam <= chit.duration ? dueNoParam : activeDueNo;

  const store = getDemoStore();
  const memberMap = new Map(store.members.map((m) => [m._id, m]));
  const enrolMap = new Map(store.enrolments.map((e) => [e._id, e]));

  const dues = store.dues.filter((d) => d.chitId === chit._id && d.dueNo === dueNo);
  const latestPayments = store.payments
    .filter(
      (p) =>
        p.chitId === chit._id &&
        p.status === 'Active' &&
        p.allocations.some((a) => a.dueNo === dueNo),
    )
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());

  const receiptMap = new Map<string, (typeof latestPayments)[number]>();
  for (const p of latestPayments) {
    if (!receiptMap.has(p.enrolmentId)) receiptMap.set(p.enrolmentId, p);
  }

  const allRows = dues
    .map((d) => {
      const m = memberMap.get(d.memberId);
      const e = enrolMap.get(d.enrolmentId);
      const latest = receiptMap.get(d.enrolmentId);
      return {
        dueId: d._id,
        enrolmentId: e?._id || '',
        ticketNo: e?.ticketNo || 0,
        hasTakenPayout: e?.hasTakenPayout || false,
        memberId: m?._id || '',
        memberName: m?.name || 'Unknown',
        memberMobile: m?.mobile || '',
        dueNo: d.dueNo,
        dueDate: d.dueDate,
        amount: d.amount,
        paidAmount: d.paidAmount,
        balance: Math.max(0, d.amount - d.paidAmount),
        status: computeDueStatus(d.amount, d.paidAmount, d.dueDate),
        lastPaidAt: d.lastPaidAt,
        lastPaymentMode: d.lastPaymentMode,
        latestReceipt: latest
          ? {
              id: latest._id,
              receiptNo: latest.receiptNo,
              amount: latest.amount,
              mode: latest.mode,
              paidAt: latest.paidAt,
            }
          : null,
      };
    })
    .sort((a, b) => a.ticketNo - b.ticketNo);

  const paidCount = allRows.filter((r) => r.status === 'Paid').length;
  const partialCount = allRows.filter((r) => r.status === 'Partial').length;
  const notPaidCount = allRows.filter((r) => r.status !== 'Paid').length;
  const totalDue = allRows.reduce((s, r) => s + r.amount, 0);
  const totalCollected = allRows.reduce((s, r) => s + r.paidAmount, 0);

  const filtered = allRows.filter((r) => {
    if (statusFilter === 'paid' && r.status !== 'Paid') return false;
    if (statusFilter === 'not_paid' && r.status === 'Paid') return false;
    if (statusFilter === 'partial' && r.status !== 'Partial') return false;
    if (search) {
      return r.memberName.toLowerCase().includes(search) || r.memberMobile.includes(search);
    }
    return true;
  });

  return NextResponse.json({
    chit: {
      id: chit._id,
      title: chit.title,
      type: chit.type,
      duration: chit.duration,
      instalmentAmount: chit.instalmentAmount,
      inChargeName: chit.inChargeId?.name || '',
      activeDueNo,
    },
    dueNo,
    dueDate: dueDates[dueNo - 1] || chit.startDate,
    summary: {
      totalMembers: allRows.length,
      paidCount,
      partialCount,
      notPaidCount,
      totalDue,
      totalCollected,
      totalPending: Math.max(0, totalDue - totalCollected),
    },
    rows: filtered,
  });
}
