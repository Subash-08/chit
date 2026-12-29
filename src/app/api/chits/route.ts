import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, nextObjectId } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';
import { computeEndDate, generateDueDates, getActiveDueNo } from '@/lib/date';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const user = auth.user;

  const store = getDemoStore();
  const type = req.nextUrl.searchParams.get('type');
  const userMap = new Map(store.users.map((u) => [u._id, u]));

  const chits = store.chits
    .filter((c) => {
      if (user.role !== 'admin' && c.inChargeId !== user.userId) return false;
      if (type && ['Daily', 'Weekly', 'Monthly'].includes(type)) return c.type === type;
      if (type === 'Completed') return c.status === 'Completed';
      if (type === 'Active') return c.status === 'Active';
      return true;
    })
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return NextResponse.json(
    chits.map((c) => {
      const cEnrols = store.enrolments.filter((e) => e.chitId === c._id);
      const cDues = store.dues.filter((d) => d.chitId === c._id);
      const memberCount = cEnrols.length;
      const takenCount = cEnrols.filter((e) => e.hasTakenPayout).length;
      const totalCollected = cDues.reduce((s, d) => s + d.paidAmount, 0);
      const totalScheduled = cDues.reduce((s, d) => s + d.amount, 0);
      const dueDates = generateDueDates(c.type, c.startDate, c.duration, c.collectByDay);
      const activeDueNo = getActiveDueNo(dueDates);
      const ic = userMap.get(c.inChargeId);

      return {
        id: c._id,
        title: c.title,
        type: c.type,
        instalmentAmount: c.instalmentAmount,
        duration: c.duration,
        cycleCount: c.cycleCount,
        startDate: c.startDate,
        endDate: c.endDate,
        collectByDay: c.collectByDay,
        totalPerPerson: c.totalPerPerson,
        commissionPercent: c.commissionPercent ?? 5,
        collectionPerDue: c.instalmentAmount * memberCount,
        totalChitValue: c.totalPerPerson * memberCount,
        memberCount,
        takenCount,
        totalCollected,
        totalScheduled,
        activeDueNo,
        firstDueDate: dueDates[0] || c.startDate,
        lastDueDate: dueDates[dueDates.length - 1] || c.endDate,
        inCharge: ic ? { id: ic._id, name: ic.name, mobile: ic.mobile } : null,
        status: c.status,
        notes: c.notes,
      };
    }),
  );
}

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'chits-create', 20, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const type = body.type as 'Daily' | 'Weekly' | 'Monthly';
    const instalmentAmount = Number(body.instalmentAmount);
    const duration = Number(body.duration);
    const startDate = String(body.startDate || '');
    const inChargeId = String(body.inChargeId || '');
    const commissionPercent = body.commissionPercent !== undefined ? Number(body.commissionPercent) : 5;
    const collectByDay = type === 'Monthly' ? Number(body.collectByDay || new Date(startDate).getDate()) : null;

    if (!title || !['Daily', 'Weekly', 'Monthly'].includes(type) || instalmentAmount < 100 || duration < 1 || !startDate || !inChargeId) {
      return NextResponse.json({ message: 'Please fill all required chit fields.' }, { status: 400 });
    }
    if (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 100) {
      return NextResponse.json({ message: 'Commission % must be between 0 and 100.' }, { status: 400 });
    }

    const store = getDemoStore();
    const inCharge = store.users.find((u) => u._id === inChargeId);
    if (!inCharge) {
      return NextResponse.json({ message: 'Selected in-charge user not found.' }, { status: 404 });
    }

    const endDate = computeEndDate(type, startDate, duration, collectByDay);
    const totalPerPerson = instalmentAmount * duration;
    const now = new Date();

    const created = {
      _id: nextObjectId(store),
      title,
      type,
      instalmentAmount,
      duration,
      cycleCount: duration,
      startDate: new Date(startDate),
      endDate,
      collectByDay,
      inChargeId: inCharge._id,
      totalPerPerson,
      commissionPercent,
      status: 'Active' as const,
      notes: String(body.notes || '').trim(),
      createdAt: now,
      updatedAt: now,
    };
    store.chits.push(created);

    await logAudit({
      actor: auth.user,
      action: 'CHIT_CREATED',
      entity: 'chit',
      entityId: created._id,
      chitId: created._id,
      summary: `Created ${type} chit "${title}" (₹${instalmentAmount} × ${duration}, in-charge: ${inCharge.name})`,
    });

    return NextResponse.json(
      {
        id: created._id,
        title: created.title,
        type: created.type,
        instalmentAmount: created.instalmentAmount,
        duration: created.duration,
        totalPerPerson: created.totalPerPerson,
        startDate: created.startDate,
        endDate: created.endDate,
      },
      { status: 201 },
    );
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || 'Failed to create chit.' }, { status: 500 });
  }
}
