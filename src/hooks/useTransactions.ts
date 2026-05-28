import { useApiData } from '@/hooks/useApiData';
import { getTransactions, getTransactionById } from '@/services/transactionsService';
import type { Transaction } from '@/types/types';

export function useTransactions(filters?: {
  runId?: string;
  status?: string;
  limit?: number;
}) {
  return useApiData<Transaction[]>(
    () => getTransactions(filters),
    [],
    [filters?.runId, filters?.status, filters?.limit],
  );
}

export function useTransactionById(id: string) {
  return useApiData<Transaction | null>(
    () => getTransactionById(id),
    null,
    [id],
  );
}
