import { useApiData } from '@/hooks/useApiData';
import { getExceptions, getExceptionById, getExceptionActions } from '@/services/exceptionsService';
import type { Exception, ExceptionAction } from '@/types/types';

export function useExceptions(filters?: {
  runId?: string;
  status?: string;
  severity?: string;
}) {
  return useApiData<Exception[]>(
    () => getExceptions(filters),
    [],
    [filters?.runId, filters?.status, filters?.severity],
  );
}

export function useExceptionById(id: string) {
  return useApiData<Exception | null>(
    () => getExceptionById(id),
    null,
    [id],
  );
}

export function useExceptionActions(exceptionId?: string) {
  return useApiData<ExceptionAction[]>(
    () => getExceptionActions(exceptionId),
    [],
    [exceptionId],
  );
}
