/**
 * exceptionsService — CRUD for exceptions + exception_actions tables
 */
import { supabase } from '@/services/supabase-client';
import type { Exception, ExceptionAction } from '@/types/types';

// ── mappers ───────────────────────────────────────────────────────────────────
function mapException(r: Record<string, unknown>): Exception {
  return {
    id:             r.id              as string,
    runId:          r.run_id          as string,
    transactionId:  (r.transaction_id as string) ?? '',
    title:          r.title           as string,
    description:    (r.description    as string) ?? '',
    severity:       r.severity        as Exception['severity'],
    status:         r.status          as Exception['status'],
    assigneeId:     (r.assignee_id    as string) ?? undefined,
    assigneeName:   (r.assignee_name  as string) ?? undefined,
    amount:         Number(r.amount),
    currency:       r.currency        as string,
    createdAt:      r.created_at      as string,
    updatedAt:      r.updated_at      as string,
    resolvedAt:     (r.resolved_at    as string) ?? undefined,
    tags:           (r.tags           as string[]) ?? [],
    aiSuggestion:   (r.ai_suggestion  as string) ?? undefined,
    attachments:    Number(r.attachments ?? 0),
  };
}

function mapAction(r: Record<string, unknown>): ExceptionAction {
  return {
    id:            r.id             as string,
    exceptionId:   r.exception_id   as string,
    runId:         r.run_id         as string,
    type:          r.type           as ExceptionAction['type'],
    status:        r.status         as ExceptionAction['status'],
    requestedBy:   r.requested_by   as string,
    requestedAt:   r.requested_at   as string,
    reviewedBy:    (r.reviewed_by   as string) ?? undefined,
    reviewedAt:    (r.reviewed_at   as string) ?? undefined,
    amount:        Number(r.amount),
    currency:      r.currency       as string,
    justification: r.justification  as string,
    notes:         (r.notes         as string) ?? undefined,
  };
}

// ── exceptions ────────────────────────────────────────────────────────────────
export async function getExceptions(filters?: {
  runId?: string;
  status?: string;
  severity?: string;
}): Promise<Exception[]> {
  let q = supabase
    .from('exceptions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (filters?.runId)   q = q.eq('run_id',  filters.runId);
  if (filters?.status)  q = q.eq('status',  filters.status);
  if (filters?.severity) q = q.eq('severity', filters.severity);

  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapException);
}

export async function getExceptionById(id: string): Promise<Exception | null> {
  const { data, error } = await supabase
    .from('exceptions')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapException(data) : null;
}

export async function updateException(
  id: string,
  patch: Partial<Pick<Exception, 'status' | 'assigneeId' | 'assigneeName'>>,
): Promise<void> {
  const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.status      !== undefined) dbPatch.status       = patch.status;
  if (patch.assigneeId  !== undefined) dbPatch.assignee_id  = patch.assigneeId;
  if (patch.assigneeName !== undefined) dbPatch.assignee_name = patch.assigneeName;
  const { error } = await supabase.from('exceptions').update(dbPatch).eq('id', id);
  if (error) throw error;
}

// ── exception_actions ─────────────────────────────────────────────────────────
export async function getExceptionActions(exceptionId?: string): Promise<ExceptionAction[]> {
  let q = supabase
    .from('exception_actions')
    .select('*')
    .order('requested_at', { ascending: false })
    .limit(100);
  if (exceptionId) q = q.eq('exception_id', exceptionId);
  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapAction);
}

export async function createExceptionAction(
  payload: Omit<ExceptionAction, 'id' | 'requestedAt'>,
): Promise<void> {
  const { error } = await supabase.from('exception_actions').insert({
    id:            `act-${Date.now()}`,
    exception_id:  payload.exceptionId,
    run_id:        payload.runId,
    type:          payload.type,
    status:        payload.status,
    requested_by:  payload.requestedBy,
    amount:        payload.amount,
    currency:      payload.currency,
    justification: payload.justification,
    notes:         payload.notes ?? null,
  });
  if (error) throw error;
}
