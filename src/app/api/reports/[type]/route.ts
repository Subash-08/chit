import { NextRequest, NextResponse } from 'next/server';
import { assertChitAccess, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore } from '@/lib/demo-store';
import { computeDueStatus, startOfDay } from '@/lib/date';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ type: string }> },
) {
  const limited = enforceRouteRateLimit(req, 'reports', 30, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const { type } = await context.params;

  const store = getDemoStore();
  const chitId = req.nextUrl.searchParams.get('chitId') || '';
  const from = req.nextUrl.searchParams.get('from') || '';
  const to = req.nextUrl.searchParams.get('to') || '';

  let chitIds: Set<string>;
  if (chitId) {
    const access = await assertChitAccess(chitId, auth.user);
    if ('error' in access) return access.error;
    chitIds = new Set([access.chit._id]);
  } else {
    chitIds = new Set(
      store.chits
        .filter((c) => auth.user.role === 'admin' || c.inChargeId === auth.user.userId)
        .map((c) => c._id),
    );
  }

  const fromTime = from ? startOfDay(from).getTime() : null;
  let toTime: number | null = null;
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    toTime = end.getTime();
  }
  const inRange = (d: Date | string) => {
    const t = new Date(d).getTime();
    if (fromTime !== null && t < fromTime) return false;
    if (toTime !== null && t > toTime) return false;
    return true;
  };
  const hasRange = fromTime !== null || toTime !== null;

  const chitMap = new Map(store.chits.map((c) => [c._id, c]));
  const memberMap = new Map(store.members.map((m) => [m._id, m]));
  const userMap = new Map(store.users.map((u) => [u._id, u]));

  if (type === 'paid') {
    const rows = store.payments
      .filter((p) => chitIds.has(p.chitId) && p.status === 'Active' && (!hasRange || inRange(p.paidAt)))
      .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());

    return NextResponse.json(
      rows.map((p) => ({
        receiptNo: p.receiptNo,
        chitTitle: chitMap.get(p.chitId)?.title || '',
        memberName: memberMap.get(p.memberId)?.name || '',
        memberMobile: memberMap.get(p.memberId)?.mobile || '',
        duesCleared: p.allocations.map((a) => `#${a.dueNo}`).join(', '),
        amount: p.amount,
        mode: p.mode,
        paidAt: p.paidAt,
        collectedBy: userMap.get(p.collectedBy)?.name || '',
      })),
    );
  }

  if (type === 'unpaid') {
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const todayEndMs = todayEnd.getTime();

    const rows = store.dues
      .filter((d) => {
        if (!chitIds.has(d.chitId) || d.paidAmount >= d.amount) return false;
        if (hasRange) return inRange(d.dueDate);
        return new Date(d.dueDate).getTime() <= todayEndMs;
      })
      .sort((a, b) => {
        const diff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        return diff !== 0 ? diff : a.dueNo - b.dueNo;
      });

    return NextResponse.json(
      rows.map((d) => ({
        enrolmentId: d.enrolmentId,
        chitTitle: chitMap.get(d.chitId)?.title || '',
        memberName: memberMap.get(d.memberId)?.name || '',
        memberMobile: memberMap.get(d.memberId)?.mobile || '',
        dueNo: d.dueNo,
        dueDate: d.dueDate,
        amount: d.amount,
        paidAmount: d.paidAmount,
        balance: Math.max(0, d.amount - d.paidAmount),
        status: computeDueStatus(d.amount, d.paidAmount, d.dueDate),
      })),
    );
  }

  if (type === 'daily-collection') {
    const rows = store.payments.filter(
      (p) => chitIds.has(p.chitId) && p.status === 'Active' && (!hasRange || inRange(p.paidAt)),
    );
    const map = new Map<string, { date: string; cash: number; upi: number; bank: number; total: number; count: number }>();
    for (const p of rows) {
      const ds = new Date(p.paidAt).toISOString().slice(0, 10);
      if (!map.has(ds)) map.set(ds, { date: ds, cash: 0, upi: 0, bank: 0, total: 0, count: 0 });
      const e = map.get(ds)!;
      if (p.mode === 'Cash') e.cash += p.amount;
      else if (p.mode === 'UPI') e.upi += p.amount;
      else e.bank += p.amount;
      e.total += p.amount;
      e.count += 1;
    }
    return NextResponse.json(Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date)));
  }

  if (type === 'payouts') {
    const rows = store.payouts
      .filter((p) => chitIds.has(p.chitId) && (!hasRange || inRange(p.paidAt)))
      .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());

    return NextResponse.json(
      rows.map((p) => ({
        turnNo: p.turnNo,
        chitTitle: chitMap.get(p.chitId)?.title || '',
        memberName: memberMap.get(p.memberId)?.name || '',
        memberMobile: memberMap.get(p.memberId)?.mobile || '',
        grossAmount: p.grossAmount,
        commissionPercent: p.commissionPercent,
        commissionAmount: p.commissionAmount,
        reductionAmount: p.reductionAmount,
        netPayoutAmount: p.netPayoutAmount,
        mode: p.mode,
        paidAt: p.paidAt,
        paidByName: userMap.get(p.paidBy)?.name || '',
      })),
    );
  }

  return NextResponse.json({ message: 'Unknown report type.' }, { status: 404 });
}
