import { useApiData } from '@/hooks/useApiData';
import {
  getNostroAccounts,
  getNostroAccountById,
  getNostroTransactions,
  getNostroAlerts,
} from '@/services/nostroService';
import type { NostroAccount, NostroTransaction, NostroAlert } from '@/types/types';

export function useNostroAccounts() {
  return useApiData<NostroAccount[]>(getNostroAccounts, []);
}

export function useNostroAccountById(id: string) {
  return useApiData<NostroAccount | null>(
    () => getNostroAccountById(id),
    null,
    [id],
  );
}

export function useNostroTransactions(accountId?: string) {
  return useApiData<NostroTransaction[]>(
    () => getNostroTransactions(accountId),
    [],
    [accountId],
  );
}

export function useNostroAlerts(acknowledged?: boolean) {
  return useApiData<NostroAlert[]>(
    () => getNostroAlerts(acknowledged),
    [],
    [acknowledged],
  );
}
