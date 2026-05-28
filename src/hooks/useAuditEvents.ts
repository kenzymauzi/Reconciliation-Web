import { useApiData } from '@/hooks/useApiData';
import { getAuditEvents } from '@/services/auditService';
import type { AuditEvent } from '@/types/types';

export function useAuditEvents(filters?: {
  userId?: string;
  severity?: string;
  from?: string;
  to?: string;
  limit?: number;
}) {
  return useApiData<AuditEvent[]>(
    () => getAuditEvents(filters),
    [],
    [filters?.userId, filters?.severity, filters?.from, filters?.to, filters?.limit],
  );
}
