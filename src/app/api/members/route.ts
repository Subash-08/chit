import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, isValidId, nextObjectId, type DemoMember } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';
import { encryptAadhaar, maskAadhaar, normalizeAadhaar } from '@/lib/crypto';
import { computeDueStatus, generateDueDates, getActiveDueNo } from '@/lib/date';

function formatMember(m: DemoMember) {
  return {
    id: m._id,
    name: m.name,
    mobile: m.mobile,
    nomineeName: m.nomineeName,
    nomineeMobile: m.nomineeMobile,
    aadhaarLast4: m.aadhaarLast4 || '',
    aadhaarMasked: maskAadhaar(m.aadhaarLast4),
    address: m.address || '',
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const user = auth.user;

  const store = getDemoStore();
  const chitId = req.nextUrl.searchParams.get('chitId') || '';
  const search = (req.nextUrl.searchParams.get('search') || '').trim().toLowerCase();

  let targetChitIds: Set<string> | null = null;
  if (chitId) {
    if (!isValidId(chitId)) {
      return NextResponse.json({ message: 'Chit not found.' }, { status: 404 });
    }
    const chit = store.chits.find((c) => c._id === chitId);
    if (!chit) return NextResponse.json({ message: 'Chit not found.' }, { status: 404 });
    if (user.role !== 'admin' && chit.inChargeId !== user.userId) {
      return NextResponse.json({ message: 'You can only access your assigned chit.' }, { status: 403 });
    }
    targetChitIds = new Set([chit._id]);
  } else if (user.role !== 'admin') {
    targetChitIds = new Set(store.chits.filter((c) => c.inChargeId === user.userId).map((c) => c._id));
  }

  const memberMap = new Map(store.members.map((m) => [m._id, m]));
  const chitMap = new Map(store.chits.map((c) => [c._id, c]));

  const enrolments = store.enrolments
    .filter((e) => !targetChitIds || targetChitIds.has(e.chitId))
    .sort((a, b) => a.ticketNo - b.ticketNo);

  const duesByEnrol = new Map<string, typeof store.dues>();
  for (const d of store.dues) {
    if (!duesByEnrol.has(d.enrolmentId)) duesByEnrol.set(d.enrolmentId, []);
    duesByEnrol.get(d.enrolmentId)!.push(d);
  }

  const rows = enrolments
    .filter((e) => {
      const m = memberMap.get(e.memberId);
      if (!m) return false;
      if (!search) return true;
      return m.name.toLowerCase().includes(search) || m.mobile.includes(search);
    })
    .map((e) => {
      const m = memberMap.get(e.memberId)!;
      const c = chitMap.get(e.chitId) || null;
      const eDues = (duesByEnrol.get(e._id) || []).sort((a, b) => a.dueNo - b.dueNo);
      const dueDates = c ? generateDueDates(c.type, c.startDate, c.duration, c.collectByDay) : [];
      const activeDueNo = getActiveDueNo(dueDates);
      const activeDue = eDues.find((d) => d.dueNo === activeDueNo);
      return {
        enrolmentId: e._id,
        ticketNo: e.ticketNo,
        hasTakenPayout: e.hasTakenPayout,
        payoutTakenAt: e.payoutTakenAt,
        member: formatMember(m),
        chit: c
          ? {
              id: c._id,
              title: c.title,
              type: c.type,
              duration: c.duration,
              instalmentAmount: c.instalmentAmount,
              totalPerPerson: c.totalPerPerson,
            }
          : null,
        paidCount: eDues.filter((d) => d.paidAmount >= d.amount).length,
        totalDues: eDues.length,
        totalPaid: eDues.reduce((s, d) => s + d.paidAmount, 0),
        activeDueNo,
        thisDueStatus: activeDue
          ? computeDueStatus(activeDue.amount, activeDue.paidAmount, activeDue.dueDate)
          : 'Upcoming',
      };
    });

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'members-create', 30, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const mobile = String(body.mobile || '').replace(/\D/g, '');
    const nomineeName = String(body.nomineeName || '').trim();
    const nomineeMobile = String(body.nomineeMobile || '').replace(/\D/g, '');
    const aadhaarRaw = normalizeAadhaar(body.aadhaar);
    const address = String(body.address || '').trim();
    const chitId = String(body.chitId || '');

    if (!name || mobile.length !== 10 || !nomineeName || nomineeMobile.length !== 10) {
      return NextResponse.json(
        { message: 'Name, 10-digit mobile, nominee name and 10-digit nominee mobile are required.' },
        { status: 400 },
      );
    }
    if (aadhaarRaw && aadhaarRaw.length !== 12) {
      return NextResponse.json({ message: 'Aadhaar must be 12 digits if provided.' }, { status: 400 });
    }

    const store = getDemoStore();
    const now = new Date();
    let member = store.members.find((m) => m.mobile === mobile);

    if (!member) {
      const { aadhaarEncrypted, aadhaarLast4 } = encryptAadhaar(aadhaarRaw);
      member = {
        _id: nextObjectId(store),
        name,
        mobile,
        nomineeName,
        nomineeMobile,
        aadhaarEncrypted,
        aadhaarLast4,
        address,
        createdAt: now,
        updatedAt: now,
      };
      store.members.push(member);
      await logAudit({
        actor: auth.user,
        action: 'MEMBER_CREATED',
        entity: 'member',
        entityId: member._id,
        summary: `Added member ${member.name} (${member.mobile})`,
      });
    } else if (!chitId) {
      return NextResponse.json({ message: 'A member with this mobile already exists.' }, { status: 409 });
    }

    let enrolmentId: string | null = null;
    if (chitId) {
      const chit = store.chits.find((c) => c._id === chitId);
      if (!chit) return NextResponse.json({ message: 'Chit not found.' }, { status: 404 });
      if (auth.user.role !== 'admin' && chit.inChargeId !== auth.user.userId) {
        return NextResponse.json({ message: 'You can only enrol members into your assigned chit.' }, { status: 403 });
      }
      const existing = store.enrolments.find((e) => e.chitId === chit._id && e.memberId === member!._id);
      if (existing) {
        return NextResponse.json({ message: `${member.name} is already enrolled in ${chit.title}.` }, { status: 409 });
      }
      const maxTicket = store.enrolments
        .filter((e) => e.chitId === chit._id)
        .reduce((max, e) => Math.max(max, e.ticketNo), 0);
      const ticketNo = maxTicket + 1;

      const enrolment = {
        _id: nextObjectId(store),
        chitId: chit._id,
        memberId: member._id,
        ticketNo,
        joinedAt: now,
        hasTakenPayout: false,
        payoutTakenAt: null,
        payoutId: null,
        status: 'Active' as const,
        createdAt: now,
        updatedAt: now,
      };
      store.enrolments.push(enrolment);
      enrolmentId = enrolment._id;

      const dueDates = generateDueDates(chit.type, chit.startDate, chit.duration, chit.collectByDay);
      for (let i = 0; i < dueDates.length; i++) {
        const d = dueDates[i];
        store.dues.push({
          _id: nextObjectId(store),
          chitId: chit._id,
          enrolmentId: enrolment._id,
          memberId: member._id,
          dueNo: i + 1,
          dueDate: d,
          amount: chit.instalmentAmount,
          paidAmount: 0,
          status: computeDueStatus(chit.instalmentAmount, 0, d),
          lastPaidAt: null,
          lastPaymentMode: null,
          createdAt: now,
          updatedAt: now,
        });
      }

      await logAudit({
        actor: auth.user,
        action: 'MEMBER_ENROLLED',
        entity: 'enrolment',
        entityId: enrolment._id,
        chitId: chit._id,
        summary: `Enrolled ${member.name} (#${ticketNo}) into ${chit.title} and generated ${dueDates.length} dues`,
      });
    }

    return NextResponse.json(
      { member: formatMember(member), enrolmentId },
      { status: 201 },
    );
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || 'Failed to add member.' }, { status: 500 });
  }
}
