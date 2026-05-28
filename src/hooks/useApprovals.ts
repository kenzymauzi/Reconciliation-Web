import { useApiData } from '@/hooks/useApiData';
import { getApprovals } from '@/services/approvalsService';
import type { Approval } from '@/types/types';

export function useApprovals(status?: string) {
  return useApiData<Approval[]>(
    () => getApprovals(status),
    [],
    [status],
  );
}
