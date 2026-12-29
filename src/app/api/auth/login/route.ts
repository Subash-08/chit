import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDemoStore } from '@/lib/demo-store';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/session-token';
import { enforceRouteRateLimit } from '@/lib/security';
import { logAudit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  const limited = enforceRouteRateLimit(req, 'auth-login', 15, 15 * 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const mobile = String(body.mobile || '').replace(/\D/g, '');
    const password = String(body.password || '');

    if (!/^\d{10}$/.test(mobile)) {
      return NextResponse.json({ message: 'Mobile number must be exactly 10 digits.' }, { status: 400 });
    }
    if (password.length < 4) {
      return NextResponse.json({ message: 'Password is required.' }, { status: 400 });
    }

    const store = getDemoStore();
    const user = store.users.find((u) => u.mobile === mobile);
    if (!user || !user.isActive) {
      return NextResponse.json({ message: 'Invalid mobile number or password.' }, { status: 401 });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ message: 'Invalid mobile number or password.' }, { status: 401 });
    }

    const token = await signSessionToken({
      sub: user._id,
      mobile: user.mobile,
      role: user.role,
    });

    await logAudit({
      actor: { userId: user._id, name: user.name, mobile: user.mobile, role: user.role },
      action: 'LOGIN',
      entity: 'user',
      entityId: user._id,
      summary: `${user.name} (${user.role === 'admin' ? 'Admin' : 'In-charge'}) signed in`,
    });

    const isHttps =
      req.nextUrl.protocol === 'https:' ||
      req.headers.get('x-forwarded-proto')?.split(',')[0].trim() === 'https';

    const res = NextResponse.json({
      accessToken: token,
      user: { id: user._id, name: user.name, mobile: user.mobile, role: user.role },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch (err: any) {
    return NextResponse.json({ message: err?.message || 'Login failed.' }, { status: 500 });
  }
}
