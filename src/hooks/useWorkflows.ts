import { useApiData } from '@/hooks/useApiData';
import { getWorkflows } from '@/services/workflowsService';
import type { WorkflowTemplate } from '@/types/types';

export function useWorkflows() {
  return useApiData<WorkflowTemplate[]>(getWorkflows, []);
}
