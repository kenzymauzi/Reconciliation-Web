/**
 * runsService — CRUD for recon_runs table
 * All queries map 1-to-1 with the ReconciliationRun domain type.
 */
import { supabase } from '@/services/supabase-client';
import type { ReconciliationRun } from '@/types/types';

// ── helpers ───────────────────────────────────────────────────────────────────
// Convert snake_case DB row → camelCase domain type
function mapRun(r: Record<string, unknown>): ReconciliationRun {
  return {
    id:                 r.id                  as string,
    name:               r.name                as string,
    status:             r.status              as ReconciliationRun['status'],
    type:               r.type                as ReconciliationRun['type'],
    matchRate:          Number(r.match_rate),
    totalTransactions:  Number(r.total_transactions),
    matched:            Number(r.matched),
    unmatched:          Number(r.unmatched),
    exceptions:         Number(r.exceptions),
    suspense:           Number(r.suspense),
    variance:           Number(r.variance),
    currency:           r.currency            as string,
    sourceA:            r.source_a            as string,
    sourceB:            r.source_b            as string,
    strategy:           r.strategy            as string,
    progress:           Number(r.progress),
    tags:               (r.tags as string[]) ?? [],
    createdBy:          r.created_by          as string,
    createdAt:          r.created_at          as string,
    completedAt:        (r.completed_at as string) ?? undefined,
  };
}

// ── queries ───────────────────────────────────────────────────────────────────
export async function getRuns(): Promise<ReconciliationRun[]> {
  const { data, error } = await supabase
    .from('recon_runs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapRun);
}

export async function getRunById(id: string): Promise<ReconciliationRun | null> {
  const { data, error } = await supabase
    .from('recon_runs')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRun(data) : null;
}

export async function createRun(
  payload: Omit<ReconciliationRun, 'id' | 'createdAt' | 'completedAt'>
): Promise<void> {
  const { error } = await supabase.from('recon_runs').insert({
    id:                 `run-${Date.now()}`,
    name:               payload.name,
    status:             payload.status,
    type:               payload.type,
    match_rate:         payload.matchRate,
    total_transactions: payload.totalTransactions,
    matched:            payload.matched,
    unmatched:          payload.unmatched,
    exceptions:         payload.exceptions,
    suspense:           payload.suspense,
    variance:           payload.variance,
    currency:           payload.currency,
    source_a:           payload.sourceA,
    source_b:           payload.sourceB,
    strategy:           payload.strategy,
    progress:           payload.progress ?? 0,
    tags:               payload.tags ?? [],
    created_by:         payload.createdBy,
  });
  if (error) throw error;
}

export async function updateRunStatus(
  id: string,
  status: ReconciliationRun['status'],
  progress?: number,
): Promise<void> {
  const patch: Record<string, unknown> = { status };
  if (progress !== undefined) patch.progress = progress;
  const { error } = await supabase.from('recon_runs').update(patch).eq('id', id);
  if (error) throw error;
}
