/**
 * suspenseService — CRUD for suspense_items table
 */
import { supabase } from '@/services/supabase-client';
import type { SuspenseItem } from '@/types/types';

function mapSuspense(r: Record<string, unknown>): SuspenseItem {
  return {
    id:            r.id             as string,
    transactionId: (r.transaction_id as string) ?? '',
    runId:         r.run_id         as string,
    amount:        Number(r.amount),
    currency:      r.currency       as string,
    ageingDays:    Number(r.ageing_days),
    assigneeId:    (r.assignee_id   as string) ?? undefined,
    assigneeName:  (r.assignee_name as string) ?? undefined,
    status:        r.status         as SuspenseItem['status'],
    category:      r.category       as string,
    createdAt:     r.created_at     as string,
    resolvedAt:    (r.resolved_at   as string) ?? undefined,
  };
}

export async function getSuspenseItems(runId?: string): Promise<SuspenseItem[]> {
  let q = supabase
    .from('suspense_items')
    .select('*')
    .order('ageing_days', { ascending: false })
    .limit(100);
  if (runId) q = q.eq('run_id', runId);
  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapSuspense);
}

export async function resolveSuspenseItem(id: string): Promise<void> {
  const { error } = await supabase
    .from('suspense_items')
    .update({ status: 'resolved', resolved_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}
