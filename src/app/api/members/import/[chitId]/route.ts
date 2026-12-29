import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { assertChitAccess, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, nextObjectId } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';
import { encryptAadhaar, normalizeAadhaar } from '@/lib/crypto';
import { computeDueStatus, generateDueDates } from '@/lib/date';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ chitId: string }> },
) {
  const limited = enforceRouteRateLimit(req, 'members-import', 10, 10 * 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const { chitId } = await context.params;

  const access = await assertChitAccess(chitId, auth.user);
  if ('error' in access) return access.error;
  const chit = access.chit;

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ message: 'Please upload an Excel or CSV file.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheet = wb.SheetNames[0];
  if (!sheet) {
    return NextResponse.json({ message: 'Excel file has no sheets.' }, { status: 400 });
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[sheet], { defval: '' });

  const store = getDemoStore();
  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];
  const dueDates = generateDueDates(chit.type, chit.startDate, chit.duration, chit.collectByDay);
  const now = new Date();

  for (let i = 0; i < rows.length; i++) {
    const k: Record<string, string> = {};
    for (const [key, val] of Object.entries(rows[i])) {
      k[key.trim().toLowerCase().replace(/[^a-z0-9]/g, '')] = String(val ?? '').trim();
    }
    const name = k['name'] || k['customername'] || '';
    const mobile = (k['mobile'] || k['customermobile'] || '').replace(/\D/g, '').slice(-10);
    const nomineeName = k['nominee'] || k['nomineename'] || '';
    const nomineeMobile = (k['nomineemobile'] || k['nomineephone'] || '').replace(/\D/g, '').slice(-10);
    const aadhaar = normalizeAadhaar(k['aadhaar'] || k['aadhaarno'] || '');
    const address = k['address'] || '';

    if (!name || mobile.length !== 10 || !nomineeName || nomineeMobile.length !== 10) {
      errors.push(`Row ${i + 2}: missing/invalid name, 10-digit mobile, nominee name or nominee mobile`);
      skipped++;
      continue;
    }

    try {
      let member = store.members.find((m) => m.mobile === mobile);
      if (!member) {
        const { aadhaarEncrypted, aadhaarLast4 } = encryptAadhaar(aadhaar);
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
      }
      const existing = store.enrolments.find((e) => e.chitId === chit._id && e.memberId === member!._id);
      if (existing) {
        errors.push(`Row ${i + 2} (${name}): already enrolled in ${chit.title}`);
        skipped++;
        continue;
      }
      const maxTicket = store.enrolments
        .filter((e) => e.chitId === chit._id)
        .reduce((max, e) => Math.max(max, e.ticketNo), 0);
      const ticketNo = maxTicket + 1;

      const enrol = {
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
      store.enrolments.push(enrol);

      for (let idx = 0; idx < dueDates.length; idx++) {
        const d = dueDates[idx];
        store.dues.push({
          _id: nextObjectId(store),
          chitId: chit._id,
          enrolmentId: enrol._id,
          memberId: member._id,
          dueNo: idx + 1,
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
      imported++;
    } catch (err: any) {
      errors.push(`Row ${i + 2} (${name}): ${err?.message || 'failed'}`);
      skipped++;
    }
  }

  await logAudit({
    actor: auth.user,
    action: 'MEMBER_IMPORTED',
    entity: 'member',
    chitId: chit._id,
    summary: `Imported ${imported} members into ${chit.title} (${skipped} skipped)`,
  });

  return NextResponse.json({ imported, skipped, totalRows: rows.length, errors });
}
