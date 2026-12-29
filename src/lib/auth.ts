import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getDemoStore, isValidId } from './demo-store';
import { SESSION_COOKIE_NAME, verifySessionToken } from './session-token';

export const AUTH_COOKIE = SESSION_COOKIE_NAME;

export interface SessionUser {
  userId: string;
  name: string;
  mobile: string;
  role: 'admin' | 'in_charge';
}

export async function getSessionUser(req?: NextRequest): Promise<SessionUser | null> {
  let token: string | undefined;
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else {
      token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    }
  } else {
    const store = await cookies();
    token = store.get(SESSION_COOKIE_NAME)?.value;
  }
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const store = getDemoStore();
  const user = store.users.find((u) => u._id === payload.sub);
  if (!user || !user.isActive) return null;
  return {
    userId: user._id,
    name: user.name,
    mobile: user.mobile,
    role: user.role,
  };
}

export async function requireAuth(req: NextRequest): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getSessionUser(req);
  if (!user) {
    return { error: NextResponse.json({ message: 'Please sign in to continue.' }, { status: 401 }) };
  }
  return { user };
}

export function requireAdmin(user: SessionUser): NextResponse | null {
  if (user.role !== 'admin') {
    return NextResponse.json({ message: 'Only Admin (owner) can perform this action.' }, { status: 403 });
  }
  return null;
}

export async function assertChitAccess(
  chitId: string,
  user: SessionUser,
): Promise<{ chit: any } | { error: NextResponse }> {
  if (!isValidId(chitId)) {
    return { error: NextResponse.json({ message: 'Chit not found.' }, { status: 404 }) };
  }
  const store = getDemoStore();
  const chit = store.chits.find((c) => c._id === chitId);
  if (!chit) {
    return { error: NextResponse.json({ message: 'Chit not found.' }, { status: 404 }) };
  }
  if (user.role !== 'admin' && chit.inChargeId !== user.userId) {
    return { error: NextResponse.json({ message: 'You can only access your assigned chit.' }, { status: 403 }) };
  }
  const inCharge = store.users.find((u) => u._id === chit.inChargeId);
  return {
    chit: {
      ...chit,
      inChargeId: inCharge ? { _id: inCharge._id, name: inCharge.name, mobile: inCharge.mobile } : chit.inChargeId,
    },
  };
}
