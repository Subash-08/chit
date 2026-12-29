import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { getDemoStore } from '@/lib/demo-store';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('error' in auth) return auth.error;
  const adminErr = requireAdmin(auth.user);
  if (adminErr) return adminErr;

  const store = getDemoStore();
  const limit = Math.min(Number(req.nextUrl.searchParams.get('limit') || 100), 500);
  const chitMap = new Map(store.chits.map((c) => [c._id, { _id: c._id, title: c.title, type: c.type }]));

  const logs = [...store.auditLogs]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .map((l) => ({
      ...l,
      chitId: l.chitId ? chitMap.get(l.chitId) || null : null,
    }));

  return NextResponse.json(logs);
}
