import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, nextObjectId } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const store = getDemoStore();
  const users = [...store.users].sort((a, b) => {
    if (a.role !== b.role) return a.role.localeCompare(b.role);
    return a.name.localeCompare(b.name);
  });

  return NextResponse.json(
    users.map((u) => ({
      id: u._id,
      name: u.name,
      mobile: u.mobile,
      role: u.role,
      isActive: u.isActive,
      assignedChits: store.chits
        .filter((c) => c.inChargeId === u._id)
        .map((c) => ({ id: c._id, title: c.title, type: c.type })),
    })),
  );
}

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'users-create', 20, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const body = await req.json();
  const name = String(body.name || '').trim();
  const mobile = String(body.mobile || '').replace(/\D/g, '');
  const password = String(body.password || '');
  const role = body.role === 'admin' ? 'admin' : 'in_charge';

  if (!name || mobile.length !== 10 || password.length < 6) {
    return NextResponse.json({ message: 'Name, 10-digit mobile and password (min 6 chars) required.' }, { status: 400 });
  }

  const store = getDemoStore();
  const exists = store.users.find((u) => u.mobile === mobile);
  if (exists) {
    return NextResponse.json({ message: 'A user with this mobile already exists.' }, { status: 409 });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date();
  const created = {
    _id: nextObjectId(store),
    name,
    mobile,
    passwordHash,
    role: role as 'admin' | 'in_charge',
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
  store.users.push(created);

  await logAudit({
    actor: auth.user,
    action: 'USER_CREATED',
    entity: 'user',
    entityId: created._id,
    summary: `Created ${role === 'admin' ? 'Admin' : 'In-charge'} user ${name} (${mobile})`,
  });

  return NextResponse.json({ id: created._id, name, mobile, role, isActive: true }, { status: 201 });
}
