/**
 * transactionsService — queries for transactions table
 */
import { supabase } from '@/services/supabase-client';
import type { Transaction } from '@/types/types';

function mapTransaction(r: Record<string, unknown>): Transaction {
  return {
    id:                   r.id                      as string,
    runId:                r.run_id                  as string,
    reference:            r.reference               as string,
    amount:               Number(r.amount),
    currency:             r.currency                as string,
    valueDate:            r.value_date              as string,
    description:          (r.description            as string) ?? '',
    counterparty:         (r.counterparty           as string) ?? '',
    source:               r.source                  as Transaction['source'],
    status:               r.status                  as Transaction['status'],
    matchConfidence:      r.match_confidence != null ? Number(r.match_confidence) : undefined,
    matchedTransactionId: (r.matched_transaction_id as string) ?? undefined,
    accountId:            (r.account_id             as string) ?? undefined,
    bic:                  (r.bic                    as string) ?? undefined,
  };
}

export async function getTransactions(filters?: {
  runId?: string;
  status?: string;
  limit?: number;
}): Promise<Transaction[]> {
  let q = supabase
    .from('transactions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(filters?.limit ?? 100);

  if (filters?.runId)  q = q.eq('run_id', filters.runId);
  if (filters?.status) q = q.eq('status', filters.status);

  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapTransaction);
}

export async function getTransactionById(id: string): Promise<Transaction | null> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapTransaction(data) : null;
}
