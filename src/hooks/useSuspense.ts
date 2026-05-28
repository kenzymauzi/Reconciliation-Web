import { useApiData } from '@/hooks/useApiData';
import { getSuspenseItems } from '@/services/suspenseService';
import type { SuspenseItem } from '@/types/types';

export function useSuspense(runId?: string) {
  return useApiData<SuspenseItem[]>(
    () => getSuspenseItems(runId),
    [],
    [runId],
  );
}
