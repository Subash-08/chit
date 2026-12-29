import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, isValidId } from '@/lib/demo-store';
import { computeDueStatus } from '@/lib/date';

export async function GET(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'chits-pnl', 30, 60_000);
  if (limited) return limited;

  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const user = auth.user;

  const store = getDemoStore();
  const userMap = new Map(store.users.map((u) => [u._id, u]));
  const chitIdParam = req.nextUrl.searchParams.get('chitId');

  const chits = store.chits
    .filter((c) => {
      if (user.role !== 'admin' && c.inChargeId !== user.userId) return false;
      if (chitIdParam && isValidId(chitIdParam) && c._id !== chitIdParam) return false;
      return true;
    })
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const items = chits.map((c) => {
    const id = c._id;
    const cEnrols = store.enrolments.filter((e) => e.chitId === id);
    const cDues = store.dues.filter((d) => d.chitId === id);
    const cPayments = store.payments.filter((p) => p.chitId === id);
    const cPayouts = store.payouts.filter((p) => p.chitId === id);

    const activePayments = cPayments.filter((p) => p.status === 'Active');
    const cancelledPayments = cPayments.filter((p) => p.status === 'Cancelled');

    const totalScheduled = cDues.reduce((s, d) => s + (d.amount || 0), 0);
    const totalCollected = cDues.reduce((s, d) => s + (d.paidAmount || 0), 0);
    const cashCollected = activePayments
      .filter((p) => p.mode === 'Cash')
      .reduce((s, p) => s + (p.amount || 0), 0);
    const onlineCollected = activePayments
      .filter((p) => p.mode !== 'Cash')
      .reduce((s, p) => s + (p.amount || 0), 0);
    const cancelledAmount = cancelledPayments.reduce((s, p) => s + (p.amount || 0), 0);

    let overdueReceivable = 0;
    let overdueCount = 0;
    for (const d of cDues) {
      const st = computeDueStatus(d.amount, d.paidAmount, d.dueDate);
      if (st === 'Overdue' || st === 'Pending' || st === 'Partial') {
        overdueReceivable += Math.max(0, d.amount - d.paidAmount);
        overdueCount += 1;
      }
    }
    const totalRemaining = Math.max(0, totalScheduled - totalCollected);

    const grossPayouts = cPayouts.reduce((s, p) => s + (p.grossAmount || 0), 0);
    const commissionEarned = cPayouts.reduce((s, p) => s + (p.commissionAmount || 0), 0);
    const reductionGiven = cPayouts.reduce((s, p) => s + (p.reductionAmount || 0), 0);
    const netPayoutsDisbursed = cPayouts.reduce((s, p) => s + (p.netPayoutAmount || 0), 0);

    const netCashPosition = totalCollected - netPayoutsDisbursed;
    const foremanProfit = commissionEarned - reductionGiven;

    return {
      chitId: id,
      title: c.title,
      type: c.type,
      inChargeName: userMap.get(c.inChargeId)?.name || '-',
      memberCount: cEnrols.length,
      payoutsCount: cPayouts.length,
      totalScheduled,
      totalCollected,
      cashCollected,
      onlineCollected,
      overdueReceivable,
      overdueCount,
      totalRemaining,
      grossPayouts,
      netPayoutsDisbursed,
      commissionEarned,
      reductionGiven,
      cancelledCount: cancelledPayments.length,
      cancelledAmount,
      netCashPosition,
      foremanProfit,
      status: netCashPosition >= 0 ? 'Profit' : 'Loss',
    };
  });

  const totals = {
    totalScheduled: items.reduce((s, x) => s + x.totalScheduled, 0),
    totalCollected: items.reduce((s, x) => s + x.totalCollected, 0),
    netPayoutsDisbursed: items.reduce((s, x) => s + x.netPayoutsDisbursed, 0),
    commissionEarned: items.reduce((s, x) => s + x.commissionEarned, 0),
    reductionGiven: items.reduce((s, x) => s + x.reductionGiven, 0),
    overdueReceivable: items.reduce((s, x) => s + x.overdueReceivable, 0),
    netCashPosition: items.reduce((s, x) => s + x.netCashPosition, 0),
    foremanProfit: items.reduce((s, x) => s + x.foremanProfit, 0),
  };

  return NextResponse.json({ items, totals });
}
