import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getDemoStore } from '@/lib/demo-store';
import { computeDueStatus, generateDueDates, getActiveDueNo } from '@/lib/date';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const user = auth.user;

  const store = getDemoStore();
  const userMap = new Map(store.users.map((u) => [u._id, u]));

  const chits = store.chits
    .filter((c) => c.status === 'Active' && (user.role === 'admin' || c.inChargeId === user.userId))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const chitIdSet = new Set(chits.map((c) => c._id));
  const enrolments = store.enrolments.filter((e) => chitIdSet.has(e.chitId));
  const dues = store.dues.filter((d) => chitIdSet.has(d.chitId));
  const activePayments = store.payments.filter((p) => chitIdSet.has(p.chitId) && p.status === 'Active');
  const payouts = store.payouts.filter((p) => chitIdSet.has(p.chitId));

  const overdueMemberSet = new Set<string>();
  let toCollectCurrent = 0;
  let collectedCurrent = 0;
  let pendingPaymentsCount = 0;
  let grandTotalChitValue = 0;
  let grandTotalCollected = 0;

  const chitCards = chits.map((c) => {
    const cId = c._id;
    const cEnrols = enrolments.filter((e) => e.chitId === cId);
    const cDues = dues.filter((d) => d.chitId === cId);
    const dueDates = generateDueDates(c.type, c.startDate, c.duration, c.collectByDay);
    const activeDueNo = getActiveDueNo(dueDates);
    const activeDues = cDues.filter((d) => d.dueNo === activeDueNo);
    const dueExpected = activeDues.reduce((s, d) => s + d.amount, 0);
    const dueCollected = activeDues.reduce((s, d) => s + d.paidAmount, 0);
    const duePaidCount = activeDues.filter((d) => d.paidAmount >= d.amount).length;
    const dueNotPaidCount = activeDues.filter((d) => d.paidAmount < d.amount).length;

    const chitOverdue = new Set<string>();
    for (const d of cDues) {
      const st = computeDueStatus(d.amount, d.paidAmount, d.dueDate);
      if (st === 'Overdue' || st === 'Pending' || st === 'Partial') {
        pendingPaymentsCount += 1;
      }
      if (st === 'Overdue' || (d.dueNo <= activeDueNo && st === 'Partial')) {
        overdueMemberSet.add(d.enrolmentId);
        chitOverdue.add(d.enrolmentId);
      }
    }

    const totalCollectedAllDues = cDues.reduce((s, d) => s + d.paidAmount, 0);
    const totalChitValue = c.totalPerPerson * cEnrols.length;

    toCollectCurrent += dueExpected;
    collectedCurrent += dueCollected;
    grandTotalChitValue += totalChitValue;
    grandTotalCollected += totalCollectedAllDues;

    return {
      id: cId,
      title: c.title,
      type: c.type,
      instalmentAmount: c.instalmentAmount,
      duration: c.duration,
      memberCount: cEnrols.length,
      totalPerPerson: c.totalPerPerson,
      totalChitValue,
      collectionPerDue: c.instalmentAmount * cEnrols.length,
      activeDueNo,
      dueExpected,
      dueCollected,
      duePending: Math.max(0, dueExpected - dueCollected),
      duePaidCount,
      dueNotPaidCount,
      overdueMembersCount: chitOverdue.size,
      totalCollectedAllDues,
      inChargeName: userMap.get(c.inChargeId)?.name || '',
    };
  });

  let totalCash = 0;
  let totalOnline = 0;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  let todayCash = 0;
  let todayOnline = 0;

  for (const p of activePayments) {
    const isToday = new Date(p.paidAt).getTime() >= todayStart.getTime();
    if (p.mode === 'Cash') {
      totalCash += p.amount;
      if (isToday) todayCash += p.amount;
    } else {
      totalOnline += p.amount;
      if (isToday) todayOnline += p.amount;
    }
  }

  const totalCommission = payouts.reduce((s, p) => s + (p.commissionAmount || 0), 0);
  const collectionRate =
    toCollectCurrent > 0 ? Math.round((collectedCurrent / toCollectCurrent) * 100) : 0;

  const uniqueMemberIds = new Set(enrolments.map((e) => e.memberId));

  return NextResponse.json({
    kpis: {
      toCollect: toCollectCurrent,
      collected: collectedCurrent,
      pending: Math.max(0, toCollectCurrent - collectedCurrent),
      overdueMembers: overdueMemberSet.size,
      pendingPaymentsCount,
      collectionRate,
      grandTotalChitValue,
      grandTotalCollected,
      totalChits: chits.length,
      totalMembers: uniqueMemberIds.size,
      totalSeats: enrolments.length,
      totalPayouts: payouts.length,
      totalCommission,
      totalCash,
      totalOnline,
      todayCash,
      todayOnline,
      todayTotal: todayCash + todayOnline,
    },
    chits: chitCards,
  });
}
