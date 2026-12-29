import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { enforceRouteRateLimit } from '@/lib/security';
import { getDemoStore, isValidId } from '@/lib/demo-store';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRouteRateLimit(req, 'users-update', 20, 60_000);
  if (limited) return limited;
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const { id } = await context.params;
  if (!isValidId(id)) {
    return NextResponse.json({ message: 'User not found.' }, { status: 404 });
  }

  const body = await req.json();
  const store = getDemoStore();
  const user = store.users.find((u) => u._id === id);
  if (!user) return NextResponse.json({ message: 'User not found.' }, { status: 404 });

  if (body.name !== undefined) user.name = String(body.name).trim();
  if (body.role === 'admin' || body.role === 'in_charge') user.role = body.role;
  if (body.isActive !== undefined) user.isActive = Boolean(body.isActive);
  if (body.password) user.passwordHash = await bcrypt.hash(String(body.password), 10);
  user.updatedAt = new Date();

  await logAudit({
    actor: auth.user,
    action: 'USER_UPDATED',
    entity: 'user',
    entityId: user._id,
    summary: `Updated user ${user.name} (${user.isActive ? 'active' : 'disabled'})`,
  });

  return NextResponse.json({
    id: user._id,
    name: user.name,
    mobile: user.mobile,
    role: user.role,
    isActive: user.isActive,
  });
}
