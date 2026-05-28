/**
 * auditService — queries for audit_events table
 */
import { supabase } from '@/services/supabase-client';
import type { AuditEvent } from '@/types/types';

function mapAuditEvent(r: Record<string, unknown>): AuditEvent {
  return {
    id:           r.id           as string,
    timestamp:    r.timestamp    as string,
    userId:       r.user_id      as string,
    userName:     r.user_name    as string,
    action:       r.action       as string,
    resource:     r.resource     as string,
    resourceId:   (r.resource_id as string) ?? undefined,
    severity:     r.severity     as AuditEvent['severity'],
    details:      (r.details     as string) ?? undefined,
    ip:           (r.ip          as string) ?? undefined,
    entityType:   (r.entity_type as string) ?? undefined,
    entityId:     (r.entity_id   as string) ?? undefined,
    ipAddress:    (r.ip          as string) ?? undefined,
  };
}

export async function getAuditEvents(filters?: {
  userId?: string;
  severity?: string;
  from?: string;
  to?: string;
  limit?: number;
}): Promise<AuditEvent[]> {
  let q = supabase
    .from('audit_events')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(filters?.limit ?? 100);

  if (filters?.userId)   q = q.eq('user_id',  filters.userId);
  if (filters?.severity) q = q.eq('severity', filters.severity);
  if (filters?.from)     q = q.gte('timestamp', filters.from);
  if (filters?.to)       q = q.lte('timestamp', filters.to);

  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapAuditEvent);
}
