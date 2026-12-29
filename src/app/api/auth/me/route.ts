import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  return NextResponse.json({
    id: auth.user.userId,
    name: auth.user.name,
    mobile: auth.user.mobile,
    role: auth.user.role,
  });
}
