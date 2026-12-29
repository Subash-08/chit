import { getDemoStore, nextObjectId, type DemoAuditLog } from './demo-store';
import type { SessionUser } from './auth';

export async function logAudit(params: {
  actor: SessionUser | null;
  action: string;
  entity: string;
  entityId?: string;
  chitId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<DemoAuditLog> {
  const store = getDemoStore();
  const now = new Date();
  const entry: DemoAuditLog = {
    _id: nextObjectId(store),
    actorId: params.actor ? params.actor.userId : null,
    actorName: params.actor?.name || 'System',
    actorRole: params.actor?.role || 'system',
    action: params.action,
    entity: params.entity,
    entityId: params.entityId || '',
    chitId: params.chitId || null,
    summary: params.summary,
    metadata: params.metadata || {},
    createdAt: now,
    updatedAt: now,
  };
  store.auditLogs.push(entry);
  return entry;
}
