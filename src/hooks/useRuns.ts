import { useApiData } from '@/hooks/useApiData';
import { getRuns, getRunById } from '@/services/runsService';
import type { ReconciliationRun } from '@/types/types';

export function useRuns() {
  return useApiData<ReconciliationRun[]>(getRuns, []);
}

export function useRunById(id: string) {
  return useApiData<ReconciliationRun | null>(
    () => getRunById(id),
    null,
    [id],
  );
}
