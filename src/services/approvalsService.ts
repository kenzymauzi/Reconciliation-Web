/**
 * approvalsService — CRUD for approvals table
 */
import { supabase } from '@/services/supabase-client';
import type { Approval } from '@/types/types';

function mapApproval(r: Record<string, unknown>): Approval {
  return {
    id:           r.id            as string,
    actionId:     r.action_id     as string,
    type:         r.type          as Approval['type'],
    requestedBy:  r.requested_by  as string,
    requestedAt:  r.requested_at  as string,
    amount:       Number(r.amount),
    currency:     r.currency      as string,
    status:       r.status        as Approval['status'],
    priority:     r.priority      as Approval['priority'],
    exceptionId:  r.exception_id  as string,
    runId:        r.run_id        as string,
    justification: r.justification as string,
    dueDate:      r.due_date      as string,
  };
}

export async function getApprovals(status?: string): Promise<Approval[]> {
  let q = supabase
    .from('approvals')
    .select('*')
    .order('requested_at', { ascending: false })
    .limit(100);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapApproval);
}

export async function updateApprovalStatus(
  id: string,
  status: Approval['status'],
): Promise<void> {
  const { error } = await supabase
    .from('approvals')
    .update({ status })
    .eq('id', id);
  if (error) throw error;
}
