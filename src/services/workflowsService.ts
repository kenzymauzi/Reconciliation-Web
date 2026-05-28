/**
 * workflowsService — CRUD for workflow_templates table
 */
import { supabase } from '@/services/supabase-client';
import type { WorkflowTemplate } from '@/types/types';

function mapWorkflow(r: Record<string, unknown>): WorkflowTemplate {
  return {
    id:             r.id              as string,
    name:           r.name            as string,
    description:    (r.description    as string) ?? '',
    triggerType:    r.trigger_type    as string,
    stages:         Number(r.stages),
    approvers:      (r.approvers      as string[]) ?? [],
    active:         r.active          as boolean,
    usageCount:     Number(r.usage_count),
    createdAt:      r.created_at      as string,
    lastTriggered:  (r.last_triggered as string) ?? undefined,
  };
}

export async function getWorkflows(): Promise<WorkflowTemplate[]> {
  const { data, error } = await supabase
    .from('workflow_templates')
    .select('*')
    .order('usage_count', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapWorkflow);
}

export async function toggleWorkflow(id: string, active: boolean): Promise<void> {
  const { error } = await supabase
    .from('workflow_templates')
    .update({ active })
    .eq('id', id);
  if (error) throw error;
}
