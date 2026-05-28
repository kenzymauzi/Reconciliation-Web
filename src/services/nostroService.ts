/**
 * nostroService — queries for nostro_accounts, nostro_transactions, nostro_alerts
 */
import { supabase } from '@/services/supabase-client';
import type { NostroAccount, NostroTransaction, NostroAlert } from '@/types/types';

// ── mappers ───────────────────────────────────────────────────────────────────
function mapAccount(r: Record<string, unknown>): NostroAccount {
  return {
    id:                 r.id                   as string,
    accountNumber:      r.account_number       as string,
    accountName:        r.account_name         as string,
    currency:           r.currency             as string,
    counterpartyBank:   r.counterparty_bank    as string,
    bic:                r.bic                  as string,
    currentBalance:     Number(r.current_balance),
    pendingBalance:     Number(r.pending_balance),
    overdraftLimit:     Number(r.overdraft_limit),
    health:             r.health               as NostroAccount['health'],
    pendingItemsCount:  Number(r.pending_items_count),
    breaksCount:        Number(r.breaks_count),
    lastReconciled:     (r.last_reconciled      as string) ?? '',
    lastStatementDate:  (r.last_statement_date  as string) ?? '',
    openingBalance:     Number(r.opening_balance),
    closingBalance:     Number(r.closing_balance),
    totalDebits:        Number(r.total_debits),
    totalCredits:       Number(r.total_credits),
    country:            r.country              as string,
  };
}

function mapNostroTx(r: Record<string, unknown>): NostroTransaction {
  return {
    id:                 r.id                    as string,
    accountId:          r.account_id            as string,
    swiftRef:           r.swift_ref             as string,
    msgType:            r.msg_type              as NostroTransaction['msgType'],
    valueDate:          r.value_date            as string,
    bookingDate:        r.booking_date          as string,
    debit:              r.debit  != null ? Number(r.debit)  : null,
    credit:             r.credit != null ? Number(r.credit) : null,
    runningBalance:     Number(r.running_balance),
    currency:           r.currency              as string,
    counterparty:       r.counterparty          as string,
    description:        (r.description          as string) ?? '',
    status:             r.status                as NostroTransaction['status'],
    reconciliationRef:  (r.reconciliation_ref   as string) ?? undefined,
  };
}

function mapAlert(r: Record<string, unknown>): NostroAlert {
  return {
    id:           r.id           as string,
    accountId:    r.account_id   as string,
    title:        r.title        as string,
    message:      r.message      as string,
    severity:     r.severity     as NostroAlert['severity'],
    acknowledged: r.acknowledged as boolean,
    createdAt:    r.created_at   as string,
  };
}

// ── queries ───────────────────────────────────────────────────────────────────
export async function getNostroAccounts(): Promise<NostroAccount[]> {
  const { data, error } = await supabase
    .from('nostro_accounts')
    .select('*')
    .order('account_name')
    .limit(50);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapAccount);
}

export async function getNostroAccountById(id: string): Promise<NostroAccount | null> {
  const { data, error } = await supabase
    .from('nostro_accounts')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapAccount(data) : null;
}

export async function getNostroTransactions(accountId?: string): Promise<NostroTransaction[]> {
  let q = supabase
    .from('nostro_transactions')
    .select('*')
    .order('value_date', { ascending: false })
    .limit(200);
  if (accountId) q = q.eq('account_id', accountId);
  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapNostroTx);
}

export async function getNostroAlerts(acknowledged?: boolean): Promise<NostroAlert[]> {
  let q = supabase
    .from('nostro_alerts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (acknowledged !== undefined) q = q.eq('acknowledged', acknowledged);
  const { data, error } = await q;
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapAlert);
}

export async function acknowledgeAlert(id: string): Promise<void> {
  const { error } = await supabase
    .from('nostro_alerts')
    .update({ acknowledged: true })
    .eq('id', id);
  if (error) throw error;
}
