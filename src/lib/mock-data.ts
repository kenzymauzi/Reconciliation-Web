// Mock data for ReconciliationEngine — comprehensive demo dataset

import type {
  ReconciliationRun,
  Exception,
  ExceptionAction,
  WorkflowTemplate,
  Approval,
  SuspenseItem,
  Transaction,
  ConnectionProfile,
  BatchSchedule,
  AuditEvent,
  Webhook,
  NostroAlert,
  ValidationHistory,
  TeamMember,
  User,
  NostroAccount,
  NostroTransaction,
} from '@/types/types';

// ─── Users ───────────────────────────────────────────────────────────────────

export const mockUsers: User[] = [
  { id: 'u1', name: 'Alice Chen', email: 'alice.chen@acme.com', role: 'admin', department: 'Finance Ops', lastLogin: '2026-05-23T09:15:00Z', active: true },
  { id: 'u2', name: 'Bob Martinez', email: 'bob.martinez@acme.com', role: 'analyst', department: 'Reconciliation', lastLogin: '2026-05-23T08:42:00Z', active: true },
  { id: 'u3', name: 'Carol Singh', email: 'carol.singh@acme.com', role: 'approver', department: 'Finance Ops', lastLogin: '2026-05-22T17:30:00Z', active: true },
  { id: 'u4', name: 'Dan Okafor', email: 'dan.okafor@acme.com', role: 'analyst', department: 'Nostro Ops', lastLogin: '2026-05-23T07:58:00Z', active: true },
  { id: 'u5', name: 'Eva Kowalski', email: 'eva.kowalski@acme.com', role: 'supervisor', department: 'Finance Ops', lastLogin: '2026-05-22T16:12:00Z', active: true },
  { id: 'u6', name: 'Frank Nguyen', email: 'frank.nguyen@acme.com', role: 'viewer', department: 'Audit', lastLogin: '2026-05-21T14:22:00Z', active: true },
  { id: 'u7', name: 'Grace Thompson', email: 'grace.t@acme.com', role: 'analyst', department: 'Reconciliation', lastLogin: '2026-05-23T10:05:00Z', active: true },
  { id: 'u8', name: 'Henry Liu', email: 'henry.liu@acme.com', role: 'analyst', department: 'Nostro Ops', lastLogin: '2026-05-20T11:00:00Z', active: false },
];

// ─── Reconciliation Runs ─────────────────────────────────────────────────────

export const mockRuns: ReconciliationRun[] = [
  {
    id: 'run-001', name: 'Daily USD Ledger vs Nostro', status: 'completed', type: 'standard',
    matchRate: 97.4, totalTransactions: 1842, matched: 1795, unmatched: 47, exceptions: 23, suspense: 12,
    variance: 142500.00, currency: 'USD', createdAt: '2026-05-23T06:00:00Z', completedAt: '2026-05-23T06:47:12Z',
    createdBy: 'Alice Chen', sourceA: 'Core Banking Ledger', sourceB: 'Nostro Account MT940',
    strategy: 'Amount + Reference + Date', progress: 100, tags: ['daily', 'usd'],
  },
  {
    id: 'run-002', name: 'EUR SWIFT Reconciliation', status: 'running', type: 'standard',
    matchRate: 89.2, totalTransactions: 743, matched: 663, unmatched: 80, exceptions: 41, suspense: 8,
    variance: 87200.00, currency: 'EUR', createdAt: '2026-05-23T08:30:00Z',
    createdBy: 'Bob Martinez', sourceA: 'ERP Finance Module', sourceB: 'SWIFT MT940 Feed',
    strategy: 'Amount + BIC + Value Date', progress: 62, tags: ['swift', 'eur'],
  },
  {
    id: 'run-003', name: 'GBP Intraday Settlement', status: 'completed', type: 'standard',
    matchRate: 99.1, totalTransactions: 320, matched: 317, unmatched: 3, exceptions: 2, suspense: 1,
    variance: 5600.00, currency: 'GBP', createdAt: '2026-05-22T14:00:00Z', completedAt: '2026-05-22T14:22:05Z',
    createdBy: 'Carol Singh', sourceA: 'Treasury System', sourceB: 'Correspondent Bank',
    strategy: 'Exact Reference Match', progress: 100, tags: ['gbp', 'settlement'],
  },
  {
    id: 'run-004', name: 'JPY Nostro Reconciliation', status: 'failed', type: 'nostro',
    matchRate: 0, totalTransactions: 0, matched: 0, unmatched: 0, exceptions: 0, suspense: 0,
    variance: 0, currency: 'JPY', createdAt: '2026-05-23T07:00:00Z',
    createdBy: 'Dan Okafor', sourceA: 'Core Banking Ledger', sourceB: 'MUFG Nostro Statement',
    strategy: 'Amount + Value Date', progress: 8, tags: ['jpy', 'nostro'],
  },
  {
    id: 'run-005', name: 'CHF Cross-Border Payments', status: 'completed', type: 'standard',
    matchRate: 95.8, totalTransactions: 412, matched: 395, unmatched: 17, exceptions: 9, suspense: 5,
    variance: 31200.00, currency: 'CHF', createdAt: '2026-05-22T09:00:00Z', completedAt: '2026-05-22T09:31:44Z',
    createdBy: 'Eva Kowalski', sourceA: 'Payment Gateway', sourceB: 'SNB Correspondent',
    strategy: 'Amount + Reference Fuzzy', progress: 100, tags: ['chf'],
  },
  {
    id: 'run-006', name: 'SGD Daily Settlement', status: 'pending', type: 'standard',
    matchRate: 0, totalTransactions: 0, matched: 0, unmatched: 0, exceptions: 0, suspense: 0,
    variance: 0, currency: 'SGD', createdAt: '2026-05-23T10:00:00Z',
    createdBy: 'Alice Chen', sourceA: 'Core Banking', sourceB: 'DBS Nostro',
    strategy: 'Amount + Reference + Date', progress: 0, tags: ['sgd'],
  },
  {
    id: 'run-007', name: 'USD Batch — Week 21', status: 'completed', type: 'batch',
    matchRate: 98.7, totalTransactions: 12450, matched: 12295, unmatched: 155, exceptions: 78, suspense: 45,
    variance: 892300.00, currency: 'USD', createdAt: '2026-05-17T02:00:00Z', completedAt: '2026-05-17T03:12:00Z',
    createdBy: 'Batch Scheduler', sourceA: 'Core Banking Ledger', sourceB: 'Nostro Pool',
    strategy: 'Amount + Reference + Date', progress: 100, tags: ['batch', 'usd', 'weekly'],
  },
  {
    id: 'run-008', name: 'EUR Nostro Control Tower', status: 'completed', type: 'nostro',
    matchRate: 96.3, totalTransactions: 2104, matched: 2026, unmatched: 78, exceptions: 39, suspense: 18,
    variance: 234100.00, currency: 'EUR', createdAt: '2026-05-23T04:00:00Z', completedAt: '2026-05-23T05:10:00Z',
    createdBy: 'Dan Okafor', sourceA: 'Core Banking Ledger', sourceB: 'ECB Nostro Statement',
    strategy: 'Amount + BIC + Value Date', progress: 100, tags: ['eur', 'nostro'],
  },
];

// ─── Transactions ─────────────────────────────────────────────────────────────

export const mockTransactions: Transaction[] = [
  { id: 'tx-001', runId: 'run-001', reference: 'PMT20260523001', amount: 125000, currency: 'USD', valueDate: '2026-05-23', description: 'Wire Transfer - Supplier A', counterparty: 'Citibank NY', source: 'ledger', status: 'matched', matchConfidence: 99 },
  { id: 'tx-002', runId: 'run-001', reference: 'PMT20260523002', amount: 48750, currency: 'USD', valueDate: '2026-05-23', description: 'ACH Payment - Vendor B', counterparty: 'JPMorgan', source: 'nostro', status: 'matched', matchConfidence: 97 },
  { id: 'tx-003', runId: 'run-001', reference: 'PMT20260523003', amount: 8200, currency: 'USD', valueDate: '2026-05-23', description: 'FX Settlement', counterparty: 'Deutsche Bank', source: 'swift', status: 'unmatched', matchConfidence: 0 },
  { id: 'tx-004', runId: 'run-001', reference: 'PMT20260523004', amount: 215000, currency: 'USD', valueDate: '2026-05-23', description: 'Intraday Liquidity', counterparty: 'HSBC London', source: 'ledger', status: 'exception' },
  { id: 'tx-005', runId: 'run-001', reference: 'PMT20260523005', amount: 32100, currency: 'USD', valueDate: '2026-05-22', description: 'Trade Finance', counterparty: 'BNP Paribas', source: 'nostro', status: 'suspense' },
  { id: 'tx-006', runId: 'run-002', reference: 'EUR20260523001', amount: 87500, currency: 'EUR', valueDate: '2026-05-23', description: 'SEPA Credit Transfer', counterparty: 'Commerzbank', source: 'swift', status: 'matched', matchConfidence: 98 },
  { id: 'tx-007', runId: 'run-002', reference: 'EUR20260523002', amount: 14200, currency: 'EUR', valueDate: '2026-05-23', description: 'TARGET2 Payment', counterparty: 'Société Générale', source: 'ledger', status: 'unmatched' },
  { id: 'tx-008', runId: 'run-008', reference: 'NST20260523001', amount: 450000, currency: 'EUR', valueDate: '2026-05-23', description: 'Nostro Funding', counterparty: 'ECB', source: 'nostro', status: 'matched', matchConfidence: 100 },
];

// ─── Exceptions ───────────────────────────────────────────────────────────────

export const mockExceptions: Exception[] = [
  {
    id: 'exc-001', runId: 'run-001', transactionId: 'tx-004', title: 'Amount Discrepancy — HSBC Wire',
    description: 'Reference transaction found but amount differs by $2,150.00. Possible fee deduction by correspondent bank.',
    severity: 'high', status: 'open', assigneeId: 'u2', assigneeName: 'Bob Martinez',
    amount: 2150, currency: 'USD', createdAt: '2026-05-23T07:05:00Z', updatedAt: '2026-05-23T07:05:00Z',
    aiSuggestion: 'Likely correspondent bank charge. Recommend write-off or adjustment.', attachments: 2,
  },
  {
    id: 'exc-002', runId: 'run-001', transactionId: 'tx-003', title: 'Unmatched FX Settlement',
    description: 'No matching nostro entry found for FX settlement PMT20260523003.',
    severity: 'critical', status: 'in_progress', assigneeId: 'u4', assigneeName: 'Dan Okafor',
    amount: 8200, currency: 'USD', createdAt: '2026-05-23T07:05:00Z', updatedAt: '2026-05-23T08:30:00Z',
    aiSuggestion: 'Check for T+1 settlement lag. Possible late posting.', attachments: 0,
  },
  {
    id: 'exc-003', runId: 'run-002', transactionId: 'tx-007', title: 'TARGET2 Missing Counterpart',
    description: 'EUR 14,200 TARGET2 debit has no corresponding credit in nostro statement.',
    severity: 'medium', status: 'open',
    amount: 14200, currency: 'EUR', createdAt: '2026-05-23T09:15:00Z', updatedAt: '2026-05-23T09:15:00Z',
    attachments: 1,
  },
  {
    id: 'exc-004', runId: 'run-005', transactionId: 'tx-005', title: 'CHF Reference Mismatch',
    description: 'Transaction reference format differs between systems. Content match 94% confidence.',
    severity: 'low', status: 'resolved', assigneeId: 'u2', assigneeName: 'Bob Martinez',
    amount: 4500, currency: 'CHF', createdAt: '2026-05-22T10:00:00Z', updatedAt: '2026-05-22T14:30:00Z',
    resolvedAt: '2026-05-22T14:30:00Z', attachments: 0,
  },
  {
    id: 'exc-005', runId: 'run-008', transactionId: 'tx-008', title: 'Duplicate Nostro Entry',
    description: 'Same EUR 450,000 entry appears twice in ECB Nostro statement for 2026-05-23.',
    severity: 'critical', status: 'open', assigneeId: 'u7', assigneeName: 'Grace Thompson',
    amount: 450000, currency: 'EUR', createdAt: '2026-05-23T05:20:00Z', updatedAt: '2026-05-23T05:20:00Z',
    aiSuggestion: 'High probability of duplicate posting. Recommend hold and investigate.', attachments: 3,
  },
  {
    id: 'exc-006', runId: 'run-003', transactionId: 'tx-002', title: 'GBP Value Date Difference',
    description: 'Matched transaction has value date T vs T-1 in counterpart system.',
    severity: 'low', status: 'resolved', assigneeId: 'u3', assigneeName: 'Carol Singh',
    amount: 1200, currency: 'GBP', createdAt: '2026-05-22T14:30:00Z', updatedAt: '2026-05-22T16:00:00Z',
    resolvedAt: '2026-05-22T16:00:00Z', attachments: 0,
  },
];

// ─── Exception Actions ────────────────────────────────────────────────────────

export const mockExceptionActions: ExceptionAction[] = [
  {
    id: 'act-001', exceptionId: 'exc-001', runId: 'run-001', type: 'write_off',
    status: 'pending', requestedBy: 'Bob Martinez', requestedAt: '2026-05-23T08:00:00Z',
    amount: 2150, currency: 'USD', justification: 'Confirmed correspondent bank charge per SWIFT notice.',
  },
  {
    id: 'act-002', exceptionId: 'exc-004', runId: 'run-005', type: 'manual_match',
    status: 'approved', requestedBy: 'Bob Martinez', requestedAt: '2026-05-22T11:00:00Z',
    reviewedBy: 'Carol Singh', reviewedAt: '2026-05-22T12:30:00Z',
    amount: 4500, currency: 'CHF', justification: 'Reference format standardized. Transactions confirmed same.',
    notes: 'Approved. Update reference mapping rules.',
  },
  {
    id: 'act-003', exceptionId: 'exc-006', runId: 'run-003', type: 'adjustment',
    status: 'approved', requestedBy: 'Carol Singh', requestedAt: '2026-05-22T15:00:00Z',
    reviewedBy: 'Eva Kowalski', reviewedAt: '2026-05-22T15:45:00Z',
    amount: 1200, currency: 'GBP', justification: 'Value date difference due to UK bank holiday. Standard adjustment.',
  },
  {
    id: 'act-004', exceptionId: 'exc-005', runId: 'run-008', type: 'escalate',
    status: 'pending', requestedBy: 'Grace Thompson', requestedAt: '2026-05-23T06:00:00Z',
    amount: 450000, currency: 'EUR', justification: 'Duplicate entry confirmed. Escalating to senior management.',
  },
];

// ─── Approvals ────────────────────────────────────────────────────────────────

export const mockApprovals: Approval[] = [
  {
    id: 'apr-001', actionId: 'act-001', type: 'write_off', requestedBy: 'Bob Martinez',
    requestedAt: '2026-05-23T08:00:00Z', amount: 2150, currency: 'USD', status: 'pending',
    priority: 'high', exceptionId: 'exc-001', runId: 'run-001',
    justification: 'Confirmed correspondent bank charge per SWIFT notice. Amount matches fee schedule.',
    dueDate: '2026-05-23T17:00:00Z',
  },
  {
    id: 'apr-002', actionId: 'act-004', type: 'escalate', requestedBy: 'Grace Thompson',
    requestedAt: '2026-05-23T06:00:00Z', amount: 450000, currency: 'EUR', status: 'pending',
    priority: 'critical', exceptionId: 'exc-005', runId: 'run-008',
    justification: 'Duplicate entry confirmed by back-office. Escalating to senior management for write-off authorisation.',
    dueDate: '2026-05-23T12:00:00Z',
  },
  {
    id: 'apr-003', actionId: 'act-002', type: 'manual_match', requestedBy: 'Bob Martinez',
    requestedAt: '2026-05-22T11:00:00Z', amount: 4500, currency: 'CHF', status: 'approved',
    priority: 'low', exceptionId: 'exc-004', runId: 'run-005',
    justification: 'Reference format standardized. Transactions confirmed same value date and counterparty.',
    dueDate: '2026-05-22T17:00:00Z',
  },
  {
    id: 'apr-004', actionId: 'act-003', type: 'adjustment', requestedBy: 'Carol Singh',
    requestedAt: '2026-05-22T15:00:00Z', amount: 1200, currency: 'GBP', status: 'approved',
    priority: 'medium', exceptionId: 'exc-006', runId: 'run-003',
    justification: 'Value date difference due to UK bank holiday. Standard settlement adjustment per policy.',
    dueDate: '2026-05-23T09:00:00Z',
  },
  {
    id: 'apr-005', actionId: 'act-005', type: 'write_off', requestedBy: 'Dan Okafor',
    requestedAt: '2026-05-21T14:30:00Z', amount: 8900, currency: 'EUR', status: 'rejected',
    priority: 'high', exceptionId: 'exc-007', runId: 'run-004',
    justification: 'FX variance outside tolerance. Requesting write-off per FX desk approval.',
    dueDate: '2026-05-22T14:00:00Z',
  },
  {
    id: 'apr-006', actionId: 'act-006', type: 'manual_match', requestedBy: 'Grace Thompson',
    requestedAt: '2026-05-21T10:00:00Z', amount: 3300, currency: 'USD', status: 'approved',
    priority: 'low', exceptionId: 'exc-008', runId: 'run-002',
    justification: 'Minor reference discrepancy — nostro vs ledger code mismatch. Confirmed same trade.',
    dueDate: '2026-05-21T18:00:00Z',
  },
  {
    id: 'apr-007', actionId: 'act-007', type: 'escalate', requestedBy: 'Eva Kowalski',
    requestedAt: '2026-05-20T09:15:00Z', amount: 125000, currency: 'USD', status: 'approved',
    priority: 'critical', exceptionId: 'exc-009', runId: 'run-007',
    justification: 'Wire transfer mismatch over $100k threshold. Requires CFO sign-off per policy section 4.2.',
    dueDate: '2026-05-20T12:00:00Z',
  },
  {
    id: 'apr-008', actionId: 'act-008', type: 'adjustment', requestedBy: 'Bob Martinez',
    requestedAt: '2026-05-19T16:00:00Z', amount: 950, currency: 'GBP', status: 'rejected',
    priority: 'medium', exceptionId: 'exc-010', runId: 'run-006',
    justification: 'Cross-border charge discrepancy. Adjustment to match SWIFT statement net amount.',
    dueDate: '2026-05-20T10:00:00Z',
  },
  {
    id: 'apr-009', actionId: 'act-009', type: 'write_off', requestedBy: 'Dan Okafor',
    requestedAt: '2026-05-23T09:30:00Z', amount: 320, currency: 'USD', status: 'pending',
    priority: 'medium', exceptionId: 'exc-011', runId: 'run-001',
    justification: 'Rounding difference on multi-leg FX transaction. Below auto-approval threshold but requires sign-off.',
    dueDate: '2026-05-24T17:00:00Z',
  },
  {
    id: 'apr-010', actionId: 'act-010', type: 'reverse', requestedBy: 'Carol Singh',
    requestedAt: '2026-05-23T07:45:00Z', amount: 67500, currency: 'EUR', status: 'pending',
    priority: 'high', exceptionId: 'exc-012', runId: 'run-008',
    justification: 'Nostro funding entry posted twice. Requesting reversal of duplicate debit confirmed by treasury ops.',
    dueDate: '2026-05-23T15:00:00Z',
  },
];

// ─── Approval analytics: avg decision time by type (hours) ───────────────────

export const approvalDecisionTimeByType = [
  { type: 'Write-off',    avgHours: 3.2, p95Hours: 8.1  },
  { type: 'Escalation',  avgHours: 5.8, p95Hours: 14.3 },
  { type: 'Manual Match',avgHours: 1.4, p95Hours: 4.2  },
  { type: 'Adjustment',  avgHours: 2.1, p95Hours: 6.8  },
  { type: 'Reverse',     avgHours: 4.6, p95Hours: 11.0 },
];

// ─── Approval analytics: 8-week approval outcome trend ───────────────────────

export const approvalOutcomeTrend = [
  { week: 'W18', approved: 18, rejected: 3, delegated: 1 },
  { week: 'W19', approved: 15, rejected: 2, delegated: 2 },
  { week: 'W20', approved: 22, rejected: 5, delegated: 0 },
  { week: 'W21', approved: 19, rejected: 1, delegated: 3 },
  { week: 'W22', approved: 17, rejected: 4, delegated: 1 },
  { week: 'W23', approved: 24, rejected: 2, delegated: 2 },
  { week: 'W24', approved: 21, rejected: 3, delegated: 1 },
  { week: 'W25', approved: 12, rejected: 1, delegated: 0 },
];

// ─── Approval analytics: value by type (for donut) ───────────────────────────

export const approvalValueByType = [
  { type: 'Write-off',    value: 245800, color: 'hsl(var(--primary))'      },
  { type: 'Escalation',  value: 575000, color: 'hsl(var(--destructive))'  },
  { type: 'Manual Match',value: 89300,  color: '#14b8a6'                   },
  { type: 'Adjustment',  value: 42150,  color: '#7c3aed'                   },
  { type: 'Reverse',     value: 67500,  color: 'hsl(var(--warning))'       },
];

// ─── Suspense Items ───────────────────────────────────────────────────────────

export const mockSuspenseItems: SuspenseItem[] = [
  { id: 'sus-001', transactionId: 'tx-005', runId: 'run-001', amount: 32100, currency: 'USD', ageingDays: 1, assigneeId: 'u2', assigneeName: 'Bob Martinez', status: 'pending', category: 'FX Settlement', createdAt: '2026-05-22T14:00:00Z' },
  { id: 'sus-002', transactionId: 'tx-007', runId: 'run-002', amount: 8900, currency: 'EUR', ageingDays: 3, assigneeId: 'u4', assigneeName: 'Dan Okafor', status: 'pending', category: 'SEPA Return', createdAt: '2026-05-20T09:00:00Z' },
  { id: 'sus-003', transactionId: 'tx-001', runId: 'run-007', amount: 125000, currency: 'USD', ageingDays: 6, status: 'pending', category: 'Wire Transfer', createdAt: '2026-05-17T02:00:00Z' },
  { id: 'sus-004', transactionId: 'tx-002', runId: 'run-007', amount: 4200, currency: 'USD', ageingDays: 6, assigneeId: 'u7', assigneeName: 'Grace Thompson', status: 'resolved', category: 'ACH Payment', createdAt: '2026-05-17T02:00:00Z', resolvedAt: '2026-05-22T10:00:00Z' },
  { id: 'sus-005', transactionId: 'tx-003', runId: 'run-008', amount: 67500, currency: 'EUR', ageingDays: 0, assigneeId: 'u4', assigneeName: 'Dan Okafor', status: 'pending', category: 'Nostro Funding', createdAt: '2026-05-23T05:00:00Z' },
  { id: 'sus-006', transactionId: 'tx-004', runId: 'run-005', amount: 9800, currency: 'CHF', ageingDays: 1, status: 'escalated', category: 'Cross-Border', createdAt: '2026-05-22T09:00:00Z' },
];

// ─── Workflow Templates ───────────────────────────────────────────────────────

export const mockWorkflowTemplates: WorkflowTemplate[] = [
  { id: 'wf-001', name: 'Standard Write-Off Approval', description: 'Two-stage approval for write-off actions up to $10,000', triggerType: 'exception_action', stages: 2, approvers: ['Supervisor', 'Finance Manager'], active: true, createdAt: '2026-01-15T00:00:00Z', usageCount: 124, lastTriggered: '2026-05-23T08:00:00Z' },
  { id: 'wf-002', name: 'Large Amount Escalation', description: 'Three-stage approval for exceptions above $50,000', triggerType: 'exception_action', stages: 3, approvers: ['Supervisor', 'Finance Manager', 'CFO'], active: true, createdAt: '2026-02-01T00:00:00Z', usageCount: 18, lastTriggered: '2026-05-23T06:00:00Z' },
  { id: 'wf-003', name: 'FX Adjustment Workflow', description: 'Single-stage approval for FX adjustments', triggerType: 'exception_action', stages: 1, approvers: ['FX Desk Lead'], active: true, createdAt: '2026-03-10T00:00:00Z', usageCount: 67, lastTriggered: '2026-05-22T15:00:00Z' },
  { id: 'wf-004', name: 'Nostro Exception Handling', description: 'Specialized workflow for Nostro-related exceptions', triggerType: 'nostro_exception', stages: 2, approvers: ['Nostro Team Lead', 'Finance Manager'], active: false, createdAt: '2026-04-05T00:00:00Z', usageCount: 9 },
];

// ─── Workflow: execution activity feed ───────────────────────────────────────

export const workflowExecutionFeed: {
  id: string; workflowId: string; workflowName: string;
  triggeredBy: string; triggeredAt: string;
  status: 'completed' | 'pending' | 'rejected' | 'escalated';
  currentStage: number; totalStages: number;
  amount?: number; currency?: string; type: string;
}[] = [
  { id: 'ex-001', workflowId: 'wf-001', workflowName: 'Standard Write-Off Approval',  triggeredBy: 'Bob Martinez',    triggeredAt: '2026-05-23T08:00:00Z', status: 'pending',   currentStage: 1, totalStages: 2, amount: 2150,   currency: 'USD', type: 'write_off'    },
  { id: 'ex-002', workflowId: 'wf-002', workflowName: 'Large Amount Escalation',        triggeredBy: 'Grace Thompson',  triggeredAt: '2026-05-23T06:00:00Z', status: 'escalated', currentStage: 2, totalStages: 3, amount: 450000, currency: 'EUR', type: 'escalate'     },
  { id: 'ex-003', workflowId: 'wf-003', workflowName: 'FX Adjustment Workflow',         triggeredBy: 'Carol Singh',     triggeredAt: '2026-05-22T15:00:00Z', status: 'completed', currentStage: 1, totalStages: 1, amount: 1200,   currency: 'GBP', type: 'adjustment'   },
  { id: 'ex-004', workflowId: 'wf-001', workflowName: 'Standard Write-Off Approval',   triggeredBy: 'Bob Martinez',    triggeredAt: '2026-05-22T11:00:00Z', status: 'completed', currentStage: 2, totalStages: 2, amount: 4500,   currency: 'CHF', type: 'manual_match'  },
  { id: 'ex-005', workflowId: 'wf-003', workflowName: 'FX Adjustment Workflow',         triggeredBy: 'Dan Okafor',      triggeredAt: '2026-05-21T14:30:00Z', status: 'rejected',  currentStage: 1, totalStages: 1, amount: 8900,   currency: 'EUR', type: 'adjustment'   },
  { id: 'ex-006', workflowId: 'wf-001', workflowName: 'Standard Write-Off Approval',   triggeredBy: 'Grace Thompson',  triggeredAt: '2026-05-21T10:00:00Z', status: 'completed', currentStage: 2, totalStages: 2, amount: 3300,   currency: 'USD', type: 'write_off'    },
  { id: 'ex-007', workflowId: 'wf-002', workflowName: 'Large Amount Escalation',        triggeredBy: 'Eva Kowalski',    triggeredAt: '2026-05-20T09:15:00Z', status: 'completed', currentStage: 3, totalStages: 3, amount: 125000, currency: 'USD', type: 'escalate'     },
  { id: 'ex-008', workflowId: 'wf-003', workflowName: 'FX Adjustment Workflow',         triggeredBy: 'Bob Martinez',    triggeredAt: '2026-05-19T16:00:00Z', status: 'completed', currentStage: 1, totalStages: 1, amount: 950,    currency: 'GBP', type: 'adjustment'   },
];

// ─── Workflow: trigger type breakdown ────────────────────────────────────────

export const workflowTriggerBreakdown = [
  { trigger: 'Exception Action', count: 142, color: 'hsl(var(--primary))'      },
  { trigger: 'Nostro Exception', count: 28,  color: '#0891b2'                   },
  { trigger: 'Scheduled',        count: 51,  color: '#7c3aed'                   },
  { trigger: 'Manual',           count: 19,  color: 'hsl(var(--muted-foreground))' },
];

// ─── Workflow: 30-day resolution time trend (avg hours) ──────────────────────

const wf30days = Array.from({ length: 30 }, (_, i) => {
  const d = new Date('2026-04-24'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
});

export const workflowResolutionTrend = wf30days.map((date, i) => ({
  date,
  avgHours:   +(2.5 + Math.sin(i / 4) * 1.2 + (i === 20 ? 3.5 : 0)).toFixed(1),
  slaTarget:  6,
  volume:     Math.round(3 + Math.random() * 8 + (i === 20 ? 12 : 0)),
}));

// ─── Workflow: approval volume by action type (last 8 weeks) ─────────────────

export const workflowApprovalVolume = [
  { week: 'W18', write_off: 12, manual_match: 8,  adjustment: 5,  escalate: 2  },
  { week: 'W19', write_off: 9,  manual_match: 11, adjustment: 7,  escalate: 1  },
  { week: 'W20', write_off: 15, manual_match: 6,  adjustment: 3,  escalate: 4  },
  { week: 'W21', write_off: 8,  manual_match: 14, adjustment: 9,  escalate: 0  },
  { week: 'W22', write_off: 11, manual_match: 9,  adjustment: 6,  escalate: 3  },
  { week: 'W23', write_off: 18, manual_match: 7,  adjustment: 4,  escalate: 5  },
  { week: 'W24', write_off: 14, manual_match: 12, adjustment: 8,  escalate: 2  },
  { week: 'W25', write_off: 7,  manual_match: 5,  adjustment: 2,  escalate: 1  },
];

// ─── Workflow: average stage duration per workflow ────────────────────────────

export const workflowStageTiming = [
  { workflow: 'Write-Off',  stage1: 1.2, stage2: 2.8, stage3: 0   },
  { workflow: 'Escalation', stage1: 0.8, stage2: 1.4, stage3: 3.9 },
  { workflow: 'FX Adjust',  stage1: 0.5, stage2: 0,   stage3: 0   },
  { workflow: 'Nostro',     stage1: 2.1, stage2: 4.3, stage3: 0   },
];

// ─── Workflow: inbox items (assigned to current user) ────────────────────────

export const workflowInboxItems: {
  id: string; title: string; workflowName: string;
  requestedBy: string; requestedAt: string; dueDate: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  type: string; amount: number; currency: string;
  stage: number; totalStages: number;
}[] = [
  { id: 'inb-001', title: 'Write-off approval: USD 2,150',       workflowName: 'Standard Write-Off Approval', requestedBy: 'Bob Martinez',   requestedAt: '2026-05-23T08:00:00Z', dueDate: '2026-05-23T17:00:00Z', priority: 'high',     type: 'write_off',    amount: 2150,   currency: 'USD', stage: 1, totalStages: 2 },
  { id: 'inb-002', title: 'Escalation approval: EUR 450,000',    workflowName: 'Large Amount Escalation',      requestedBy: 'Grace Thompson', requestedAt: '2026-05-23T06:00:00Z', dueDate: '2026-05-23T12:00:00Z', priority: 'critical', type: 'escalate',     amount: 450000, currency: 'EUR', stage: 2, totalStages: 3 },
  { id: 'inb-003', title: 'Manual match review: CHF 4,500',      workflowName: 'Standard Write-Off Approval', requestedBy: 'Bob Martinez',   requestedAt: '2026-05-22T11:00:00Z', dueDate: '2026-05-23T11:00:00Z', priority: 'medium',   type: 'manual_match', amount: 4500,   currency: 'CHF', stage: 1, totalStages: 2 },
  { id: 'inb-004', title: 'FX adjustment review: GBP 1,200',     workflowName: 'FX Adjustment Workflow',       requestedBy: 'Carol Singh',    requestedAt: '2026-05-22T15:00:00Z', dueDate: '2026-05-24T09:00:00Z', priority: 'low',      type: 'adjustment',   amount: 1200,   currency: 'GBP', stage: 1, totalStages: 1 },
];

// ─── Connection Profiles ──────────────────────────────────────────────────────

export const mockConnectionProfiles: ConnectionProfile[] = [
  { id: 'cp-001', name: 'Core Banking Ledger', type: 'database', host: 'cbs.internal.acme.com', active: true, lastTestedAt: '2026-05-23T06:00:00Z', lastTestSuccess: true },
  { id: 'cp-002', name: 'SWIFT MT940 Feed', type: 'swift', host: 'swift-gateway.acme.com', active: true, lastTestedAt: '2026-05-23T05:55:00Z', lastTestSuccess: true },
  { id: 'cp-003', name: 'DBS Nostro SFTP', type: 'sftp', host: 'sftp.dbs.com', port: 22, username: 'recon-user', active: true, lastTestedAt: '2026-05-23T06:10:00Z', lastTestSuccess: true },
  { id: 'cp-004', name: 'ERP Finance Module API', type: 'api', host: 'erp.acme.com/api/v2', active: true, lastTestedAt: '2026-05-22T14:00:00Z', lastTestSuccess: false },
  { id: 'cp-005', name: 'AWS S3 Archive', type: 's3', host: 's3.us-east-1.amazonaws.com', active: true, lastTestedAt: '2026-05-23T04:00:00Z', lastTestSuccess: true },
  { id: 'cp-006', name: 'MUFG SFTP Nostro', type: 'sftp', host: 'sftp.mufg.jp', port: 22, username: 'nostro-feed', active: false, lastTestedAt: null, lastTestSuccess: null },
];

// ─── Batch Schedules ──────────────────────────────────────────────────────────

export const mockBatchSchedules: BatchSchedule[] = [
  { id: 'bs-001', name: 'Daily USD Reconciliation', cron: '0 6 * * *', sourceA: 'Core Banking Ledger', sourceB: 'Nostro Account MT940', active: true, lastRun: '2026-05-23T06:00:00Z', nextRun: '2026-05-24T06:00:00Z', status: 'active' },
  { id: 'bs-002', name: 'EUR SWIFT Daily', cron: '30 8 * * 1-5', sourceA: 'ERP Finance Module', sourceB: 'SWIFT MT940 Feed', active: true, lastRun: '2026-05-23T08:30:00Z', nextRun: '2026-05-26T08:30:00Z', status: 'active' },
  { id: 'bs-003', name: 'Weekly USD Batch', cron: '0 2 * * 7', sourceA: 'Core Banking Ledger', sourceB: 'Nostro Pool', active: true, lastRun: '2026-05-17T02:00:00Z', nextRun: '2026-05-24T02:00:00Z', status: 'active' },
  { id: 'bs-004', name: 'JPY Nostro Daily', cron: '0 7 * * 1-5', sourceA: 'Core Banking Ledger', sourceB: 'MUFG Nostro Statement', active: false, nextRun: '—', status: 'paused' },
];

// ─── Audit Events ─────────────────────────────────────────────────────────────

export const mockAuditEvents: AuditEvent[] = [
  { id: 'ae-001', timestamp: '2026-05-23T09:30:00Z', userId: 'u1', userName: 'Alice Chen', action: 'INVITE_USER', resource: 'User', resourceId: 'u8', severity: 'info', details: 'Invited henry.liu@acme.com as analyst', ip: '10.0.1.5' },
  { id: 'ae-002', timestamp: '2026-05-23T08:45:00Z', userId: 'u3', userName: 'Carol Singh', action: 'APPROVE_ACTION', resource: 'ExceptionAction', resourceId: 'act-002', severity: 'info', details: 'Approved manual match for exc-004', ip: '10.0.1.8' },
  { id: 'ae-003', timestamp: '2026-05-23T08:00:00Z', userId: 'u2', userName: 'Bob Martinez', action: 'CREATE_ACTION', resource: 'ExceptionAction', resourceId: 'act-001', severity: 'info', details: 'Created write-off request for exc-001', ip: '10.0.1.12' },
  { id: 'ae-004', timestamp: '2026-05-23T07:30:00Z', userId: 'u4', userName: 'Dan Okafor', action: 'ASSIGN_EXCEPTION', resource: 'Exception', resourceId: 'exc-002', severity: 'info', details: 'Assigned exc-002 to self', ip: '10.0.1.15' },
  { id: 'ae-005', timestamp: '2026-05-23T06:47:00Z', userId: 'system', userName: 'System', action: 'RUN_COMPLETED', resource: 'ReconciliationRun', resourceId: 'run-001', severity: 'info', details: 'Run completed with 97.4% match rate', ip: '127.0.0.1' },
  { id: 'ae-006', timestamp: '2026-05-23T06:00:00Z', userId: 'u1', userName: 'Alice Chen', action: 'EXPORT_DATA', resource: 'AuditLog', severity: 'warning', details: 'Exported 500 audit records to CSV', ip: '10.0.1.5' },
  { id: 'ae-007', timestamp: '2026-05-22T18:00:00Z', userId: 'u1', userName: 'Alice Chen', action: 'UPDATE_ROLE', resource: 'Role', resourceId: 'approver', severity: 'warning', details: 'Added EXPORT permission to Approver role', ip: '10.0.1.5' },
  { id: 'ae-008', timestamp: '2026-05-22T15:30:00Z', userId: 'u6', userName: 'Frank Nguyen', action: 'LOGIN_FAILED', resource: 'Auth', severity: 'critical', details: '5 consecutive failed login attempts', ip: '192.168.2.44' },
];

// ─── Webhooks ─────────────────────────────────────────────────────────────────

export const mockWebhooks: Webhook[] = [
  { id: 'wh-001', name: 'Run Completion Notifier', url: 'https://hooks.slack.com/services/T00/B00/XXX', events: ['run.completed', 'run.failed'], active: true, authType: 'bearer', lastTriggered: '2026-05-23T06:47:00Z', successCount: 142, failureCount: 3 },
  { id: 'wh-002', name: 'Exception Alert', url: 'https://api.pagerduty.com/integrations/v2/enqueue', events: ['exception.created', 'exception.escalated'], active: true, authType: 'bearer', lastTriggered: '2026-05-23T07:05:00Z', successCount: 89, failureCount: 0 },
  { id: 'wh-003', name: 'ERP Sync Webhook', url: 'https://erp.acme.com/webhooks/reconciliation', events: ['run.completed', 'exception.resolved'], active: false, authType: 'hmac', lastTriggered: '2026-05-20T10:00:00Z', successCount: 45, failureCount: 8 },
];

// ─── Nostro Alerts ────────────────────────────────────────────────────────────

export const mockNostroAlerts: NostroAlert[] = [
  { id: 'nal-001', title: 'Duplicate Entry Detected', description: 'EUR 450,000 appears twice in ECB Nostro statement', severity: 'critical', status: 'open', createdAt: '2026-05-23T05:20:00Z', affectedTransactions: 1, currency: 'EUR', amount: 450000 },
  { id: 'nal-002', title: 'Late SWIFT Confirmation', description: 'USD 215,000 wire confirmation overdue by 2 hours', severity: 'warning', status: 'acknowledged', createdAt: '2026-05-23T04:00:00Z', affectedTransactions: 1, currency: 'USD', amount: 215000 },
  { id: 'nal-003', title: 'Ingestion Feed Delay', description: 'MUFG SFTP feed is 45 minutes behind schedule', severity: 'warning', status: 'open', createdAt: '2026-05-23T07:45:00Z' },
  { id: 'nal-004', title: 'FX Rate Breach', description: 'EUR/USD rate used deviates >0.5% from market rate', severity: 'info', status: 'resolved', createdAt: '2026-05-22T14:00:00Z', resolvedAt: '2026-05-22T15:00:00Z', currency: 'EUR' },
];

// ─── Validation History ───────────────────────────────────────────────────────

export const mockValidationHistory: ValidationHistory[] = [
  {
    id: 'vh-001', requestReference: 'VAL-2026-05-23-001', account: 'NOSTRO-USD-001',
    amount: 125000, currency: 'USD', valueDate: '2026-05-23', beneficiary: 'Supplier A Inc',
    bic: 'CITIUS33', status: 'passed', validatedAt: '2026-05-23T07:00:00Z',
    rules: [
      { ruleId: 'r1', ruleName: 'BIC Validation', status: 'passed' },
      { ruleId: 'r2', ruleName: 'Amount Range Check', status: 'passed' },
      { ruleId: 'r3', ruleName: 'Value Date Verification', status: 'passed' },
      { ruleId: 'r4', ruleName: 'Beneficiary Screening', status: 'passed' },
    ],
  },
  {
    id: 'vh-002', requestReference: 'VAL-2026-05-23-002', account: 'NOSTRO-EUR-001',
    amount: 87500, currency: 'EUR', valueDate: '2026-05-23', beneficiary: 'European Vendor GmbH',
    bic: 'COBADEFF', status: 'warning', validatedAt: '2026-05-23T08:15:00Z',
    rules: [
      { ruleId: 'r1', ruleName: 'BIC Validation', status: 'passed' },
      { ruleId: 'r2', ruleName: 'Amount Range Check', status: 'passed' },
      { ruleId: 'r3', ruleName: 'Value Date Verification', status: 'warning', message: 'Value date is T+2, verify settlement terms' },
      { ruleId: 'r4', ruleName: 'Beneficiary Screening', status: 'passed' },
    ],
  },
  {
    id: 'vh-003', requestReference: 'VAL-2026-05-22-008', account: 'NOSTRO-GBP-001',
    amount: 320000, currency: 'GBP', valueDate: '2026-05-22', beneficiary: 'London Clearing Ltd',
    bic: 'BARCGB22', status: 'failed', validatedAt: '2026-05-22T16:00:00Z',
    rules: [
      { ruleId: 'r1', ruleName: 'BIC Validation', status: 'passed' },
      { ruleId: 'r2', ruleName: 'Amount Range Check', status: 'failed', message: 'Amount exceeds single-transaction limit of £200,000' },
      { ruleId: 'r3', ruleName: 'Value Date Verification', status: 'passed' },
      { ruleId: 'r4', ruleName: 'Beneficiary Screening', status: 'passed' },
    ],
  },
];

// ─── Team Members ─────────────────────────────────────────────────────────────

export const mockTeamMembers: TeamMember[] = [
  { id: 'u2', name: 'Bob Martinez',    email: 'bob.martinez@acme.com',  role: 'analyst',    department: 'Reconciliation', openExceptions: 8,  resolvedToday: 5,  avgResolutionHours: 3.2, slaRisk: 'medium', status: 'online'  },
  { id: 'u4', name: 'Dan Okafor',      email: 'dan.okafor@acme.com',    role: 'analyst',    department: 'Nostro Ops',     openExceptions: 12, resolvedToday: 3,  avgResolutionHours: 5.1, slaRisk: 'high',   status: 'busy'    },
  { id: 'u7', name: 'Grace Thompson',  email: 'grace.t@acme.com',       role: 'analyst',    department: 'Reconciliation', openExceptions: 4,  resolvedToday: 7,  avgResolutionHours: 2.1, slaRisk: 'low',    status: 'online'  },
  { id: 'u8', name: 'Henry Liu',       email: 'henry.liu@acme.com',     role: 'analyst',    department: 'Nostro Ops',     openExceptions: 0,  resolvedToday: 0,  avgResolutionHours: 4.8, slaRisk: 'low',    status: 'offline' },
  { id: 'u3', name: 'Carol Singh',     email: 'carol.singh@acme.com',   role: 'approver',   department: 'Finance Ops',    openExceptions: 3,  resolvedToday: 9,  avgResolutionHours: 1.8, slaRisk: 'low',    status: 'online'  },
  { id: 'u5', name: 'Eva Kowalski',    email: 'eva.kowalski@acme.com',  role: 'supervisor', department: 'Finance Ops',    openExceptions: 6,  resolvedToday: 11, avgResolutionHours: 2.4, slaRisk: 'medium', status: 'online'  },
];

// ─── Team 30-day daily resolution history (per member) ───────────────────────
const days30 = Array.from({ length: 30 }, (_, i) => {
  const d = new Date('2026-04-24');
  d.setDate(d.getDate() + i);
  return d.toISOString().slice(0, 10);
});

export const teamResolutionHistory: Record<string, { date: string; resolved: number; pending: number }[]> = {
  u2: days30.map(date => ({ date, resolved: Math.floor(Math.random() * 8) + 1, pending: Math.floor(Math.random() * 6) + 2 })),
  u4: days30.map(date => ({ date, resolved: Math.floor(Math.random() * 5) + 1, pending: Math.floor(Math.random() * 10) + 4 })),
  u7: days30.map(date => ({ date, resolved: Math.floor(Math.random() * 10) + 3, pending: Math.floor(Math.random() * 4) + 1 })),
  u8: days30.map(date => ({ date, resolved: Math.floor(Math.random() * 4),      pending: Math.floor(Math.random() * 2) })),
  u3: days30.map(date => ({ date, resolved: Math.floor(Math.random() * 12) + 4, pending: Math.floor(Math.random() * 3) + 1 })),
  u5: days30.map(date => ({ date, resolved: Math.floor(Math.random() * 14) + 5, pending: Math.floor(Math.random() * 5) + 2 })),
};

// ─── Dashboard KPIs ───────────────────────────────────────────────────────────

export const dashboardKPIs = {
  totalRunsToday: 6,
  avgMatchRate: 95.6,
  openExceptions: 18,
  suspenseItems: 9,
  runsVsYesterday: +2,
  matchRateVsYesterday: +1.2,
  exceptionsVsYesterday: -4,
  suspenseVsYesterday: -2,
};

// ─── Chart Data ───────────────────────────────────────────────────────────────

export const matchRateTrendData = [
  { date: 'May 16', rate: 94.2 },
  { date: 'May 17', rate: 96.8 },
  { date: 'May 18', rate: 93.5 },
  { date: 'May 19', rate: 97.1 },
  { date: 'May 20', rate: 95.9 },
  { date: 'May 21', rate: 96.4 },
  { date: 'May 22', rate: 94.7 },
  { date: 'May 23', rate: 95.6 },
];

export const varianceTrendData = [
  { date: 'May 16', variance: 210500 },
  { date: 'May 17', variance: 892300 },
  { date: 'May 18', variance: 178200 },
  { date: 'May 19', variance: 145600 },
  { date: 'May 20', variance: 231400 },
  { date: 'May 21', variance: 189700 },
  { date: 'May 22', variance: 164900 },
  { date: 'May 23', variance: 142500 },
];

export const exceptionTrendData = [
  { date: 'May 16', exceptions: 31, resolved: 28 },
  { date: 'May 17', exceptions: 78, resolved: 65 },
  { date: 'May 18', exceptions: 22, resolved: 22 },
  { date: 'May 19', exceptions: 15, resolved: 14 },
  { date: 'May 20', exceptions: 27, resolved: 19 },
  { date: 'May 21', exceptions: 24, resolved: 21 },
  { date: 'May 22', exceptions: 19, resolved: 15 },
  { date: 'May 23', exceptions: 18, resolved: 4 },
];

export const currencyExposureData = [
  { currency: 'USD', exposure: 4850000, matched: 4620000, pending: 230000 },
  { currency: 'EUR', exposure: 3200000, matched: 2950000, pending: 250000 },
  { currency: 'GBP', exposure: 1800000, matched: 1780000, pending: 20000 },
  { currency: 'JPY', exposure: 890000, matched: 0, pending: 890000 },
  { currency: 'CHF', exposure: 520000, matched: 498000, pending: 22000 },
  { currency: 'SGD', exposure: 340000, matched: 0, pending: 340000 },
];

// ─── Financial Impact chart data ────────────────────────────────────────────

export const financialImpactByCategory = [
  { category: 'FX Settlement', variance: 142500 },
  { category: 'SWIFT Charges', variance: 87200 },
  { category: 'CHF Cross-Border', variance: 31200 },
  { category: 'GBP Settlement', variance: 5600 },
  { category: 'Trade Finance', variance: 24800 },
];

export const cumulativeImpactData = [
  { date: 'May 16', cumulative: 210500 },
  { date: 'May 17', cumulative: 1102800 },
  { date: 'May 18', cumulative: 1281000 },
  { date: 'May 19', cumulative: 1426600 },
  { date: 'May 20', cumulative: 1658000 },
  { date: 'May 21', cumulative: 1847700 },
  { date: 'May 22', cumulative: 2012600 },
  { date: 'May 23', cumulative: 2291100 },
];

// ─── Per-run financial breakdown ─────────────────────────────────────────────

export const runFinancialBreakdown = mockRuns
  .filter(r => r.status === 'completed')
  .map(r => ({
    id: r.id,
    name: r.name,
    currency: r.currency,
    variance: r.variance,
    exceptions: r.exceptions,
    matchRate: r.matchRate,
  }));

// ─── Daily variance + exceptions overlay (30d) ────────────────────────────────

export const dailyVarianceWithExceptions = [
  { date: 'May 1',  variance: 184200, exceptions: 18, resolved: 16, writeOffs: 2100  },
  { date: 'May 2',  variance: 97300,  exceptions: 12, resolved: 12, writeOffs: 0     },
  { date: 'May 3',  variance: 0,      exceptions: 0,  resolved: 0,  writeOffs: 0     },
  { date: 'May 4',  variance: 0,      exceptions: 0,  resolved: 0,  writeOffs: 0     },
  { date: 'May 5',  variance: 223800, exceptions: 24, resolved: 19, writeOffs: 4500  },
  { date: 'May 6',  variance: 156700, exceptions: 20, resolved: 20, writeOffs: 1800  },
  { date: 'May 7',  variance: 341200, exceptions: 35, resolved: 28, writeOffs: 8200  },
  { date: 'May 8',  variance: 112400, exceptions: 14, resolved: 13, writeOffs: 600   },
  { date: 'May 9',  variance: 88900,  exceptions: 11, resolved: 11, writeOffs: 0     },
  { date: 'May 10', variance: 0,      exceptions: 0,  resolved: 0,  writeOffs: 0     },
  { date: 'May 11', variance: 0,      exceptions: 0,  resolved: 0,  writeOffs: 0     },
  { date: 'May 12', variance: 192600, exceptions: 21, resolved: 17, writeOffs: 3100  },
  { date: 'May 13', variance: 267300, exceptions: 29, resolved: 24, writeOffs: 5600  },
  { date: 'May 14', variance: 448100, exceptions: 47, resolved: 38, writeOffs: 12400 },
  { date: 'May 15', variance: 135700, exceptions: 16, resolved: 14, writeOffs: 2200  },
  { date: 'May 16', variance: 210500, exceptions: 31, resolved: 28, writeOffs: 4100  },
  { date: 'May 17', variance: 892300, exceptions: 78, resolved: 65, writeOffs: 24800 },
  { date: 'May 18', variance: 178200, exceptions: 22, resolved: 22, writeOffs: 0     },
  { date: 'May 19', variance: 145600, exceptions: 15, resolved: 14, writeOffs: 1600  },
  { date: 'May 20', variance: 231400, exceptions: 27, resolved: 19, writeOffs: 5300  },
  { date: 'May 21', variance: 189700, exceptions: 24, resolved: 21, writeOffs: 3200  },
  { date: 'May 22', variance: 164900, exceptions: 19, resolved: 15, writeOffs: 2800  },
  { date: 'May 23', variance: 142500, exceptions: 18, resolved: 4,  writeOffs: 0     },
];

// ─── Top exceptions by financial exposure ─────────────────────────────────────

export const topExposureExceptions = [
  { id: 'exc-005', ref: 'EXC-005', title: 'Duplicate Nostro Entry',        currency: 'EUR', amount: 450000, severity: 'critical', status: 'open',        runName: 'EUR Nostro Control Tower',      age: 1  },
  { id: 'exc-002', ref: 'EXC-002', title: 'Unmatched FX Settlement',       currency: 'USD', amount: 8200,   severity: 'critical', status: 'in_progress', runName: 'Daily USD Ledger vs Nostro',    age: 1  },
  { id: 'exc-003', ref: 'EXC-003', title: 'TARGET2 Missing Counterpart',   currency: 'EUR', amount: 14200,  severity: 'medium',   status: 'open',        runName: 'EUR SWIFT Reconciliation',      age: 1  },
  { id: 'exc-001', ref: 'EXC-001', title: 'Amount Discrepancy — HSBC Wire',currency: 'USD', amount: 2150,   severity: 'high',     status: 'open',        runName: 'Daily USD Ledger vs Nostro',    age: 1  },
  { id: 'exc-004', ref: 'EXC-004', title: 'CHF Reference Mismatch',        currency: 'CHF', amount: 4500,   severity: 'low',      status: 'resolved',    runName: 'CHF Cross-Border Payments',     age: 2  },
  { id: 'exc-006', ref: 'EXC-006', title: 'GBP Value Date Difference',     currency: 'GBP', amount: 1200,   severity: 'low',      status: 'resolved',    runName: 'GBP Intraday Settlement',       age: 2  },
];

// ─── Write-off & adjustment activity ─────────────────────────────────────────

export const writeOffActivity = [
  { id: 'wo-001', date: '2026-05-23T08:00:00Z', type: 'write_off',   amount: 2150,  currency: 'USD', ref: 'EXC-001', description: 'Correspondent bank charge — HSBC Wire', requestedBy: 'Bob Martinez',   status: 'pending'  },
  { id: 'wo-002', date: '2026-05-22T12:30:00Z', type: 'manual_match',amount: 4500,  currency: 'CHF', ref: 'EXC-004', description: 'Reference format normalisation — CHF',  requestedBy: 'Bob Martinez',   status: 'approved' },
  { id: 'wo-003', date: '2026-05-22T15:45:00Z', type: 'adjustment',  amount: 1200,  currency: 'GBP', ref: 'EXC-006', description: 'Value date correction — GBP Intraday',  requestedBy: 'Carol Singh',    status: 'approved' },
  { id: 'wo-004', date: '2026-05-21T11:20:00Z', type: 'write_off',   amount: 5600,  currency: 'USD', ref: 'EXC-WO4', description: 'Fee write-off — USD Batch Wk21',         requestedBy: 'Alice Chen',     status: 'approved' },
  { id: 'wo-005', date: '2026-05-20T14:00:00Z', type: 'adjustment',  amount: 3200,  currency: 'EUR', ref: 'EXC-WO5', description: 'EUR rounding adjustment — SWIFT feed',   requestedBy: 'Dan Okafor',     status: 'rejected' },
  { id: 'wo-006', date: '2026-05-17T09:00:00Z', type: 'write_off',   amount: 24800, currency: 'USD', ref: 'EXC-WO6', description: 'Bulk write-off — USD Batch Wk21 spike',  requestedBy: 'Batch Scheduler',status: 'approved' },
];

// ─── Variance by currency pair ────────────────────────────────────────────────

export const varianceByCurrencyPair = [
  { pair: 'USD/EUR', variance: 87200,  transactions: 743  },
  { pair: 'USD/GBP', variance: 5600,   transactions: 320  },
  { pair: 'USD/CHF', variance: 31200,  transactions: 412  },
  { pair: 'USD/JPY', variance: 0,      transactions: 0    },
  { pair: 'USD/SGD', variance: 0,      transactions: 0    },
  { pair: 'USD/USD', variance: 142500, transactions: 1842 },
];

// ─── Analytics: 30-day match rate + throughput trend ─────────────────────────

export const analyticsMatchRateTrend = [
  { date: 'May 1',  rate: 93.1, sla: 95, throughput: 2820 },
  { date: 'May 2',  rate: 94.8, sla: 95, throughput: 1940 },
  { date: 'May 3',  rate: 0,    sla: 95, throughput: 0    },
  { date: 'May 4',  rate: 0,    sla: 95, throughput: 0    },
  { date: 'May 5',  rate: 95.2, sla: 95, throughput: 3120 },
  { date: 'May 6',  rate: 96.4, sla: 95, throughput: 2750 },
  { date: 'May 7',  rate: 92.8, sla: 95, throughput: 4380 },
  { date: 'May 8',  rate: 95.7, sla: 95, throughput: 2310 },
  { date: 'May 9',  rate: 97.1, sla: 95, throughput: 2180 },
  { date: 'May 10', rate: 0,    sla: 95, throughput: 0    },
  { date: 'May 11', rate: 0,    sla: 95, throughput: 0    },
  { date: 'May 12', rate: 94.3, sla: 95, throughput: 2960 },
  { date: 'May 13', rate: 95.9, sla: 95, throughput: 3240 },
  { date: 'May 14', rate: 91.5, sla: 95, throughput: 5610 },
  { date: 'May 15', rate: 96.2, sla: 95, throughput: 2470 },
  { date: 'May 16', rate: 94.2, sla: 95, throughput: 2820 },
  { date: 'May 17', rate: 98.7, sla: 95, throughput: 12450 },
  { date: 'May 18', rate: 96.8, sla: 95, throughput: 2104 },
  { date: 'May 19', rate: 97.1, sla: 95, throughput: 1842 },
  { date: 'May 20', rate: 95.9, sla: 95, throughput: 3120 },
  { date: 'May 21', rate: 96.4, sla: 95, throughput: 2680 },
  { date: 'May 22', rate: 94.7, sla: 95, throughput: 2540 },
  { date: 'May 23', rate: 95.6, sla: 95, throughput: 1842 },
];

// ─── Analytics: Exception severity distribution ───────────────────────────────

export const exceptionSeverityDistribution = [
  { severity: 'Critical', count: 2, resolved: 0,  color: 'hsl(var(--destructive))'           },
  { severity: 'High',     count: 1, resolved: 0,  color: 'hsl(var(--warning))'               },
  { severity: 'Medium',   count: 1, resolved: 0,  color: 'hsl(var(--primary))'               },
  { severity: 'Low',      count: 2, resolved: 2,  color: 'hsl(var(--muted-foreground))'      },
];

// ─── Analytics: Exception lifecycle 30d ──────────────────────────────────────

export const exceptionLifecycle30d = analyticsMatchRateTrend.map((d, i) => ({
  date:     d.date,
  created:  i === 6 ? 47 : i === 13 ? 38 : Math.round(Math.random() * 20 + 8),
  resolved: i === 6 ? 38 : i === 13 ? 30 : Math.round(Math.random() * 18 + 6),
  backlog:  Math.max(0, Math.round(Math.random() * 12 + 2)),
}));

// ─── Analytics: Run type performance ─────────────────────────────────────────

export const runTypePerformance = [
  { type: 'Standard',  runs: 5, completed: 4, failed: 0, avgMatchRate: 96.2, avgDurationMin: 31,  avgTx: 1274  },
  { type: 'Batch',     runs: 1, completed: 1, failed: 0, avgMatchRate: 98.7, avgDurationMin: 72,  avgTx: 12450 },
  { type: 'Nostro',    runs: 2, completed: 1, failed: 1, avgMatchRate: 96.3, avgDurationMin: 70,  avgTx: 2104  },
];

// ─── Analytics: Run duration scatter (duration vs match rate) ────────────────

export const runDurationScatter = mockRuns
  .filter(r => r.status === 'completed' && r.completedAt)
  .map(r => ({
    name:       r.name,
    duration:   Math.round((new Date(r.completedAt!).getTime() - new Date(r.createdAt).getTime()) / 60000),
    matchRate:  r.matchRate,
    totalTx:    r.totalTransactions,
    currency:   r.currency,
    type:       r.type,
  }));

// ─── Analytics: Processing stage timing (avg minutes) ────────────────────────

export const processStageTiming = [
  { stage: 'Ingestion',    avgMin: 3.2,  p95Min: 8.1,  color: '#6366f1' },
  { stage: 'Validation',   avgMin: 6.8,  p95Min: 14.3, color: '#14b8a6' },
  { stage: 'Matching',     avgMin: 18.4, p95Min: 42.7, color: 'hsl(var(--primary))' },
  { stage: 'Finalization', avgMin: 4.1,  p95Min: 9.6,  color: 'hsl(var(--success))' },
];

// ─── Analytics: SLA compliance by run type (last 30d) ────────────────────────

export const slaComplianceByType = [
  { type: 'Standard', withinSLA: 18, breached: 2 },
  { type: 'Batch',    withinSLA: 4,  breached: 1 },
  { type: 'Nostro',   withinSLA: 6,  breached: 2 },
];

// ─── Analytics: Top & slowest runs ────────────────────────────────────────────

export const topRunsByMatchRate = mockRuns
  .filter(r => r.status === 'completed' && r.matchRate > 0)
  .sort((a, b) => b.matchRate - a.matchRate)
  .slice(0, 5)
  .map(r => ({
    id: r.id, name: r.name, matchRate: r.matchRate,
    currency: r.currency, totalTx: r.totalTransactions,
  }));

export const slowestRuns = mockRuns
  .filter(r => r.status === 'completed' && r.completedAt)
  .map(r => ({
    id: r.id, name: r.name,
    duration: Math.round((new Date(r.completedAt!).getTime() - new Date(r.createdAt).getTime()) / 60000),
    totalTx: r.totalTransactions, currency: r.currency,
  }))
  .sort((a, b) => b.duration - a.duration)
  .slice(0, 5);

// ─── Nostro Accounts ─────────────────────────────────────────────────────────

export const mockNostroAccounts: NostroAccount[] = [
  {
    id: 'na-001', accountNumber: 'NOSTRO-USD-001', accountName: 'USD Nostro — JPMorgan NY',
    currency: 'USD', counterpartyBank: 'JPMorgan Chase', bic: 'CHASUS33',
    currentBalance: 12_450_000, pendingBalance: 12_680_000, overdraftLimit: 0,
    health: 'reconciled', pendingItemsCount: 3, breaksCount: 0,
    lastReconciled: '2026-05-23T06:00:00Z', lastStatementDate: '2026-05-23',
    openingBalance: 11_200_000, closingBalance: 12_450_000,
    totalDebits: 8_350_000, totalCredits: 9_600_000, country: 'US',
  },
  {
    id: 'na-002', accountNumber: 'NOSTRO-EUR-001', accountName: 'EUR Nostro — Deutsche Bank Frankfurt',
    currency: 'EUR', counterpartyBank: 'Deutsche Bank', bic: 'DEUTDEDB',
    currentBalance: 6_820_000, pendingBalance: 6_950_000, overdraftLimit: 500_000,
    health: 'breaks_detected', pendingItemsCount: 7, breaksCount: 3,
    lastReconciled: '2026-05-22T18:00:00Z', lastStatementDate: '2026-05-23',
    openingBalance: 7_100_000, closingBalance: 6_820_000,
    totalDebits: 4_280_000, totalCredits: 4_000_000, country: 'DE',
  },
  {
    id: 'na-003', accountNumber: 'NOSTRO-GBP-001', accountName: 'GBP Nostro — HSBC London',
    currency: 'GBP', counterpartyBank: 'HSBC Bank', bic: 'HBUKGB4B',
    currentBalance: 3_100_000, pendingBalance: 3_240_000, overdraftLimit: 250_000,
    health: 'pending_review', pendingItemsCount: 12, breaksCount: 1,
    lastReconciled: '2026-05-22T12:00:00Z', lastStatementDate: '2026-05-22',
    openingBalance: 3_000_000, closingBalance: 3_100_000,
    totalDebits: 1_900_000, totalCredits: 2_000_000, country: 'GB',
  },
  {
    id: 'na-004', accountNumber: 'NOSTRO-JPY-001', accountName: 'JPY Nostro — MUFG Tokyo',
    currency: 'JPY', counterpartyBank: 'MUFG Bank', bic: 'BOTKJPJT',
    currentBalance: 850_000_000, pendingBalance: 865_000_000, overdraftLimit: 0,
    health: 'reconciled', pendingItemsCount: 1, breaksCount: 0,
    lastReconciled: '2026-05-23T07:30:00Z', lastStatementDate: '2026-05-23',
    openingBalance: 820_000_000, closingBalance: 850_000_000,
    totalDebits: 320_000_000, totalCredits: 350_000_000, country: 'JP',
  },
  {
    id: 'na-005', accountNumber: 'NOSTRO-SGD-001', accountName: 'SGD Nostro — DBS Singapore',
    currency: 'SGD', counterpartyBank: 'DBS Bank', bic: 'DBSSSGSG',
    currentBalance: 4_750_000, pendingBalance: 4_810_000, overdraftLimit: 200_000,
    health: 'breaks_detected', pendingItemsCount: 5, breaksCount: 2,
    lastReconciled: '2026-05-22T20:00:00Z', lastStatementDate: '2026-05-23',
    openingBalance: 4_900_000, closingBalance: 4_750_000,
    totalDebits: 2_150_000, totalCredits: 2_000_000, country: 'SG',
  },
  {
    id: 'na-006', accountNumber: 'NOSTRO-CHF-001', accountName: 'CHF Nostro — UBS Zurich',
    currency: 'CHF', counterpartyBank: 'UBS AG', bic: 'UBSWCHZH',
    currentBalance: 1_980_000, pendingBalance: 2_050_000, overdraftLimit: 100_000,
    health: 'reconciled', pendingItemsCount: 2, breaksCount: 0,
    lastReconciled: '2026-05-23T05:00:00Z', lastStatementDate: '2026-05-23',
    openingBalance: 1_850_000, closingBalance: 1_980_000,
    totalDebits: 870_000, totalCredits: 1_000_000, country: 'CH',
  },
];

// ─── Nostro Transactions ──────────────────────────────────────────────────────

export const mockNostroTransactions: NostroTransaction[] = [
  // na-001 USD / JPMorgan
  { id: 'nt-001', accountId: 'na-001', swiftRef: 'MT202-250523-0001', msgType: 'MT202', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 1_500_000, credit: null, runningBalance: 11_950_000, currency: 'USD', counterparty: 'Citibank NA', description: 'Interbank Cover Payment – USD Settlement', status: 'matched', reconciliationRef: 'REC-2026-05-23-001' },
  { id: 'nt-002', accountId: 'na-001', swiftRef: 'MT910-250523-0002', msgType: 'MT910', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: null, credit: 2_000_000, runningBalance: 13_950_000, currency: 'USD', counterparty: 'Bank of America', description: 'Credit Confirmation – Trade Finance Proceeds', status: 'matched', reconciliationRef: 'REC-2026-05-23-002' },
  { id: 'nt-003', accountId: 'na-001', swiftRef: 'MT900-250523-0003', msgType: 'MT900', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 750_000, credit: null, runningBalance: 13_200_000, currency: 'USD', counterparty: 'Wells Fargo', description: 'Debit Confirmation – Vendor Settlement', status: 'matched' },
  { id: 'nt-004', accountId: 'na-001', swiftRef: 'MT210-250523-0004', msgType: 'MT210', valueDate: '2026-05-24', bookingDate: '2026-05-23', debit: null, credit: 500_000, runningBalance: 13_700_000, currency: 'USD', counterparty: 'Goldman Sachs', description: 'Notice to Receive – FX Proceeds T+1', status: 'pending' },
  { id: 'nt-005', accountId: 'na-001', swiftRef: 'MT202-250522-0099', msgType: 'MT202', valueDate: '2026-05-22', bookingDate: '2026-05-22', debit: 1_250_000, credit: null, runningBalance: 12_450_000, currency: 'USD', counterparty: 'JPMorgan Chase', description: 'USD Funding Transfer – Internal Pool', status: 'matched' },
  // na-002 EUR / Deutsche Bank
  { id: 'nt-006', accountId: 'na-002', swiftRef: 'MT202-250523-0010', msgType: 'MT202', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 2_000_000, credit: null, runningBalance: 5_100_000, currency: 'EUR', counterparty: 'BNP Paribas', description: 'TARGET2 Settlement – Bond Purchase', status: 'unmatched' },
  { id: 'nt-007', accountId: 'na-002', swiftRef: 'MT910-250523-0011', msgType: 'MT910', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: null, credit: 1_720_000, runningBalance: 6_820_000, currency: 'EUR', counterparty: 'Société Générale', description: 'Credit Confirmation – FX Swap Leg 1', status: 'matched', reconciliationRef: 'REC-2026-05-23-010' },
  { id: 'nt-008', accountId: 'na-002', swiftRef: 'MT940-250522-0050', msgType: 'MT940', valueDate: '2026-05-22', bookingDate: '2026-05-22', debit: 280_000, credit: null, runningBalance: 7_100_000, currency: 'EUR', counterparty: 'ECB', description: 'MT940 Statement Debit – Reserve Requirement', status: 'queried' },
  { id: 'nt-009', accountId: 'na-002', swiftRef: 'MT202-250523-0012', msgType: 'MT202', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 450_000, credit: null, runningBalance: 6_370_000, currency: 'EUR', counterparty: 'ING Bank', description: 'EUR Payment – Short-term Loan Repayment', status: 'unmatched' },
  // na-003 GBP / HSBC
  { id: 'nt-010', accountId: 'na-003', swiftRef: 'MT900-250523-0020', msgType: 'MT900', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 400_000, credit: null, runningBalance: 2_700_000, currency: 'GBP', counterparty: 'Barclays Bank', description: 'Debit Confirmation – CHAPS Payment', status: 'matched' },
  { id: 'nt-011', accountId: 'na-003', swiftRef: 'MT210-250523-0021', msgType: 'MT210', valueDate: '2026-05-24', bookingDate: '2026-05-23', debit: null, credit: 800_000, runningBalance: 3_500_000, currency: 'GBP', counterparty: 'Lloyds Bank', description: 'Notice to Receive – Gilt Settlement T+1', status: 'pending' },
  { id: 'nt-012', accountId: 'na-003', swiftRef: 'MT202-250522-0070', msgType: 'MT202', valueDate: '2026-05-22', bookingDate: '2026-05-22', debit: 200_000, credit: null, runningBalance: 3_100_000, currency: 'GBP', counterparty: 'Standard Chartered', description: 'Interbank Cover – Trade Finance', status: 'queried' },
  // na-004 JPY / MUFG
  { id: 'nt-013', accountId: 'na-004', swiftRef: 'MT202-250523-0030', msgType: 'MT202', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 150_000_000, credit: null, runningBalance: 700_000_000, currency: 'JPY', counterparty: 'Mizuho Bank', description: 'JPY Settlement – Bond Redemption', status: 'matched', reconciliationRef: 'REC-2026-05-23-030' },
  { id: 'nt-014', accountId: 'na-004', swiftRef: 'MT910-250523-0031', msgType: 'MT910', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: null, credit: 200_000_000, runningBalance: 900_000_000, currency: 'JPY', counterparty: 'SMBC', description: 'Credit Confirmation – FX Swap Proceed', status: 'matched' },
  // na-005 SGD / DBS
  { id: 'nt-015', accountId: 'na-005', swiftRef: 'MT202-250523-0040', msgType: 'MT202', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 500_000, credit: null, runningBalance: 4_250_000, currency: 'SGD', counterparty: 'OCBC Bank', description: 'SGD Cover Payment – Corp Bond Settlement', status: 'unmatched' },
  { id: 'nt-016', accountId: 'na-005', swiftRef: 'MT900-250523-0041', msgType: 'MT900', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 350_000, credit: null, runningBalance: 3_900_000, currency: 'SGD', counterparty: 'UOB', description: 'Debit Confirmation – MAS Settlement', status: 'matched' },
  { id: 'nt-017', accountId: 'na-005', swiftRef: 'MT210-250524-0042', msgType: 'MT210', valueDate: '2026-05-24', bookingDate: '2026-05-23', debit: null, credit: 850_000, runningBalance: 4_750_000, currency: 'SGD', counterparty: 'Citibank SG', description: 'Notice to Receive – FX Hedge Proceeds', status: 'pending' },
  // na-006 CHF / UBS
  { id: 'nt-018', accountId: 'na-006', swiftRef: 'MT202-250523-0050', msgType: 'MT202', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: 200_000, credit: null, runningBalance: 1_780_000, currency: 'CHF', counterparty: 'Credit Suisse', description: 'CHF Settlement – Equity Purchase', status: 'matched' },
  { id: 'nt-019', accountId: 'na-006', swiftRef: 'MT910-250523-0051', msgType: 'MT910', valueDate: '2026-05-23', bookingDate: '2026-05-23', debit: null, credit: 200_000, runningBalance: 1_980_000, currency: 'CHF', counterparty: 'Swiss National Bank', description: 'Credit Confirmation – SNB Reserve Placement', status: 'matched' },
];

// ─── Balance history (sparkline data per account, last 14 days) ───────────────

export const mockAccountBalanceHistory: Record<string, { date: string; balance: number }[]> = {
  'na-001': [
    { date: '05-10', balance: 9_800_000 }, { date: '05-11', balance: 10_100_000 },
    { date: '05-12', balance: 10_450_000 }, { date: '05-13', balance: 10_200_000 },
    { date: '05-14', balance: 10_800_000 }, { date: '05-15', balance: 11_100_000 },
    { date: '05-16', balance: 11_050_000 }, { date: '05-17', balance: 11_400_000 },
    { date: '05-18', balance: 11_200_000 }, { date: '05-19', balance: 11_750_000 },
    { date: '05-20', balance: 11_900_000 }, { date: '05-21', balance: 12_000_000 },
    { date: '05-22', balance: 11_800_000 }, { date: '05-23', balance: 12_450_000 },
  ],
  'na-002': [
    { date: '05-10', balance: 7_600_000 }, { date: '05-11', balance: 7_450_000 },
    { date: '05-12', balance: 7_300_000 }, { date: '05-13', balance: 7_500_000 },
    { date: '05-14', balance: 7_400_000 }, { date: '05-15', balance: 7_200_000 },
    { date: '05-16', balance: 7_350_000 }, { date: '05-17', balance: 7_100_000 },
    { date: '05-18', balance: 7_000_000 }, { date: '05-19', balance: 6_900_000 },
    { date: '05-20', balance: 7_100_000 }, { date: '05-21', balance: 7_200_000 },
    { date: '05-22', balance: 7_100_000 }, { date: '05-23', balance: 6_820_000 },
  ],
  'na-003': [
    { date: '05-10', balance: 2_800_000 }, { date: '05-11', balance: 2_900_000 },
    { date: '05-12', balance: 3_000_000 }, { date: '05-13', balance: 2_950_000 },
    { date: '05-14', balance: 3_100_000 }, { date: '05-15', balance: 3_050_000 },
    { date: '05-16', balance: 3_000_000 }, { date: '05-17', balance: 3_150_000 },
    { date: '05-18', balance: 3_100_000 }, { date: '05-19', balance: 3_050_000 },
    { date: '05-20', balance: 3_200_000 }, { date: '05-21', balance: 3_150_000 },
    { date: '05-22', balance: 3_000_000 }, { date: '05-23', balance: 3_100_000 },
  ],
  'na-004': [
    { date: '05-10', balance: 780_000_000 }, { date: '05-11', balance: 800_000_000 },
    { date: '05-12', balance: 810_000_000 }, { date: '05-13', balance: 790_000_000 },
    { date: '05-14', balance: 820_000_000 }, { date: '05-15', balance: 815_000_000 },
    { date: '05-16', balance: 830_000_000 }, { date: '05-17', balance: 820_000_000 },
    { date: '05-18', balance: 840_000_000 }, { date: '05-19', balance: 835_000_000 },
    { date: '05-20', balance: 840_000_000 }, { date: '05-21', balance: 850_000_000 },
    { date: '05-22', balance: 820_000_000 }, { date: '05-23', balance: 850_000_000 },
  ],
  'na-005': [
    { date: '05-10', balance: 5_100_000 }, { date: '05-11', balance: 5_050_000 },
    { date: '05-12', balance: 4_950_000 }, { date: '05-13', balance: 5_000_000 },
    { date: '05-14', balance: 4_900_000 }, { date: '05-15', balance: 4_850_000 },
    { date: '05-16', balance: 4_900_000 }, { date: '05-17', balance: 4_950_000 },
    { date: '05-18', balance: 4_850_000 }, { date: '05-19', balance: 4_900_000 },
    { date: '05-20', balance: 4_800_000 }, { date: '05-21', balance: 4_820_000 },
    { date: '05-22', balance: 4_900_000 }, { date: '05-23', balance: 4_750_000 },
  ],
  'na-006': [
    { date: '05-10', balance: 1_700_000 }, { date: '05-11', balance: 1_750_000 },
    { date: '05-12', balance: 1_800_000 }, { date: '05-13', balance: 1_780_000 },
    { date: '05-14', balance: 1_820_000 }, { date: '05-15', balance: 1_850_000 },
    { date: '05-16', balance: 1_830_000 }, { date: '05-17', balance: 1_870_000 },
    { date: '05-18', balance: 1_850_000 }, { date: '05-19', balance: 1_900_000 },
    { date: '05-20', balance: 1_920_000 }, { date: '05-21', balance: 1_950_000 },
    { date: '05-22', balance: 1_960_000 }, { date: '05-23', balance: 1_980_000 },
  ],
};

// ─── Nostro: 30-day match-rate trend ─────────────────────────────────────────

const nostro30d = Array.from({ length: 30 }, (_, i) => {
  const d = new Date('2026-04-24'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
});

export const nostroMatchRateTrend30d = nostro30d.map((date, i) => ({
  date,
  matchRate: +(93 + Math.sin(i / 5) * 2.5 + (i > 20 ? 1 : 0)).toFixed(1),
  target: 95,
  volume:  Math.round(280 + Math.sin(i / 3) * 80 + (i === 10 ? 200 : 0)),
}));

// ─── Nostro: 8-week SLA compliance trend ─────────────────────────────────────

export const nostroSLATrend8w = [
  { week: 'W18', swiftConf: 96.8, breakRes: 89.2, feedIngest: 99.5, matching: 93.8, escalation: 98.4 },
  { week: 'W19', swiftConf: 97.1, breakRes: 91.0, feedIngest: 99.8, matching: 94.5, escalation: 99.0 },
  { week: 'W20', swiftConf: 95.4, breakRes: 87.6, feedIngest: 98.9, matching: 92.1, escalation: 97.8 },
  { week: 'W21', swiftConf: 98.2, breakRes: 90.3, feedIngest: 100,  matching: 95.8, escalation: 99.5 },
  { week: 'W22', swiftConf: 96.0, breakRes: 88.9, feedIngest: 99.6, matching: 93.2, escalation: 98.1 },
  { week: 'W23', swiftConf: 97.5, breakRes: 91.8, feedIngest: 99.9, matching: 94.8, escalation: 99.2 },
  { week: 'W24', swiftConf: 97.2, breakRes: 88.4, feedIngest: 99.8, matching: 94.1, escalation: 99.2 },
  { week: 'W25', swiftConf: 98.0, breakRes: 92.1, feedIngest: 100,  matching: 95.3, escalation: 99.6 },
];

// ─── Nostro: break amounts by account ────────────────────────────────────────

export const nostroBreaksByAccount = [
  { account: 'EUR/Deutsche', breakAmt: 450_000, currency: 'EUR', count: 3 },
  { account: 'SGD/DBS',      breakAmt: 500_000, currency: 'SGD', count: 2 },
  { account: 'GBP/HSBC',     breakAmt: 140_000, currency: 'GBP', count: 1 },
  { account: 'CHF/UBS',      breakAmt: 70_000,  currency: 'CHF', count: 0 },
  { account: 'USD/JPMorgan', breakAmt: 1_250,   currency: 'USD', count: 0 },
  { account: 'JPY/MUFG',     breakAmt: 0,       currency: 'JPY', count: 0 },
];

// ─── Nostro: intraday SWIFT message volumes (today) ──────────────────────────

export const nostroIntradaySWIFT = [
  { time: '05:00', mt940: 12, mt202: 8,  mt910: 5,  mt900: 3  },
  { time: '06:00', mt940: 28, mt202: 22, mt910: 14, mt900: 9  },
  { time: '07:00', mt940: 45, mt202: 38, mt910: 27, mt900: 18 },
  { time: '08:00', mt940: 89, mt202: 74, mt910: 51, mt900: 34 },
  { time: '09:00', mt940: 112,mt202: 98, mt910: 72, mt900: 48 },
  { time: '10:00', mt940: 78, mt202: 65, mt910: 49, mt900: 31 },
  { time: '11:00', mt940: 54, mt202: 44, mt910: 33, mt900: 22 },
  { time: '12:00', mt940: 38, mt202: 31, mt910: 21, mt900: 14 },
];

// ─── Suspense: extended item list ─────────────────────────────────────────────

export const mockSuspenseItemsExtended: SuspenseItem[] = [
  { id: 'sus-001', transactionId: 'TX-2026-05221',  runId: 'run-001', amount: 32_100,  currency: 'USD', ageingDays: 1,  assigneeId: 'u2', assigneeName: 'Bob Martinez',   status: 'pending',   category: 'FX Settlement',   createdAt: '2026-05-22T14:00:00Z' },
  { id: 'sus-002', transactionId: 'TX-2026-05074',  runId: 'run-002', amount: 8_900,   currency: 'EUR', ageingDays: 3,  assigneeId: 'u4', assigneeName: 'Dan Okafor',     status: 'pending',   category: 'SEPA Return',      createdAt: '2026-05-20T09:00:00Z' },
  { id: 'sus-003', transactionId: 'TX-2026-04891',  runId: 'run-007', amount: 125_000, currency: 'USD', ageingDays: 6,  assigneeId: undefined, assigneeName: undefined,   status: 'pending',   category: 'Wire Transfer',    createdAt: '2026-05-17T02:00:00Z' },
  { id: 'sus-004', transactionId: 'TX-2026-04892',  runId: 'run-007', amount: 4_200,   currency: 'USD', ageingDays: 6,  assigneeId: 'u7', assigneeName: 'Grace Thompson', status: 'resolved',  category: 'ACH Payment',      createdAt: '2026-05-17T02:00:00Z', resolvedAt: '2026-05-22T10:00:00Z' },
  { id: 'sus-005', transactionId: 'TX-2026-05390',  runId: 'run-008', amount: 67_500,  currency: 'EUR', ageingDays: 0,  assigneeId: 'u4', assigneeName: 'Dan Okafor',     status: 'pending',   category: 'Nostro Funding',   createdAt: '2026-05-23T05:00:00Z' },
  { id: 'sus-006', transactionId: 'TX-2026-05182',  runId: 'run-005', amount: 9_800,   currency: 'CHF', ageingDays: 1,  assigneeId: undefined, assigneeName: undefined,   status: 'escalated', category: 'Cross-Border',     createdAt: '2026-05-22T09:00:00Z' },
  { id: 'sus-007', transactionId: 'TX-2026-05031',  runId: 'run-003', amount: 47_200,  currency: 'GBP', ageingDays: 4,  assigneeId: 'u2', assigneeName: 'Bob Martinez',   status: 'pending',   category: 'Correspondent',    createdAt: '2026-05-19T11:00:00Z' },
  { id: 'sus-008', transactionId: 'TX-2026-04756',  runId: 'run-004', amount: 3_400,   currency: 'EUR', ageingDays: 9,  assigneeId: 'u4', assigneeName: 'Dan Okafor',     status: 'escalated', category: 'SEPA Return',      createdAt: '2026-05-14T07:00:00Z' },
  { id: 'sus-009', transactionId: 'TX-2026-05311',  runId: 'run-006', amount: 220_000, currency: 'USD', ageingDays: 2,  assigneeId: 'u7', assigneeName: 'Grace Thompson', status: 'pending',   category: 'Wire Transfer',    createdAt: '2026-05-21T16:00:00Z' },
  { id: 'sus-010', transactionId: 'TX-2026-04601',  runId: 'run-002', amount: 15_600,  currency: 'JPY', ageingDays: 12, assigneeId: undefined, assigneeName: undefined,   status: 'escalated', category: 'FX Settlement',    createdAt: '2026-05-11T04:00:00Z' },
  { id: 'sus-011', transactionId: 'TX-2026-05248',  runId: 'run-008', amount: 5_750,   currency: 'CHF', ageingDays: 1,  assigneeId: 'u2', assigneeName: 'Bob Martinez',   status: 'resolved',  category: 'Internal Transfer',createdAt: '2026-05-22T08:00:00Z', resolvedAt: '2026-05-23T09:00:00Z' },
  { id: 'sus-012', transactionId: 'TX-2026-05195',  runId: 'run-007', amount: 82_300,  currency: 'EUR', ageingDays: 5,  assigneeId: 'u4', assigneeName: 'Dan Okafor',     status: 'pending',   category: 'Nostro Funding',   createdAt: '2026-05-18T12:00:00Z' },
  { id: 'sus-013', transactionId: 'TX-2026-05041',  runId: 'run-003', amount: 11_800,  currency: 'GBP', ageingDays: 7,  assigneeId: 'u7', assigneeName: 'Grace Thompson', status: 'pending',   category: 'Correspondent',    createdAt: '2026-05-16T13:00:00Z' },
  { id: 'sus-014', transactionId: 'TX-2026-05362',  runId: 'run-009', amount: 28_400,  currency: 'USD', ageingDays: 0,  assigneeId: 'u2', assigneeName: 'Bob Martinez',   status: 'resolved',  category: 'ACH Payment',      createdAt: '2026-05-23T01:00:00Z', resolvedAt: '2026-05-23T10:00:00Z' },
  { id: 'sus-015', transactionId: 'TX-2026-04822',  runId: 'run-001', amount: 195_000, currency: 'USD', ageingDays: 8,  assigneeId: undefined, assigneeName: undefined,   status: 'escalated', category: 'Wire Transfer',    createdAt: '2026-05-15T06:00:00Z' },
];

// ─── Suspense: 14-day resolution vs creation trend ────────────────────────────

const sus14d = Array.from({ length: 14 }, (_, i) => {
  const d = new Date('2026-05-10'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
});

export const suspenseResolutionTrend = sus14d.map((date, i) => ({
  date,
  created:  Math.round(3 + Math.sin(i / 2.5) * 1.5 + (i === 6 ? 5 : 0)),
  resolved: Math.round(2 + Math.cos(i / 2.5) * 1.2 + (i > 8 ? 2 : 0)),
  escalated:Math.round(0.4 + Math.sin(i / 3) * 0.3),
}));

// ─── Suspense: exposure by currency ──────────────────────────────────────────

export const suspenseExposureByCurrency = [
  { currency: 'USD', pending: 442_800, escalated: 195_000, resolved: 32_500 },
  { currency: 'EUR', pending: 163_600, escalated: 3_400,   resolved: 8_900  },
  { currency: 'GBP', pending: 59_000,  escalated: 0,       resolved: 0      },
  { currency: 'CHF', pending: 9_800,   escalated: 9_800,   resolved: 5_750  },
  { currency: 'JPY', pending: 0,       escalated: 15_600,  resolved: 0      },
];

// ─── Suspense: 8-week category volume trend ───────────────────────────────────

export const suspenseCategoryTrend = [
  { week: 'W18', 'Wire Transfer': 8,  'FX Settlement': 4, 'SEPA Return': 3, 'Nostro Funding': 2, 'Other': 3 },
  { week: 'W19', 'Wire Transfer': 5,  'FX Settlement': 6, 'SEPA Return': 2, 'Nostro Funding': 4, 'Other': 2 },
  { week: 'W20', 'Wire Transfer': 11, 'FX Settlement': 3, 'SEPA Return': 5, 'Nostro Funding': 3, 'Other': 1 },
  { week: 'W21', 'Wire Transfer': 4,  'FX Settlement': 7, 'SEPA Return': 1, 'Nostro Funding': 5, 'Other': 4 },
  { week: 'W22', 'Wire Transfer': 9,  'FX Settlement': 5, 'SEPA Return': 4, 'Nostro Funding': 2, 'Other': 2 },
  { week: 'W23', 'Wire Transfer': 6,  'FX Settlement': 4, 'SEPA Return': 3, 'Nostro Funding': 6, 'Other': 3 },
  { week: 'W24', 'Wire Transfer': 12, 'FX Settlement': 8, 'SEPA Return': 2, 'Nostro Funding': 4, 'Other': 1 },
  { week: 'W25', 'Wire Transfer': 7,  'FX Settlement': 3, 'SEPA Return': 4, 'Nostro Funding': 3, 'Other': 2 },
];

// ─── Alerts: extended alert list (15 items) ───────────────────────────────────

export interface NostroAlertExtended extends NostroAlert {
  assigneeId?:      string;
  assigneeName?:    string;
  slaHours?:        number;
  elapsedHours?:    number;
  acknowledgedAt?:  string;
  notes?:           string;
  resolvedBy?:      string;
}

export const mockNostroAlertsExtended: NostroAlertExtended[] = [
  { id: 'nal-001', title: 'Duplicate Entry Detected',       description: 'EUR 450,000 appears twice in Deutsche ECB Nostro statement — possible double-posting from SWIFT MT940.',       severity: 'critical', status: 'open',         category: 'Duplicate',         nostroAccount: 'EUR/Deutsche', currency: 'EUR', amount: 450_000, createdAt: '2026-05-23T05:20:00Z', raisedAt: '2026-05-23T05:20:00Z', slaHours: 4,  elapsedHours: 2.8, assigneeId: 'u2', assigneeName: 'Bob Martinez',   escalated: false },
  { id: 'nal-002', title: 'Late SWIFT Confirmation',        description: 'USD 215,000 wire to JPMorgan confirmation overdue by 2.5 hours. MT910 expected but not received.',            severity: 'critical', status: 'acknowledged', category: 'Feed Timeout',      nostroAccount: 'USD/JPMorgan', currency: 'USD', amount: 215_000, createdAt: '2026-05-23T04:00:00Z', raisedAt: '2026-05-23T04:00:00Z', slaHours: 4,  elapsedHours: 4.3, assigneeId: 'u4', assigneeName: 'Dan Okafor',     escalated: true,  acknowledgedAt: '2026-05-23T04:30:00Z' },
  { id: 'nal-003', title: 'MUFG Feed Ingestion Delay',      description: 'MUFG SFTP feed is 45 minutes behind schedule. Last successful ingest was T-1. Possible connectivity issue.',  severity: 'warning',  status: 'open',         category: 'Feed Timeout',      nostroAccount: 'JPY/MUFG',     currency: 'JPY', amount: 0,       createdAt: '2026-05-23T07:45:00Z', raisedAt: '2026-05-23T07:45:00Z', slaHours: 6,  elapsedHours: 0.7, assigneeId: undefined, assigneeName: undefined,         escalated: false },
  { id: 'nal-004', title: 'FX Rate Deviation',              description: 'EUR/USD rate applied deviates >0.5% from live market rate. 3 FX settlement transactions affected.',           severity: 'info',     status: 'resolved',     category: 'FX Deviation',      nostroAccount: 'EUR/Deutsche', currency: 'EUR', amount: 38_400,  createdAt: '2026-05-22T14:00:00Z', raisedAt: '2026-05-22T14:00:00Z', slaHours: 8,  elapsedHours: 1.0, assigneeId: 'u7', assigneeName: 'Grace Thompson', escalated: false, resolvedAt: '2026-05-22T15:00:00Z', resolvedBy: 'Grace Thompson', notes: 'Rate corrected and retried.' },
  { id: 'nal-005', title: 'SGD Match Rate at 0%',           description: 'DBS SGD nostro account match rate dropped to 0% for this run. No MT940 received from counterparty.',         severity: 'critical', status: 'open',         category: 'Variance',          nostroAccount: 'SGD/DBS',      currency: 'SGD', amount: 500_000, createdAt: '2026-05-22T22:00:00Z', raisedAt: '2026-05-22T22:00:00Z', slaHours: 8,  elapsedHours: 9.3, assigneeId: 'u4', assigneeName: 'Dan Okafor',     escalated: true  },
  { id: 'nal-006', title: 'CHF Variance >Fr 70K',           description: 'UBS CHF account shows Fr 70,400 unmatched variance. Possible cut-off timing difference on CHF RTGS.',         severity: 'critical', status: 'open',         category: 'Variance',          nostroAccount: 'CHF/UBS',      currency: 'CHF', amount: 70_400,  createdAt: '2026-05-23T06:10:00Z', raisedAt: '2026-05-23T06:10:00Z', slaHours: 4,  elapsedHours: 1.2, assigneeId: undefined, assigneeName: undefined,         escalated: false },
  { id: 'nal-007', title: 'GBP CHAPS Parse Error',          description: 'HSBC GBP MT940 statement line 142 failed schema validation. Transaction amount field contains non-numeric.', severity: 'warning',  status: 'open',         category: 'Parse Error',       nostroAccount: 'GBP/HSBC',     currency: 'GBP', amount: 0,       createdAt: '2026-05-23T03:15:00Z', raisedAt: '2026-05-23T03:15:00Z', slaHours: 6,  elapsedHours: 5.1, assigneeId: 'u2', assigneeName: 'Bob Martinez',   escalated: false },
  { id: 'nal-008', title: 'USD Wire SLA Breach',            description: 'JPMorgan USD wire reconciliation SLA of 4h breached. 2 transactions pending match for >6 hours.',            severity: 'critical', status: 'open',         category: 'SLA Breach',        nostroAccount: 'USD/JPMorgan', currency: 'USD', amount: 182_500, createdAt: '2026-05-23T01:00:00Z', raisedAt: '2026-05-23T01:00:00Z', slaHours: 4,  elapsedHours: 7.4, assigneeId: undefined, assigneeName: undefined,         escalated: true  },
  { id: 'nal-009', title: 'EUR Threshold Breach',           description: 'Single EUR transaction exceeds monitoring threshold of €400K. Requires senior approval before settlement.', severity: 'warning',  status: 'acknowledged', category: 'Threshold Breach',  nostroAccount: 'EUR/Deutsche', currency: 'EUR', amount: 425_000, createdAt: '2026-05-23T08:00:00Z', raisedAt: '2026-05-23T08:00:00Z', slaHours: 6,  elapsedHours: 0.4, assigneeId: 'u7', assigneeName: 'Grace Thompson', escalated: false, acknowledgedAt: '2026-05-23T08:10:00Z' },
  { id: 'nal-010', title: 'SWIFT Network Connectivity',     description: 'Intermittent SWIFT Alliance Access connectivity. 3 messages in retry queue. Failover not yet triggered.',  severity: 'warning',  status: 'open',         category: 'Connectivity',      nostroAccount: undefined,      currency: undefined, amount: 0, createdAt: '2026-05-23T07:00:00Z', raisedAt: '2026-05-23T07:00:00Z', slaHours: 2,  elapsedHours: 1.4, assigneeId: 'u4', assigneeName: 'Dan Okafor',     escalated: false },
  { id: 'nal-011', title: 'JPY Nostro Unmatched Debit',     description: 'MUFG JPY account shows ¥2.1M unmatched debit. No corresponding payment instruction found in system.',       severity: 'critical', status: 'open',         category: 'Variance',          nostroAccount: 'JPY/MUFG',     currency: 'JPY', amount: 2_100_000,createdAt: '2026-05-22T18:00:00Z', raisedAt: '2026-05-22T18:00:00Z', slaHours: 4,  elapsedHours: 14.4,assigneeId: 'u2', assigneeName: 'Bob Martinez',   escalated: true  },
  { id: 'nal-012', title: 'MT202 Sequence Gap',             description: 'SWIFT MT202 message sequence 00122 missing from Deutsche feed. Possible missed settlement instruction.',     severity: 'warning',  status: 'acknowledged', category: 'Parse Error',       nostroAccount: 'EUR/Deutsche', currency: 'EUR', amount: 0,       createdAt: '2026-05-23T05:50:00Z', raisedAt: '2026-05-23T05:50:00Z', slaHours: 6,  elapsedHours: 2.6, assigneeId: 'u7', assigneeName: 'Grace Thompson', escalated: false, acknowledgedAt: '2026-05-23T06:00:00Z' },
  { id: 'nal-013', title: 'SGD Funding Shortfall',          description: 'DBS SGD nostro account balance below minimum funding threshold of SGD 2M by SGD 350,000.',                  severity: 'warning',  status: 'open',         category: 'Threshold Breach',  nostroAccount: 'SGD/DBS',      currency: 'SGD', amount: 350_000, createdAt: '2026-05-23T09:00:00Z', raisedAt: '2026-05-23T09:00:00Z', slaHours: 3,  elapsedHours: 0.2, assigneeId: undefined, assigneeName: undefined,         escalated: false },
  { id: 'nal-014', title: 'Beneficiary Screening Flag',     description: 'AML watchlist hit on outbound GBP transfer beneficiary. Transaction auto-held pending compliance review.',  severity: 'critical', status: 'open',         category: 'Compliance',        nostroAccount: 'GBP/HSBC',     currency: 'GBP', amount: 95_000,  createdAt: '2026-05-23T08:45:00Z', raisedAt: '2026-05-23T08:45:00Z', slaHours: 2,  elapsedHours: 0.6, assigneeId: 'u4', assigneeName: 'Dan Okafor',     escalated: false },
  { id: 'nal-015', title: 'USD Reconciliation Complete',    description: 'All JPMorgan USD MT940 entries matched successfully. No exceptions or variances found.',                     severity: 'info',     status: 'resolved',     category: 'Variance',          nostroAccount: 'USD/JPMorgan', currency: 'USD', amount: 0,       createdAt: '2026-05-23T07:30:00Z', raisedAt: '2026-05-23T07:30:00Z', slaHours: 8,  elapsedHours: 0.5, assigneeId: 'u7', assigneeName: 'Grace Thompson', escalated: false, resolvedAt: '2026-05-23T08:00:00Z', resolvedBy: 'Grace Thompson' },
];

// ─── Alerts: 14-day daily volume trend ───────────────────────────────────────

const alertTrendDays = Array.from({ length: 14 }, (_, i) => {
  const d = new Date('2026-05-10'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
});

export const alertsTrend14d = alertTrendDays.map((date, i) => ({
  date,
  critical: Math.round(2 + Math.sin(i / 2.2) * 1.5 + (i === 8 ? 3 : 0)),
  warning:  Math.round(4 + Math.cos(i / 2.8) * 2   + (i === 5 ? 2 : 0)),
  info:     Math.round(2 + Math.sin(i / 3.5) * 1   + (i > 10 ? 1 : 0)),
}));

// ─── Alerts: 8-week category stacked volume ───────────────────────────────────

export const alertsCategoryTrend8w = [
  { week: 'W18', Variance: 5, 'Feed Timeout': 3, 'SLA Breach': 2, 'Parse Error': 2, 'Connectivity': 1, Other: 2 },
  { week: 'W19', Variance: 3, 'Feed Timeout': 4, 'SLA Breach': 1, 'Parse Error': 3, 'Connectivity': 2, Other: 1 },
  { week: 'W20', Variance: 7, 'Feed Timeout': 2, 'SLA Breach': 3, 'Parse Error': 1, 'Connectivity': 1, Other: 3 },
  { week: 'W21', Variance: 4, 'Feed Timeout': 5, 'SLA Breach': 2, 'Parse Error': 2, 'Connectivity': 3, Other: 1 },
  { week: 'W22', Variance: 6, 'Feed Timeout': 3, 'SLA Breach': 4, 'Parse Error': 1, 'Connectivity': 2, Other: 2 },
  { week: 'W23', Variance: 3, 'Feed Timeout': 6, 'SLA Breach': 1, 'Parse Error': 4, 'Connectivity': 1, Other: 1 },
  { week: 'W24', Variance: 8, 'Feed Timeout': 4, 'SLA Breach': 3, 'Parse Error': 2, 'Connectivity': 2, Other: 2 },
  { week: 'W25', Variance: 5, 'Feed Timeout': 3, 'SLA Breach': 2, 'Parse Error': 2, 'Connectivity': 1, Other: 2 },
];

// ─── Alerts: SLA status per type ─────────────────────────────────────────────

export const alertsSLAByCategory = [
  { category: 'Variance',        slaHours: 4,  avgResolutionH: 6.2,  breachRate: 42 },
  { category: 'Feed Timeout',    slaHours: 6,  avgResolutionH: 3.8,  breachRate: 18 },
  { category: 'SLA Breach',      slaHours: 4,  avgResolutionH: 7.5,  breachRate: 67 },
  { category: 'Parse Error',     slaHours: 6,  avgResolutionH: 2.4,  breachRate: 12 },
  { category: 'Connectivity',    slaHours: 2,  avgResolutionH: 1.1,  breachRate: 30 },
  { category: 'Threshold Breach',slaHours: 3,  avgResolutionH: 4.0,  breachRate: 55 },
  { category: 'Compliance',      slaHours: 2,  avgResolutionH: 5.8,  breachRate: 80 },
];

// ─── Integrations: extended list ─────────────────────────────────────────────

export type ConnStatus = 'connected' | 'degraded' | 'disconnected' | 'maintenance';
export type ConnType   = 'SWIFT' | 'REST API' | 'SFTP' | 'Database' | 'MQ' | 'FTP' | 'S3' | 'gRPC';

export interface IntegrationExtended {
  id:              string;
  name:            string;
  type:            ConnType;
  protocol:        string;
  host:            string;
  port:            number;
  status:          ConnStatus;
  environment:     'production' | 'uat' | 'dr';
  uptime30d:       number;
  latencyMs:       number;
  latencyTarget:   number;
  errorRate:       number;
  messagesPerHour: number;
  throughputPeak:  number;
  lastCheckAt:     string;
  lastSyncAt?:     string;
  owner:           string;
  tags:            string[];
  certExpiry?:     string;
  authMethod:      string;
  retryPolicy:     string;
  timeoutSec:      number;
  description:     string;
}

export const integrationsExtended: IntegrationExtended[] = [
  {
    id: 'int-001', name: 'SWIFT Alliance Gateway',   type: 'SWIFT',    protocol: 'MQ Series',   host: 'swiftgw.internal',      port: 1414,
    status: 'connected',    environment: 'production', uptime30d: 99.97, latencyMs: 42,   latencyTarget: 200,  errorRate: 0.03, messagesPerHour: 420, throughputPeak: 680,
    lastCheckAt: '2026-05-23T10:01:00Z', lastSyncAt: '2026-05-23T10:00:00Z',
    owner: 'SWIFT Ops', tags: ['nostro', 'critical', 'swift'], certExpiry: '2026-12-15', authMethod: 'mTLS',         retryPolicy: 'Exponential',  timeoutSec: 30,
    description: 'Primary SWIFT messaging gateway for MT940/MT202/MT910 nostro statements.',
  },
  {
    id: 'int-002', name: 'ECB Euro System API',       type: 'REST API', protocol: 'HTTPS',        host: 'api.ecb.europa.eu',     port: 443,
    status: 'degraded',     environment: 'production', uptime30d: 94.20, latencyMs: 1840, latencyTarget: 500,  errorRate: 4.20, messagesPerHour: 88,  throughputPeak: 210,
    lastCheckAt: '2026-05-23T09:58:00Z', lastSyncAt: '2026-05-23T09:30:00Z',
    owner: 'Payments Team', tags: ['ecb', 'eur', 'degraded'], certExpiry: '2027-03-01', authMethod: 'OAuth2',       retryPolicy: 'Fixed 30s',    timeoutSec: 60,
    description: 'ECB TARGET2 settlement API for EUR nostro account data feeds.',
  },
  {
    id: 'int-003', name: 'Barclays CAMT054 SFTP',    type: 'SFTP',     protocol: 'SSH-FTP',      host: 'sftp.barclays.com',     port: 22,
    status: 'connected',    environment: 'production', uptime30d: 99.88, latencyMs: 110,  latencyTarget: 300,  errorRate: 0.12, messagesPerHour: 62,  throughputPeak: 95,
    lastCheckAt: '2026-05-23T10:00:00Z', lastSyncAt: '2026-05-23T09:55:00Z',
    owner: 'Nostro Ops',    tags: ['gbp', 'barclays', 'sftp'], certExpiry: '2026-08-20', authMethod: 'SSH Key',      retryPolicy: 'Exponential',  timeoutSec: 45,
    description: 'GBP CAMT.054 intraday credit/debit notification feed via SFTP.',
  },
  {
    id: 'int-004', name: 'DBS Nostro Reporting API', type: 'REST API', protocol: 'HTTPS',        host: 'api.dbs.com',           port: 443,
    status: 'disconnected', environment: 'production', uptime30d: 0,     latencyMs: 0,    latencyTarget: 500,  errorRate: 100,  messagesPerHour: 0,   throughputPeak: 180,
    lastCheckAt: '2026-05-22T18:20:00Z',
    owner: 'Nostro Ops',    tags: ['sgd', 'dbs', 'disconnected'], certExpiry: '2026-06-05', authMethod: 'API Key',      retryPolicy: 'Fixed 30s',    timeoutSec: 30,
    description: 'SGD nostro balance and transaction reporting from DBS Bank Singapore.',
  },
  {
    id: 'int-005', name: 'Core Banking DB Link',      type: 'Database', protocol: 'JDBC/SQL',    host: 'db-core.internal',      port: 5432,
    status: 'connected',    environment: 'production', uptime30d: 99.99, latencyMs: 8,    latencyTarget: 50,   errorRate: 0.01, messagesPerHour: 1200,throughputPeak: 1800,
    lastCheckAt: '2026-05-23T10:02:00Z', lastSyncAt: '2026-05-23T10:02:00Z',
    owner: 'Core Infra',    tags: ['database', 'internal', 'critical'], certExpiry: undefined, authMethod: 'Service Account', retryPolicy: 'Exponential', timeoutSec: 15,
    description: 'PostgreSQL direct link to core banking ledger for position reconciliation.',
  },
  {
    id: 'int-006', name: 'CBH Private Bank API',      type: 'REST API', protocol: 'HTTPS',        host: 'api.cbhbank.com',       port: 443,
    status: 'maintenance',  environment: 'production', uptime30d: 87.40, latencyMs: 0,    latencyTarget: 500,  errorRate: 0,    messagesPerHour: 0,   throughputPeak: 90,
    lastCheckAt: '2026-05-23T08:00:00Z',
    owner: 'Payments Team', tags: ['chf', 'cbh', 'maintenance'], certExpiry: '2027-01-10', authMethod: 'OAuth2',       retryPolicy: 'No Retry',     timeoutSec: 60,
    description: 'CHF private banking API — scheduled maintenance window 08:00–12:00 UTC.',
  },
  {
    id: 'int-007', name: 'MUFG SFTP Nostro Feed',     type: 'SFTP',     protocol: 'SSH-FTP',      host: 'sftp.mufg.jp',          port: 22,
    status: 'degraded',     environment: 'production', uptime30d: 91.60, latencyMs: 340,  latencyTarget: 300,  errorRate: 2.80, messagesPerHour: 28,  throughputPeak: 55,
    lastCheckAt: '2026-05-23T09:45:00Z', lastSyncAt: '2026-05-23T07:45:00Z',
    owner: 'Nostro Ops',    tags: ['jpy', 'mufg', 'sftp'], certExpiry: '2026-07-14', authMethod: 'SSH Key',      retryPolicy: 'Exponential',  timeoutSec: 45,
    description: 'JPY MUFG nostro statement SFTP delivery — currently experiencing 45-min delay.',
  },
  {
    id: 'int-008', name: 'JPMorgan Wire Confirm API', type: 'REST API', protocol: 'HTTPS',        host: 'api.jpmorgan.com',      port: 443,
    status: 'connected',    environment: 'production', uptime30d: 99.82, latencyMs: 68,   latencyTarget: 200,  errorRate: 0.08, messagesPerHour: 190, throughputPeak: 310,
    lastCheckAt: '2026-05-23T10:00:00Z', lastSyncAt: '2026-05-23T09:58:00Z',
    owner: 'Payments Team', tags: ['usd', 'jpmorgan', 'wire'], certExpiry: '2027-05-01', authMethod: 'mTLS',         retryPolicy: 'Exponential',  timeoutSec: 30,
    description: 'USD wire confirmation and MT910 acknowledgement API from JPMorgan.',
  },
  {
    id: 'int-009', name: 'PagerDuty Alert Webhook',   type: 'REST API', protocol: 'HTTPS',        host: 'events.pagerduty.com',  port: 443,
    status: 'connected',    environment: 'production', uptime30d: 99.95, latencyMs: 55,   latencyTarget: 200,  errorRate: 0.05, messagesPerHour: 14,  throughputPeak: 22,
    lastCheckAt: '2026-05-23T10:01:00Z',
    owner: 'Platform Ops',  tags: ['alerting', 'webhook'], certExpiry: '2027-06-12', authMethod: 'Bearer Token',  retryPolicy: 'Fixed 30s',    timeoutSec: 20,
    description: 'Outbound webhook to PagerDuty for critical reconciliation alerts.',
  },
  {
    id: 'int-010', name: 'AWS S3 Statement Archive',  type: 'S3',       protocol: 'HTTPS/S3',     host: 's3.eu-west-1.amazonaws.com', port: 443,
    status: 'connected',    environment: 'production', uptime30d: 99.99, latencyMs: 95,   latencyTarget: 300,  errorRate: 0.00, messagesPerHour: 48,  throughputPeak: 120,
    lastCheckAt: '2026-05-23T10:02:00Z', lastSyncAt: '2026-05-23T06:00:00Z',
    owner: 'Core Infra',    tags: ['archive', 's3', 'storage'], certExpiry: '2027-09-30', authMethod: 'IAM Role',     retryPolicy: 'Exponential',  timeoutSec: 60,
    description: 'Long-term archive of reconciliation statements and audit files to S3.',
  },
];

// ─── Integrations: 12-hour latency + throughput trend ────────────────────────

const intHours = ['00:00','01:00','02:00','03:00','04:00','05:00','06:00','07:00','08:00','09:00','10:00','11:00'];

export const integrationsTrend12h = intHours.map((time, i) => ({
  time,
  swift:    Math.round(38  + Math.sin(i / 2.5) * 8    + (i === 8 ? 12 : 0)),
  ecbApi:   Math.round(480 + Math.sin(i / 1.8) * 380  + (i === 8 ? 500 : 0)),
  barclays: Math.round(105 + Math.sin(i / 3.0) * 15),
  mufg:     Math.round(280 + Math.cos(i / 2.2) * 80   + (i > 7 ? 60 : 0)),
  jpmorgan: Math.round(62  + Math.sin(i / 3.5) * 12),
  coreDB:   Math.round(7   + Math.sin(i / 4.0) * 2),
}));

export const integrationsThroughput12h = intHours.map((time, i) => ({
  time,
  swift:    Math.round(360 + Math.sin(i / 2.0) * 80  + (i >= 6 && i <= 9 ? 120 : 0)),
  ecbApi:   Math.round(70  + Math.sin(i / 2.5) * 25  + (i >= 7 && i <= 9 ? 20 : 0)),
  barclays: Math.round(50  + Math.cos(i / 3.0) * 12),
  mufg:     Math.round(18  + Math.sin(i / 2.8) * 8   + (i > 7 ? -10 : 0)),
  jpmorgan: Math.round(160 + Math.cos(i / 2.2) * 30  + (i >= 6 && i <= 9 ? 40 : 0)),
  coreDB:   Math.round(900 + Math.sin(i / 1.5) * 200 + (i >= 6 ? 200 : 0)),
}));

// ─── Integrations: 8-week uptime trend ───────────────────────────────────────

export const integrationsUptimeTrend8w = [
  { week: 'W18', swift: 99.9, ecbApi: 97.2, barclays: 99.8, mufg: 95.1, jpmorgan: 99.7, coreDB: 100  },
  { week: 'W19', swift: 100,  ecbApi: 98.4, barclays: 99.9, mufg: 96.8, jpmorgan: 99.9, coreDB: 100  },
  { week: 'W20', swift: 99.8, ecbApi: 94.1, barclays: 99.7, mufg: 91.2, jpmorgan: 99.5, coreDB: 99.9 },
  { week: 'W21', swift: 100,  ecbApi: 96.8, barclays: 100,  mufg: 93.4, jpmorgan: 99.8, coreDB: 100  },
  { week: 'W22', swift: 99.9, ecbApi: 93.0, barclays: 99.8, mufg: 89.6, jpmorgan: 99.9, coreDB: 100  },
  { week: 'W23', swift: 100,  ecbApi: 95.5, barclays: 99.9, mufg: 92.1, jpmorgan: 100,  coreDB: 100  },
  { week: 'W24', swift: 99.9, ecbApi: 94.2, barclays: 99.8, mufg: 91.6, jpmorgan: 99.8, coreDB: 99.9 },
  { week: 'W25', swift: 100,  ecbApi: 94.2, barclays: 99.9, mufg: 91.6, jpmorgan: 99.8, coreDB: 100  },
];

// ─── Integrations: 7-day message volume by type ───────────────────────────────

const msgDays = Array.from({ length: 7 }, (_, i) => {
  const d = new Date('2026-05-17'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit' });
});

export const integrationsMessageVolume7d = msgDays.map((date, i) => ({
  date,
  SWIFT:    Math.round(9200  + Math.sin(i / 2) * 1200 + (i === 3 ? 2500 : 0)),
  'REST API':Math.round(3100 + Math.sin(i / 3) * 600),
  SFTP:     Math.round(1800  + Math.cos(i / 2) * 400),
  Database: Math.round(26000 + Math.sin(i / 1.5) * 3000),
  Other:    Math.round(480   + Math.sin(i / 4) * 80),
}));

// ─── Integrations: event log ──────────────────────────────────────────────────

export type IntegrationEventType = 'connected' | 'disconnected' | 'degraded' | 'config_change' | 'test_success' | 'test_fail' | 'cert_warning' | 'maintenance_start' | 'maintenance_end';

export interface IntegrationEvent {
  id:            string;
  integrationId: string;
  integration:   string;
  type:          IntegrationEventType;
  message:       string;
  timestamp:     string;
  actor?:        string;
}

export const integrationEvents: IntegrationEvent[] = [
  { id: 'ev-001', integrationId: 'int-004', integration: 'DBS Nostro Reporting API',  type: 'disconnected',     message: 'Connection lost — TCP timeout after 30s.',              timestamp: '2026-05-22T18:20:00Z', actor: 'system' },
  { id: 'ev-002', integrationId: 'int-007', integration: 'MUFG SFTP Nostro Feed',     type: 'degraded',         message: 'SFTP response time 340ms — above 300ms target.',         timestamp: '2026-05-23T07:48:00Z', actor: 'system' },
  { id: 'ev-003', integrationId: 'int-004', integration: 'DBS Nostro Reporting API',  type: 'cert_warning',     message: 'TLS certificate expires in 13 days (2026-06-05).',       timestamp: '2026-05-23T06:00:00Z', actor: 'system' },
  { id: 'ev-004', integrationId: 'int-006', integration: 'CBH Private Bank API',      type: 'maintenance_start',message: 'Maintenance window started by Platform Ops.',            timestamp: '2026-05-23T08:00:00Z', actor: 'Platform Ops' },
  { id: 'ev-005', integrationId: 'int-002', integration: 'ECB Euro System API',       type: 'degraded',         message: 'Latency spike to 1840ms — ECB API slow response.',       timestamp: '2026-05-23T09:00:00Z', actor: 'system' },
  { id: 'ev-006', integrationId: 'int-003', integration: 'Barclays CAMT054 SFTP',    type: 'test_success',     message: 'Connectivity test passed in 112ms.',                     timestamp: '2026-05-23T09:55:00Z', actor: 'Bob Martinez' },
  { id: 'ev-007', integrationId: 'int-001', integration: 'SWIFT Alliance Gateway',   type: 'config_change',    message: 'Retry policy updated to Exponential Back-off.',          timestamp: '2026-05-23T07:30:00Z', actor: 'Alice Chen' },
  { id: 'ev-008', integrationId: 'int-004', integration: 'DBS Nostro Reporting API', type: 'test_fail',        message: 'Connectivity test failed — ECONNREFUSED.',               timestamp: '2026-05-23T09:00:00Z', actor: 'Dan Okafor' },
  { id: 'ev-009', integrationId: 'int-007', integration: 'MUFG SFTP Nostro Feed',    type: 'cert_warning',     message: 'TLS certificate expires in 52 days (2026-07-14).',       timestamp: '2026-05-23T06:00:00Z', actor: 'system' },
  { id: 'ev-010', integrationId: 'int-008', integration: 'JPMorgan Wire Confirm API',type: 'connected',        message: 'Connection re-established after brief timeout.',          timestamp: '2026-05-23T08:45:00Z', actor: 'system' },
  { id: 'ev-011', integrationId: 'int-005', integration: 'Core Banking DB Link',     type: 'test_success',     message: 'Health check passed — 8ms round-trip.',                  timestamp: '2026-05-23T10:02:00Z', actor: 'system' },
  { id: 'ev-012', integrationId: 'int-002', integration: 'ECB Euro System API',      type: 'config_change',    message: 'OAuth2 token refresh interval set to 3600s.',            timestamp: '2026-05-22T16:00:00Z', actor: 'Alice Chen' },
];

// ─── Global Search: extended result set ──────────────────────────────────────

export type SearchEntityType = 'transaction' | 'break' | 'message' | 'alert' | 'account' | 'run' | 'exception';

export interface SearchResultExtended {
  id:            string;
  ref:           string;
  entityType:    SearchEntityType;
  currency:      string;
  amount?:       number;
  counterparty:  string;
  date:          string;
  status:        string;
  nostroAccount: string;
  description:   string;
  assignee?:     string;
  tags:          string[];
  bookmarked?:   boolean;
  notes?:        string;
}

export const mockSearchResultsExtended: SearchResultExtended[] = [
  { id: 'sr-001', ref: 'PMT20260523001',     entityType: 'transaction', currency: 'USD', amount: 125000,   counterparty: 'MUFG',          date: '2026-05-23', status: 'matched',        nostroAccount: 'USD-CITI-01',  description: 'Outbound USD wire matched to SWIFT MT202 confirmation.', assignee: 'Alice Chen',   tags: ['usd', 'wire', 'matched'] },
  { id: 'sr-002', ref: 'EUR-BRK-0047',       entityType: 'break',       currency: 'EUR', amount: 450000,   counterparty: 'ECB',           date: '2026-05-23', status: 'open',           nostroAccount: 'EUR-ECB-01',   description: 'EUR 450,000 duplicate entry detected in ECB nostro statement.', assignee: 'Bob Martinez', tags: ['eur', 'duplicate', 'critical'] },
  { id: 'sr-003', ref: 'MT202/260523/003',   entityType: 'message',     currency: 'EUR', amount: 450000,   counterparty: 'Barclays',      date: '2026-05-23', status: 'parsed',         nostroAccount: 'EUR-BARC-01',  description: 'MT202 cover payment parsed from Barclays SWIFT feed.', tags: ['eur', 'swift', 'mt202'] },
  { id: 'sr-004', ref: 'GBP20260523022',     entityType: 'transaction', currency: 'GBP', amount: 8200,     counterparty: 'Barclays',      date: '2026-05-23', status: 'pending_review', nostroAccount: 'GBP-BARC-01',  description: 'GBP intraday credit pending manual review — timing difference.', assignee: 'Carol Singh',  tags: ['gbp', 'pending', 'intraday'] },
  { id: 'sr-005', ref: 'ALT-SGD-MISSING',    entityType: 'alert',       currency: 'SGD', amount: 560000,   counterparty: 'DBS',           date: '2026-05-22', status: 'critical',       nostroAccount: 'SGD-DBS-01',   description: 'DBS Nostro API disconnected — SGD 560,000 missing confirmation.', assignee: 'Dan Okafor',   tags: ['sgd', 'dbs', 'disconnected', 'critical'] },
  { id: 'sr-006', ref: 'CHF20260522101',     entityType: 'transaction', currency: 'CHF', amount: 31200,    counterparty: 'CBH',           date: '2026-05-22', status: 'matched',        nostroAccount: 'CHF-CBH-01',   description: 'CHF transaction matched to CBH intraday statement.', tags: ['chf', 'cbh', 'matched'] },
  { id: 'sr-007', ref: 'JPY20260523033',     entityType: 'transaction', currency: 'JPY', amount: 7800000,  counterparty: 'MUFG',          date: '2026-05-23', status: 'ai_pending',     nostroAccount: 'JPY-MUFG-01',  description: 'JPY 7.8M AI-suggested match pending analyst review.', assignee: 'Alice Chen',   tags: ['jpy', 'mufg', 'ai-match'] },
  { id: 'sr-008', ref: 'EUR20260523047',     entityType: 'message',     currency: 'EUR', amount: 87500,    counterparty: 'ECB',           date: '2026-05-23', status: 'accepted',       nostroAccount: 'EUR-ECB-01',   description: 'MT940 end-of-day statement accepted and reconciled.', tags: ['eur', 'mt940', 'eod'] },
  { id: 'sr-009', ref: 'RUN-2026-05-23-001', entityType: 'run',         currency: 'USD', amount: undefined, counterparty: 'Internal',      date: '2026-05-23', status: 'completed',      nostroAccount: 'ALL',          description: 'Daily USD reconciliation run completed — 97.4% match rate.', tags: ['usd', 'run', 'daily'] },
  { id: 'sr-010', ref: 'EXC-USD-BRK-009',   entityType: 'exception',   currency: 'USD', amount: 215000,   counterparty: 'JPMorgan',      date: '2026-05-23', status: 'escalated',      nostroAccount: 'USD-JPM-01',   description: 'USD 215,000 late wire confirmation — escalated to L2.', assignee: 'Bob Martinez', tags: ['usd', 'jpmorgan', 'escalated'] },
  { id: 'sr-011', ref: 'ACCT-USD-CITI-01',  entityType: 'account',     currency: 'USD', amount: undefined, counterparty: 'Citi',          date: '2026-05-23', status: 'active',         nostroAccount: 'USD-CITI-01',  description: 'USD nostro account at Citi — balance USD 4.2M as of today.', tags: ['usd', 'citi', 'account'] },
  { id: 'sr-012', ref: 'PMT20260523088',     entityType: 'transaction', currency: 'USD', amount: 340000,   counterparty: 'JPMorgan',      date: '2026-05-23', status: 'matched',        nostroAccount: 'USD-JPM-01',   description: 'High-value USD wire settled and confirmed.', tags: ['usd', 'jpmorgan', 'high-value'] },
  { id: 'sr-013', ref: 'EUR-BRK-0048',       entityType: 'break',       currency: 'EUR', amount: 12400,    counterparty: 'Barclays',      date: '2026-05-23', status: 'investigating',  nostroAccount: 'EUR-BARC-01',  description: 'EUR 12,400 timing break under investigation — CAMT054 vs ledger.', assignee: 'Carol Singh',  tags: ['eur', 'barclays', 'timing'] },
  { id: 'sr-014', ref: 'MT940/260522/099',   entityType: 'message',     currency: 'CHF', amount: 95000,    counterparty: 'CBH',           date: '2026-05-22', status: 'parsed',         nostroAccount: 'CHF-CBH-01',   description: 'MT940 daily statement from CBH — 12 transactions parsed.', tags: ['chf', 'mt940', 'cbh'] },
  { id: 'sr-015', ref: 'ALT-ECB-LATENCY',   entityType: 'alert',       currency: 'EUR', amount: undefined, counterparty: 'ECB',           date: '2026-05-23', status: 'warning',        nostroAccount: 'EUR-ECB-01',   description: 'ECB API latency 1840ms — above 500ms target threshold.', tags: ['eur', 'ecb', 'latency', 'degraded'] },
  { id: 'sr-016', ref: 'EXC-GBP-TIM-004',   entityType: 'exception',   currency: 'GBP', amount: 8200,     counterparty: 'Barclays',      date: '2026-05-23', status: 'open',           nostroAccount: 'GBP-BARC-01',  description: 'GBP 8,200 timing exception — value date T vs T+1.', assignee: 'Dan Okafor',   tags: ['gbp', 'barclays', 'timing'] },
  { id: 'sr-017', ref: 'RUN-2026-05-22-001', entityType: 'run',         currency: 'EUR', amount: undefined, counterparty: 'Internal',      date: '2026-05-22', status: 'completed',      nostroAccount: 'ALL',          description: 'EUR daily reconciliation — 99.1% match rate, 2 breaks.', tags: ['eur', 'run', 'daily'] },
  { id: 'sr-018', ref: 'ACCT-EUR-ECB-01',   entityType: 'account',     currency: 'EUR', amount: undefined, counterparty: 'ECB',           date: '2026-05-23', status: 'degraded',       nostroAccount: 'EUR-ECB-01',   description: 'EUR nostro at ECB — API degraded, last balance 2h stale.', tags: ['eur', 'ecb', 'account', 'degraded'] },
  { id: 'sr-019', ref: 'PMT20260523144',     entityType: 'transaction', currency: 'SGD', amount: 210000,   counterparty: 'DBS',           date: '2026-05-23', status: 'unmatched',      nostroAccount: 'SGD-DBS-01',   description: 'SGD 210,000 unmatched — DBS feed offline, manual review needed.', assignee: 'Alice Chen',   tags: ['sgd', 'dbs', 'unmatched'] },
  { id: 'sr-020', ref: 'EUR-BRK-0049',       entityType: 'break',       currency: 'EUR', amount: 3100,     counterparty: 'ECB',           date: '2026-05-22', status: 'resolved',       nostroAccount: 'EUR-ECB-01',   description: 'EUR 3,100 rounding break resolved — FX rate adjustment applied.', tags: ['eur', 'rounding', 'resolved'] },
  { id: 'sr-021', ref: 'MT910/260523/007',   entityType: 'message',     currency: 'USD', amount: 125000,   counterparty: 'MUFG',          date: '2026-05-23', status: 'accepted',       nostroAccount: 'USD-MUFG-01',  description: 'MT910 credit confirmation received from MUFG.', tags: ['usd', 'mufg', 'mt910', 'confirmation'] },
  { id: 'sr-022', ref: 'EXC-JPY-FX-011',    entityType: 'exception',   currency: 'JPY', amount: 500000,   counterparty: 'MUFG',          date: '2026-05-23', status: 'ai_pending',     nostroAccount: 'JPY-MUFG-01',  description: 'JPY FX rate variance exception — AI confidence 78%.', assignee: 'Carol Singh',  tags: ['jpy', 'mufg', 'fx-rate', 'ai'] },
  { id: 'sr-023', ref: 'ACCT-GBP-BARC-01',  entityType: 'account',     currency: 'GBP', amount: undefined, counterparty: 'Barclays',      date: '2026-05-23', status: 'active',         nostroAccount: 'GBP-BARC-01',  description: 'GBP nostro at Barclays — balance GBP 1.8M, last sync 10:00.', tags: ['gbp', 'barclays', 'account'] },
  { id: 'sr-024', ref: 'PMT20260521099',     entityType: 'transaction', currency: 'USD', amount: 890000,   counterparty: 'JPMorgan',      date: '2026-05-21', status: 'matched',        nostroAccount: 'USD-JPM-01',   description: 'Large USD institutional wire — fully matched and archived.', tags: ['usd', 'jpmorgan', 'high-value', 'matched'] },
  { id: 'sr-025', ref: 'ALT-MUFG-DELAY',    entityType: 'alert',       currency: 'JPY', amount: undefined, counterparty: 'MUFG',          date: '2026-05-23', status: 'warning',        nostroAccount: 'JPY-MUFG-01',  description: 'MUFG SFTP feed 45 minutes behind schedule.', tags: ['jpy', 'mufg', 'sftp', 'delay'] },
];

// ─── Global Search: saved searches ───────────────────────────────────────────

export interface SavedSearchItem {
  id:          string;
  name:        string;
  query:       string;
  entityType:  string;
  currency:    string;
  counterparty:string;
  statusFilter:string;
  amountMin?:  number;
  amountMax?:  number;
  owner:       string;
  createdAt:   string;
  lastRunAt:   string;
  lastCount:   number;
  pinned:      boolean;
  scheduled:   boolean;
  scheduleFreq?:string;
}

export const savedSearchesExtended: SavedSearchItem[] = [
  { id: 'ss-001', name: 'EUR Breaks Today',       query: 'EUR break',   entityType: 'break',       currency: 'EUR', counterparty: 'all', statusFilter: 'open',      owner: 'Alice Chen',   createdAt: '2026-04-10', lastRunAt: '2026-05-23T09:15:00Z', lastCount: 2,  pinned: true,  scheduled: true,  scheduleFreq: 'Daily 09:00' },
  { id: 'ss-002', name: 'MUFG All Transactions',  query: 'MUFG',        entityType: 'transaction', currency: 'all', counterparty: 'MUFG',statusFilter: 'all',                            owner: 'Bob Martinez', createdAt: '2026-03-22', lastRunAt: '2026-05-23T08:00:00Z', lastCount: 7,  pinned: true,  scheduled: false },
  { id: 'ss-003', name: 'High Value >$100K',       query: '',            entityType: 'transaction', currency: 'USD', counterparty: 'all', statusFilter: 'all',       amountMin: 100000,     owner: 'Alice Chen',   createdAt: '2026-05-01', lastRunAt: '2026-05-23T07:30:00Z', lastCount: 4,  pinned: false, scheduled: false },
  { id: 'ss-004', name: 'Critical Alerts',         query: 'critical',    entityType: 'alert',       currency: 'all', counterparty: 'all', statusFilter: 'critical',                       owner: 'Dan Okafor',   createdAt: '2026-04-15', lastRunAt: '2026-05-23T10:00:00Z', lastCount: 1,  pinned: true,  scheduled: true,  scheduleFreq: 'Every 1h' },
  { id: 'ss-005', name: 'DBS SGD Issues',          query: 'DBS SGD',     entityType: 'all',         currency: 'SGD', counterparty: 'DBS', statusFilter: 'all',                            owner: 'Carol Singh',  createdAt: '2026-05-20', lastRunAt: '2026-05-22T18:30:00Z', lastCount: 3,  pinned: false, scheduled: false },
  { id: 'ss-006', name: 'Unmatched Transactions',  query: '',            entityType: 'transaction', currency: 'all', counterparty: 'all', statusFilter: 'unmatched',                      owner: 'Bob Martinez', createdAt: '2026-05-10', lastRunAt: '2026-05-23T06:00:00Z', lastCount: 1,  pinned: false, scheduled: true,  scheduleFreq: 'Daily 06:00' },
  { id: 'ss-007', name: 'AI Pending Review',       query: '',            entityType: 'all',         currency: 'all', counterparty: 'all', statusFilter: 'ai_pending',                     owner: 'Alice Chen',   createdAt: '2026-05-18', lastRunAt: '2026-05-23T08:45:00Z', lastCount: 2,  pinned: false, scheduled: false },
  { id: 'ss-008', name: 'ECB EUR Reconciliation',  query: 'ECB',         entityType: 'all',         currency: 'EUR', counterparty: 'ECB', statusFilter: 'all',                            owner: 'Dan Okafor',   createdAt: '2026-04-28', lastRunAt: '2026-05-23T09:00:00Z', lastCount: 5,  pinned: false, scheduled: true,  scheduleFreq: 'Daily 09:00' },
];

// ─── Global Search: search history log ───────────────────────────────────────

export interface SearchHistoryEntry {
  id:          string;
  query:       string;
  entityType:  string;
  currency:    string;
  resultCount: number;
  durationMs:  number;
  user:        string;
  timestamp:   string;
}

export const searchHistoryLog: SearchHistoryEntry[] = [
  { id: 'sh-001', query: 'EUR breaks',         entityType: 'break',       currency: 'EUR', resultCount: 2,  durationMs: 118,  user: 'Alice Chen',   timestamp: '2026-05-23T09:15:00Z' },
  { id: 'sh-002', query: 'critical',           entityType: 'alert',       currency: 'all', resultCount: 1,  durationMs: 94,   user: 'Dan Okafor',   timestamp: '2026-05-23T10:00:00Z' },
  { id: 'sh-003', query: 'JPMorgan USD',        entityType: 'transaction', currency: 'USD', resultCount: 4,  durationMs: 142,  user: 'Bob Martinez', timestamp: '2026-05-23T08:55:00Z' },
  { id: 'sh-004', query: 'DBS SGD',            entityType: 'all',         currency: 'SGD', resultCount: 3,  durationMs: 88,   user: 'Carol Singh',  timestamp: '2026-05-23T08:30:00Z' },
  { id: 'sh-005', query: 'MUFG JPY 7800000',   entityType: 'transaction', currency: 'JPY', resultCount: 1,  durationMs: 205,  user: 'Alice Chen',   timestamp: '2026-05-23T08:10:00Z' },
  { id: 'sh-006', query: 'unmatched',          entityType: 'transaction', currency: 'all', resultCount: 2,  durationMs: 176,  user: 'Bob Martinez', timestamp: '2026-05-23T07:45:00Z' },
  { id: 'sh-007', query: 'ECB latency',        entityType: 'alert',       currency: 'EUR', resultCount: 1,  durationMs: 101,  user: 'Dan Okafor',   timestamp: '2026-05-23T07:30:00Z' },
  { id: 'sh-008', query: 'MUFG',               entityType: 'all',         currency: 'all', resultCount: 7,  durationMs: 138,  user: 'Alice Chen',   timestamp: '2026-05-23T07:00:00Z' },
  { id: 'sh-009', query: 'RUN-2026-05-22',     entityType: 'run',         currency: 'all', resultCount: 1,  durationMs: 72,   user: 'Carol Singh',  timestamp: '2026-05-22T18:00:00Z' },
  { id: 'sh-010', query: 'EUR break 450000',   entityType: 'break',       currency: 'EUR', resultCount: 1,  durationMs: 155,  user: 'Bob Martinez', timestamp: '2026-05-22T17:30:00Z' },
  { id: 'sh-011', query: 'MT202',              entityType: 'message',     currency: 'all', resultCount: 3,  durationMs: 109,  user: 'Dan Okafor',   timestamp: '2026-05-22T15:00:00Z' },
  { id: 'sh-012', query: 'CHF matched',        entityType: 'transaction', currency: 'CHF', resultCount: 2,  durationMs: 84,   user: 'Alice Chen',   timestamp: '2026-05-22T14:20:00Z' },
];

// ─── Global Search: analytics ─────────────────────────────────────────────────

const searchDays = Array.from({ length: 7 }, (_, i) => {
  const d = new Date('2026-05-17'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit' });
});

export const searchVolumeByDay7d = searchDays.map((date, i) => ({
  date,
  searches:   Math.round(28 + Math.sin(i / 1.5) * 8  + (i === 6 ? -4 : 0)),
  results:    Math.round(140 + Math.cos(i / 2) * 30  + (i === 6 ? -20 : 0)),
  avgMs:      Math.round(118 + Math.sin(i / 2.5) * 30),
}));

export const searchResultsByEntity = [
  { entity: 'Transaction', count: 9,  fill: 'hsl(217 91% 60%)' },
  { entity: 'Break',       count: 4,  fill: 'hsl(var(--warning))' },
  { entity: 'Message',     count: 4,  fill: 'hsl(var(--muted-foreground))' },
  { entity: 'Alert',       count: 3,  fill: 'hsl(var(--destructive))' },
  { entity: 'Exception',   count: 3,  fill: 'hsl(280 80% 60%)' },
  { entity: 'Account',     count: 3,  fill: 'hsl(160 84% 39%)' },
  { entity: 'Run',         count: 2,  fill: 'hsl(var(--primary))' },
];

export const searchTopTerms = [
  { term: 'MUFG',        count: 18 },
  { term: 'EUR',         count: 15 },
  { term: 'unmatched',   count: 12 },
  { term: 'critical',    count: 10 },
  { term: 'break',       count: 9  },
  { term: 'JPMorgan',    count: 8  },
  { term: 'ECB',         count: 7  },
  { term: 'DBS',         count: 6  },
  { term: 'MT940',       count: 5  },
  { term: 'ai_pending',  count: 4  },
];

// ─── Nostro Analytics: 12-week KPI history ────────────────────────────────────

export const analyticsKPIHistory = Array.from({ length: 12 }, (_, i) => {
  const wk = 11 + i;
  const base = 88 + i * 0.9;
  return {
    week:        `W${wk}`,
    matchRate:   parseFloat((Math.min(99.2, base + Math.sin(i / 2) * 0.8)).toFixed(2)),
    breaks:      Math.max(180, Math.round(1200 - i * 55 + Math.sin(i) * 60)),
    throughput:  Math.round(28000 + i * 1600 + Math.cos(i / 1.5) * 1200),
    varianceUSD: Math.round(420000 - i * 28000 + Math.sin(i / 2) * 50000),
    aiAccuracy:  parseFloat((82 + i * 1.1 + Math.cos(i) * 0.8).toFixed(1)),
    avgBreakAgeH:parseFloat((38 - i * 1.8 + Math.sin(i) * 2).toFixed(1)),
  };
});

// ─── Nostro Analytics: currency performance ───────────────────────────────────

export interface AnalyticsCurrencyRow {
  currency:     string;
  matchRate:    number;
  volume:       number;
  breaks:       number;
  varianceUSD:  number;
  avgLatencyMs: number;
  slaBreaches:  number;
  trend:        'up' | 'flat' | 'down';
}

export const analyticsCurrencyPerf: AnalyticsCurrencyRow[] = [
  { currency: 'USD', matchRate: 99.1, volume: 18400, breaks: 82,  varianceUSD: 215000, avgLatencyMs: 38,   slaBreaches: 0, trend: 'up'   },
  { currency: 'EUR', matchRate: 95.8, volume: 12600, breaks: 241, varianceUSD: 840000, avgLatencyMs: 1840, slaBreaches: 2, trend: 'down' },
  { currency: 'GBP', matchRate: 98.3, volume: 6200,  breaks: 58,  varianceUSD: 96000,  avgLatencyMs: 110,  slaBreaches: 0, trend: 'up'   },
  { currency: 'JPY', matchRate: 97.6, volume: 4800,  breaks: 113, varianceUSD: 74000,  avgLatencyMs: 62,   slaBreaches: 1, trend: 'flat' },
  { currency: 'CHF', matchRate: 98.9, volume: 1800,  breaks: 22,  varianceUSD: 31000,  avgLatencyMs: 44,   slaBreaches: 0, trend: 'up'   },
  { currency: 'SGD', matchRate: 88.4, volume: 980,   breaks: 104, varianceUSD: 560000, avgLatencyMs: 0,    slaBreaches: 3, trend: 'down' },
];

// ─── Nostro Analytics: counterparty deep metrics ──────────────────────────────

export interface AnalyticsCounterpartyRow {
  id:             string;
  name:           string;
  currencies:     string[];
  matchRate:      number;
  volume:         number;
  openBreaks:     number;
  avgBreakAgeH:   number;
  varianceUSD:    number;
  slaBreaches:    number;
  lastActivity:   string;
  trend:          'up' | 'flat' | 'down';
}

export const analyticsCounterpartyDetail: AnalyticsCounterpartyRow[] = [
  { id: 'cp-1',  name: 'MUFG',     currencies: ['USD', 'JPY'], matchRate: 98.4, volume: 9800,  openBreaks: 42,  avgBreakAgeH: 14.2, varianceUSD: 182000, slaBreaches: 0, lastActivity: '2026-05-23T10:01:00Z', trend: 'up'   },
  { id: 'cp-2',  name: 'ECB',      currencies: ['EUR'],        matchRate: 94.2, volume: 7400,  openBreaks: 198, avgBreakAgeH: 41.6, varianceUSD: 720000, slaBreaches: 2, lastActivity: '2026-05-23T09:58:00Z', trend: 'down' },
  { id: 'cp-3',  name: 'Barclays', currencies: ['GBP', 'EUR'], matchRate: 98.1, volume: 5800,  openBreaks: 61,  avgBreakAgeH: 18.4, varianceUSD: 94000,  slaBreaches: 0, lastActivity: '2026-05-23T10:00:00Z', trend: 'up'   },
  { id: 'cp-4',  name: 'DBS',      currencies: ['SGD'],        matchRate: 88.4, volume: 980,   openBreaks: 104, avgBreakAgeH: 56.2, varianceUSD: 560000, slaBreaches: 3, lastActivity: '2026-05-22T18:20:00Z', trend: 'down' },
  { id: 'cp-5',  name: 'Citi',     currencies: ['USD'],        matchRate: 99.3, volume: 8600,  openBreaks: 40,  avgBreakAgeH: 9.8,  varianceUSD: 33000,  slaBreaches: 0, lastActivity: '2026-05-23T10:02:00Z', trend: 'up'   },
  { id: 'cp-6',  name: 'JPMorgan', currencies: ['USD'],        matchRate: 99.0, volume: 9800,  openBreaks: 42,  avgBreakAgeH: 11.2, varianceUSD: 215000, slaBreaches: 0, lastActivity: '2026-05-23T09:55:00Z', trend: 'up'   },
  { id: 'cp-7',  name: 'CBH',      currencies: ['CHF'],        matchRate: 98.9, volume: 1800,  openBreaks: 22,  avgBreakAgeH: 12.8, varianceUSD: 31000,  slaBreaches: 0, lastActivity: '2026-05-23T09:30:00Z', trend: 'flat' },
  { id: 'cp-8',  name: 'BNP',      currencies: ['EUR', 'USD'], matchRate: 96.4, volume: 5200,  openBreaks: 43,  avgBreakAgeH: 22.6, varianceUSD: 120000, slaBreaches: 1, lastActivity: '2026-05-23T08:45:00Z', trend: 'flat' },
  { id: 'cp-9',  name: 'SocGen',   currencies: ['EUR'],        matchRate: 95.1, volume: 3800,  openBreaks: 56,  avgBreakAgeH: 28.4, varianceUSD: 98000,  slaBreaches: 1, lastActivity: '2026-05-23T07:30:00Z', trend: 'down' },
  { id: 'cp-10', name: 'HSBC',     currencies: ['USD', 'GBP'], matchRate: 97.8, volume: 4400,  openBreaks: 34,  avgBreakAgeH: 16.4, varianceUSD: 77000,  slaBreaches: 0, lastActivity: '2026-05-23T09:10:00Z', trend: 'up'   },
];

// ─── Nostro Analytics: 8-week SLA history ────────────────────────────────────

export interface SLAMetricRow {
  metric:  string;
  target:  number;
  weeks:   number[];   // 8 values W15–W22
}

export const analyticsSLAHistory8w: SLAMetricRow[] = [
  { metric: 'SWIFT Confirmations <4h',  target: 95, weeks: [96.8, 97.2, 94.1, 98.4, 97.8, 96.2, 98.1, 97.4] },
  { metric: 'Break Resolution <24h',    target: 90, weeks: [87.2, 88.4, 91.2, 87.3, 92.1, 90.8, 89.4, 93.2] },
  { metric: 'Feed Ingestion <30min',    target: 99, weeks: [99.9, 99.8, 99.6, 99.9, 99.7, 100,  99.8, 99.9] },
  { metric: 'Nostro Matching <2h',      target: 95, weeks: [93.4, 94.1, 95.8, 93.2, 96.4, 95.1, 94.8, 96.2] },
  { metric: 'Exception Escalation <4h', target: 98, weeks: [99.4, 99.2, 98.7, 99.5, 99.1, 98.8, 99.3, 99.0] },
];

// ─── Nostro Analytics: break age distribution ────────────────────────────────

export const analyticsBreakAgeDistribution = [
  { week: 'W15', h0_4: 140, h4_24: 220, d1_3: 180, d3_7: 120, d7p: 80  },
  { week: 'W16', h0_4: 155, h4_24: 240, d1_3: 195, d3_7: 130, d7p: 90  },
  { week: 'W17', h0_4: 148, h4_24: 232, d1_3: 188, d3_7: 125, d7p: 77  },
  { week: 'W18', h0_4: 162, h4_24: 258, d1_3: 205, d3_7: 140, d7p: 115 },
  { week: 'W19', h0_4: 175, h4_24: 274, d1_3: 218, d3_7: 148, d7p: 195 },
  { week: 'W20', h0_4: 140, h4_24: 210, d1_3: 168, d3_7: 95,  d7p: 67  },
  { week: 'W21', h0_4: 132, h4_24: 198, d1_3: 158, d3_7: 88,  d7p: 124 },
  { week: 'W22', h0_4: 118, h4_24: 182, d1_3: 145, d3_7: 80,  d7p: 95  },
];

// ─── Nostro Analytics: AI performance 12-week ────────────────────────────────

export const analyticsAIPerformance = Array.from({ length: 12 }, (_, i) => {
  const wk = 11 + i;
  return {
    week:          `W${wk}`,
    autoMatched:   Math.round(52 + i * 2.8 + Math.sin(i) * 1.5),
    suggested:     Math.round(18 - i * 0.6 + Math.cos(i) * 1.2),
    rejected:      Math.round(12 - i * 0.5),
    manual:        Math.round(18 - i * 1.8 + Math.sin(i / 2) * 2),
    confidence:    parseFloat((78 + i * 1.4 + Math.cos(i / 1.5) * 0.9).toFixed(1)),
    falsePositive: parseFloat((4.8 - i * 0.28 + Math.sin(i) * 0.3).toFixed(2)),
  };
});

// ─── Nostro Analytics: counterparty heatmap (10 × 7 ccy) ─────────────────────

export const analyticsHeatmapFull = [
  { cp: 'MUFG',     USD: 99.1, EUR: 0,    GBP: 0,    JPY: 97.6, CHF: 0,    SGD: 0,    HKD: 0    },
  { cp: 'ECB',      USD: 0,    EUR: 94.2, GBP: 0,    JPY: 0,    CHF: 0,    SGD: 0,    HKD: 0    },
  { cp: 'Barclays', USD: 0,    EUR: 96.8, GBP: 98.1, JPY: 0,    CHF: 0,    SGD: 0,    HKD: 0    },
  { cp: 'DBS',      USD: 0,    EUR: 0,    GBP: 0,    JPY: 0,    CHF: 0,    SGD: 88.4, HKD: 91.2 },
  { cp: 'Citi',     USD: 99.3, EUR: 0,    GBP: 0,    JPY: 0,    CHF: 0,    SGD: 0,    HKD: 0    },
  { cp: 'JPMorgan', USD: 99.0, EUR: 97.2, GBP: 98.4, JPY: 0,    CHF: 0,    SGD: 0,    HKD: 0    },
  { cp: 'CBH',      USD: 0,    EUR: 0,    GBP: 0,    JPY: 0,    CHF: 98.9, SGD: 0,    HKD: 0    },
  { cp: 'BNP',      USD: 97.1, EUR: 96.4, GBP: 0,    JPY: 0,    CHF: 0,    SGD: 0,    HKD: 0    },
  { cp: 'SocGen',   USD: 0,    EUR: 95.1, GBP: 0,    JPY: 0,    CHF: 94.8, SGD: 0,    HKD: 0    },
  { cp: 'HSBC',     USD: 97.8, EUR: 0,    GBP: 98.2, JPY: 0,    CHF: 0,    SGD: 0,    HKD: 94.6 },
];

export const analyticsHeatCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'SGD', 'HKD'];

// ─── Reports: extended report catalog ────────────────────────────────────────

export type ReportFreq   = 'daily' | 'weekly' | 'monthly' | 'on-demand';
export type ReportStatus = 'scheduled' | 'running' | 'completed' | 'failed' | 'paused';
export type ReportFormat = 'PDF' | 'CSV' | 'Excel';
export type ReportCategory = 'Reconciliation' | 'Break Analysis' | 'SLA' | 'Variance' | 'Analytics' | 'AI Matching' | 'Regulatory' | 'Custom';

export interface ReportExtended {
  id:              string;
  name:            string;
  category:        ReportCategory;
  type:            string;
  frequency:       ReportFreq;
  lastRun:         string;
  nextRun:         string;
  lastDurationSec: number;
  lastSizeKB:      number;
  successRate:     number;   // % over last 8 runs
  recipients:      string[];
  format:          ReportFormat;
  params:          Record<string, string>;
  owner:           string;
  tags:            string[];
  status:          ReportStatus;
  failReason?:     string;
  enabled:         boolean;
}

export const reportsExtended: ReportExtended[] = [
  {
    id: 'rpt-001', name: 'Daily Nostro Reconciliation Summary',
    category: 'Reconciliation', type: 'Reconciliation Summary',
    frequency: 'daily', lastRun: '2026-05-22T18:00:00Z', nextRun: '2026-05-23T18:00:00Z',
    lastDurationSec: 42, lastSizeKB: 380,  successRate: 100,
    recipients: ['alice.chen@bank.com', 'bob.martinez@bank.com', 'dan.okafor@bank.com'],
    format: 'PDF', params: { currency: 'All', includeBreaks: 'Yes', includeMatched: 'No', threshold: '$0' },
    owner: 'Alice Chen', tags: ['daily', 'reconciliation', 'nostro'], status: 'scheduled', enabled: true,
  },
  {
    id: 'rpt-002', name: 'Weekly Break Analysis Report',
    category: 'Break Analysis', type: 'Break Detail',
    frequency: 'weekly', lastRun: '2026-05-17T09:00:00Z', nextRun: '2026-05-24T09:00:00Z',
    lastDurationSec: 88, lastSizeKB: 1240, successRate: 87.5,
    recipients: ['alice.chen@bank.com', 'carol.singh@bank.com'],
    format: 'Excel', params: { currency: 'All', breakType: 'All', threshold: '$1,000', ageBucket: 'All' },
    owner: 'Bob Martinez', tags: ['weekly', 'breaks', 'analysis'], status: 'scheduled', enabled: true,
  },
  {
    id: 'rpt-003', name: 'Monthly SLA Compliance Report',
    category: 'SLA', type: 'SLA Performance',
    frequency: 'monthly', lastRun: '2026-04-30T17:00:00Z', nextRun: '2026-05-31T17:00:00Z',
    lastDurationSec: 124, lastSizeKB: 2100, successRate: 100,
    recipients: ['alice.chen@bank.com', 'bob.martinez@bank.com', 'carol.singh@bank.com', 'dan.okafor@bank.com', 'mgmt@bank.com'],
    format: 'PDF', params: { period: 'May 2026', includeHeatmap: 'Yes', includeCounterparty: 'Yes' },
    owner: 'Carol Singh', tags: ['monthly', 'sla', 'compliance'], status: 'scheduled', enabled: true,
  },
  {
    id: 'rpt-004', name: 'Counterparty Match Rate Report',
    category: 'Analytics', type: 'Counterparty Performance',
    frequency: 'weekly', lastRun: '2026-05-17T10:00:00Z', nextRun: '2026-05-24T10:00:00Z',
    lastDurationSec: 55, lastSizeKB: 620,  successRate: 100,
    recipients: ['alice.chen@bank.com', 'mgmt@bank.com'],
    format: 'CSV', params: { counterparty: 'All', currency: 'All', minVolume: '1000' },
    owner: 'Alice Chen', tags: ['weekly', 'counterparty', 'match-rate'], status: 'completed', enabled: true,
  },
  {
    id: 'rpt-005', name: 'ECB EUR Variance Report',
    category: 'Variance', type: 'Variance Detail',
    frequency: 'daily', lastRun: '2026-05-23T08:00:00Z', nextRun: '2026-05-23T20:00:00Z',
    lastDurationSec: 0, lastSizeKB: 0, successRate: 75,
    recipients: ['dan.okafor@bank.com', 'ecb-ops@bank.com'],
    format: 'PDF', params: { currency: 'EUR', counterparty: 'ECB', threshold: '$100,000' },
    owner: 'Dan Okafor', tags: ['daily', 'variance', 'eur', 'ecb'], status: 'failed',
    failReason: 'ECB API timeout — unable to fetch current statement', enabled: true,
  },
  {
    id: 'rpt-006', name: 'AI Match Review Export',
    category: 'AI Matching', type: 'AI Suggested Matches',
    frequency: 'on-demand', lastRun: '2026-05-23T07:00:00Z', nextRun: '—',
    lastDurationSec: 18, lastSizeKB: 490,  successRate: 100,
    recipients: ['alice.chen@bank.com'],
    format: 'CSV', params: { confidence: '≥80%', status: 'pending', limit: '500' },
    owner: 'Alice Chen', tags: ['ai', 'matching', 'on-demand'], status: 'completed', enabled: true,
  },
  {
    id: 'rpt-007', name: 'SWIFT Message Audit Trail',
    category: 'Regulatory', type: 'Audit Export',
    frequency: 'daily', lastRun: '2026-05-22T23:00:00Z', nextRun: '2026-05-23T23:00:00Z',
    lastDurationSec: 210, lastSizeKB: 8400, successRate: 100,
    recipients: ['compliance@bank.com', 'alice.chen@bank.com'],
    format: 'CSV', params: { messageType: 'All', currency: 'All', includeArchived: 'Yes' },
    owner: 'Bob Martinez', tags: ['daily', 'regulatory', 'swift', 'audit'], status: 'scheduled', enabled: true,
  },
  {
    id: 'rpt-008', name: 'High-Value Transaction Report',
    category: 'Reconciliation', type: 'High-Value Transactions',
    frequency: 'daily', lastRun: '2026-05-23T06:00:00Z', nextRun: '2026-05-23T18:00:00Z',
    lastDurationSec: 34, lastSizeKB: 290,  successRate: 100,
    recipients: ['mgmt@bank.com', 'alice.chen@bank.com', 'risk@bank.com'],
    format: 'PDF', params: { threshold: '$500,000', currency: 'All', includeUnmatched: 'Yes' },
    owner: 'Carol Singh', tags: ['daily', 'high-value', 'risk'], status: 'completed', enabled: true,
  },
  {
    id: 'rpt-009', name: 'SGD DBS Connectivity Report',
    category: 'Analytics', type: 'Integration Health',
    frequency: 'on-demand', lastRun: '2026-05-22T18:30:00Z', nextRun: '—',
    lastDurationSec: 12, lastSizeKB: 110,  successRate: 100,
    recipients: ['dan.okafor@bank.com'],
    format: 'PDF', params: { integration: 'DBS Nostro API', currency: 'SGD' },
    owner: 'Dan Okafor', tags: ['on-demand', 'sgd', 'dbs', 'connectivity'], status: 'completed', enabled: true,
  },
  {
    id: 'rpt-010', name: 'Monthly Regulatory Capital Report',
    category: 'Regulatory', type: 'Regulatory Capital',
    frequency: 'monthly', lastRun: '2026-04-30T20:00:00Z', nextRun: '2026-05-31T20:00:00Z',
    lastDurationSec: 540, lastSizeKB: 14200, successRate: 100,
    recipients: ['compliance@bank.com', 'mgmt@bank.com', 'risk@bank.com'],
    format: 'PDF', params: { period: 'May 2026', framework: 'Basel III', currency: 'USD' },
    owner: 'Carol Singh', tags: ['monthly', 'regulatory', 'capital', 'basel'], status: 'scheduled', enabled: true,
  },
  {
    id: 'rpt-011', name: 'Break Resolution SLA Tracker',
    category: 'SLA', type: 'SLA Breach Detail',
    frequency: 'weekly', lastRun: '2026-05-17T08:30:00Z', nextRun: '2026-05-24T08:30:00Z',
    lastDurationSec: 64, lastSizeKB: 780,  successRate: 87.5,
    recipients: ['alice.chen@bank.com', 'carol.singh@bank.com', 'bob.martinez@bank.com'],
    format: 'Excel', params: { slaType: 'Break Resolution', threshold: '24h', currency: 'All' },
    owner: 'Alice Chen', tags: ['weekly', 'sla', 'breaks', 'resolution'], status: 'scheduled', enabled: true,
  },
  {
    id: 'rpt-012', name: 'Nostro Balance Snapshot',
    category: 'Reconciliation', type: 'Balance Report',
    frequency: 'daily', lastRun: '2026-05-23T07:00:00Z', nextRun: '2026-05-23T19:00:00Z',
    lastDurationSec: 28, lastSizeKB: 180,  successRate: 100,
    recipients: ['alice.chen@bank.com', 'bob.martinez@bank.com'],
    format: 'PDF', params: { currency: 'All', includeForecasted: 'Yes' },
    owner: 'Bob Martinez', tags: ['daily', 'balance', 'snapshot'], status: 'paused', enabled: false,
  },
];

// ─── Reports: run history log ─────────────────────────────────────────────────

export interface ReportRunEntry {
  id:          string;
  reportId:    string;
  reportName:  string;
  status:      'completed' | 'failed' | 'running';
  startTime:   string;
  durationSec: number;
  sizeKB:      number;
  triggeredBy: string;
  failReason?: string;
}

export const reportRunHistory: ReportRunEntry[] = [
  { id: 'rh-001', reportId: 'rpt-008', reportName: 'High-Value Transaction Report',         status: 'completed', startTime: '2026-05-23T06:00:00Z', durationSec: 34,  sizeKB: 290,  triggeredBy: 'scheduler' },
  { id: 'rh-002', reportId: 'rpt-012', reportName: 'Nostro Balance Snapshot',               status: 'completed', startTime: '2026-05-23T07:00:00Z', durationSec: 28,  sizeKB: 180,  triggeredBy: 'scheduler' },
  { id: 'rh-003', reportId: 'rpt-006', reportName: 'AI Match Review Export',                status: 'completed', startTime: '2026-05-23T07:00:00Z', durationSec: 18,  sizeKB: 490,  triggeredBy: 'Alice Chen' },
  { id: 'rh-004', reportId: 'rpt-005', reportName: 'ECB EUR Variance Report',               status: 'failed',    startTime: '2026-05-23T08:00:00Z', durationSec: 0,   sizeKB: 0,    triggeredBy: 'scheduler', failReason: 'ECB API timeout' },
  { id: 'rh-005', reportId: 'rpt-007', reportName: 'SWIFT Message Audit Trail',             status: 'completed', startTime: '2026-05-22T23:00:00Z', durationSec: 210, sizeKB: 8400, triggeredBy: 'scheduler' },
  { id: 'rh-006', reportId: 'rpt-001', reportName: 'Daily Nostro Reconciliation Summary',   status: 'completed', startTime: '2026-05-22T18:00:00Z', durationSec: 42,  sizeKB: 380,  triggeredBy: 'scheduler' },
  { id: 'rh-007', reportId: 'rpt-009', reportName: 'SGD DBS Connectivity Report',           status: 'completed', startTime: '2026-05-22T18:30:00Z', durationSec: 12,  sizeKB: 110,  triggeredBy: 'Dan Okafor' },
  { id: 'rh-008', reportId: 'rpt-004', reportName: 'Counterparty Match Rate Report',        status: 'completed', startTime: '2026-05-17T10:00:00Z', durationSec: 55,  sizeKB: 620,  triggeredBy: 'scheduler' },
  { id: 'rh-009', reportId: 'rpt-002', reportName: 'Weekly Break Analysis Report',          status: 'failed',    startTime: '2026-05-17T09:00:00Z', durationSec: 88,  sizeKB: 0,    triggeredBy: 'scheduler', failReason: 'Timeout after 88s — DB lock contention' },
  { id: 'rh-010', reportId: 'rpt-011', reportName: 'Break Resolution SLA Tracker',         status: 'completed', startTime: '2026-05-17T08:30:00Z', durationSec: 64,  sizeKB: 780,  triggeredBy: 'scheduler' },
  { id: 'rh-011', reportId: 'rpt-001', reportName: 'Daily Nostro Reconciliation Summary',   status: 'completed', startTime: '2026-05-21T18:00:00Z', durationSec: 39,  sizeKB: 372,  triggeredBy: 'scheduler' },
  { id: 'rh-012', reportId: 'rpt-005', reportName: 'ECB EUR Variance Report',               status: 'completed', startTime: '2026-05-21T08:00:00Z', durationSec: 44,  sizeKB: 310,  triggeredBy: 'scheduler' },
  { id: 'rh-013', reportId: 'rpt-008', reportName: 'High-Value Transaction Report',         status: 'completed', startTime: '2026-05-22T06:00:00Z', durationSec: 36,  sizeKB: 295,  triggeredBy: 'scheduler' },
  { id: 'rh-014', reportId: 'rpt-007', reportName: 'SWIFT Message Audit Trail',             status: 'completed', startTime: '2026-05-21T23:00:00Z', durationSec: 198, sizeKB: 8210, triggeredBy: 'scheduler' },
  { id: 'rh-015', reportId: 'rpt-006', reportName: 'AI Match Review Export',                status: 'completed', startTime: '2026-05-20T14:00:00Z', durationSec: 22,  sizeKB: 512,  triggeredBy: 'Bob Martinez' },
];

// ─── Reports: subscribers ─────────────────────────────────────────────────────

export interface ReportSubscriber {
  id:         string;
  name:       string;
  email:      string;
  role:       string;
  reportIds:  string[];
  delivery:   'email' | 'email+portal';
  active:     boolean;
}

export const reportSubscribers: ReportSubscriber[] = [
  { id: 'sub-001', name: 'Alice Chen',    email: 'alice.chen@bank.com',    role: 'Reconciliation Lead', reportIds: ['rpt-001','rpt-002','rpt-004','rpt-006','rpt-008','rpt-011','rpt-012'], delivery: 'email+portal', active: true  },
  { id: 'sub-002', name: 'Bob Martinez',  email: 'bob.martinez@bank.com',  role: 'Ops Analyst',         reportIds: ['rpt-001','rpt-002','rpt-007','rpt-011','rpt-012'],                    delivery: 'email',        active: true  },
  { id: 'sub-003', name: 'Carol Singh',   email: 'carol.singh@bank.com',   role: 'Risk Manager',        reportIds: ['rpt-002','rpt-003','rpt-008','rpt-010','rpt-011'],                    delivery: 'email+portal', active: true  },
  { id: 'sub-004', name: 'Dan Okafor',    email: 'dan.okafor@bank.com',    role: 'Ops Analyst',         reportIds: ['rpt-001','rpt-005','rpt-009'],                                        delivery: 'email',        active: true  },
  { id: 'sub-005', name: 'Eva Müller',    email: 'eva.muller@bank.com',    role: 'Compliance Officer',  reportIds: ['rpt-003','rpt-007','rpt-010'],                                        delivery: 'email+portal', active: true  },
  { id: 'sub-006', name: 'Frank Liu',     email: 'frank.liu@bank.com',     role: 'CFO',                 reportIds: ['rpt-003','rpt-008','rpt-010'],                                        delivery: 'email',        active: true  },
  { id: 'sub-007', name: 'Grace Park',    email: 'grace.park@bank.com',    role: 'Treasury',            reportIds: ['rpt-001','rpt-004','rpt-008'],                                        delivery: 'email',        active: false },
  { id: 'sub-008', name: 'ECB Ops Team',  email: 'ecb-ops@bank.com',       role: 'External Distribution',reportIds: ['rpt-005'],                                                           delivery: 'email',        active: true  },
  { id: 'sub-009', name: 'Risk Team DL',  email: 'risk@bank.com',          role: 'Distribution List',   reportIds: ['rpt-008','rpt-010'],                                                  delivery: 'email',        active: true  },
  { id: 'sub-010', name: 'Compliance DL', email: 'compliance@bank.com',    role: 'Distribution List',   reportIds: ['rpt-007','rpt-010'],                                                  delivery: 'email',        active: true  },
];

// ─── Reports: 7-day delivery stats ────────────────────────────────────────────

const rptDays = Array.from({ length: 7 }, (_, i) => {
  const d = new Date('2026-05-17'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit' });
});

export const reportDeliveryStats7d = rptDays.map((date, i) => ({
  date,
  sent:    Math.round(14 + Math.sin(i / 1.5) * 3),
  failed:  Math.max(0, Math.round(1.2 - Math.cos(i) * 0.8)),
  avgSec:  Math.round(62 + Math.sin(i / 2) * 28),
}));

// ─── Reports: templates ───────────────────────────────────────────────────────

export interface ReportTemplate {
  id:          string;
  name:        string;
  category:    ReportCategory;
  description: string;
  defaultFreq: ReportFreq;
  defaultFmt:  ReportFormat;
  params:      string[];
  usageCount:  number;
}

export const reportTemplates: ReportTemplate[] = [
  { id: 'tpl-001', name: 'Reconciliation Summary',   category: 'Reconciliation', description: 'Daily or intraday reconciliation roll-up with match rate, breaks, and variance by currency.',      defaultFreq: 'daily',     defaultFmt: 'PDF',   params: ['currency','includeBreaks','includeMatched','threshold'],      usageCount: 24 },
  { id: 'tpl-002', name: 'Break Detail Export',       category: 'Break Analysis', description: 'Full break listing with root cause, age bucket, counterparty, and assigned analyst.',               defaultFreq: 'weekly',    defaultFmt: 'Excel', params: ['currency','breakType','threshold','ageBucket'],               usageCount: 18 },
  { id: 'tpl-003', name: 'SLA Compliance Dashboard',  category: 'SLA',            description: '5-SLA compliance scorecard with weekly trend, met/missed counts, and breach detail.',               defaultFreq: 'monthly',   defaultFmt: 'PDF',   params: ['period','includeHeatmap','includeCounterparty'],              usageCount: 12 },
  { id: 'tpl-004', name: 'Variance Analysis',         category: 'Variance',       description: 'Variance drill-down by counterparty and currency with FX-adjusted amounts.',                        defaultFreq: 'daily',     defaultFmt: 'PDF',   params: ['currency','counterparty','threshold'],                        usageCount: 9  },
  { id: 'tpl-005', name: 'Counterparty Performance',  category: 'Analytics',      description: 'Match rate heatmap, volume, break age, and SLA breach per counterparty.',                           defaultFreq: 'weekly',    defaultFmt: 'CSV',   params: ['counterparty','currency','minVolume'],                        usageCount: 15 },
  { id: 'tpl-006', name: 'AI Match Quality Report',   category: 'AI Matching',    description: 'AI confidence distribution, false-positive rate, auto vs manual ratio, weekly trend.',              defaultFreq: 'weekly',    defaultFmt: 'CSV',   params: ['confidence','status','limit'],                               usageCount: 7  },
  { id: 'tpl-007', name: 'Regulatory Audit Export',   category: 'Regulatory',     description: 'Full SWIFT message audit trail, value-date compliance, and archive timestamps.',                    defaultFreq: 'daily',     defaultFmt: 'CSV',   params: ['messageType','currency','includeArchived'],                   usageCount: 21 },
  { id: 'tpl-008', name: 'Custom Ad-Hoc Query',       category: 'Custom',         description: 'Free-form SQL-backed export with configurable columns, filters, and date ranges.',                  defaultFreq: 'on-demand', defaultFmt: 'CSV',   params: ['query','dateFrom','dateTo','limit'],                          usageCount: 31 },
];

// ─── Collaboration: announcements ─────────────────────────────────────────────

export type CollabAnnCategory = 'incident' | 'policy' | 'status' | 'maintenance' | 'recognition';

export interface CollabAnnouncement {
  id:           string;
  author:       string;
  role:         string;
  avatar:       string;
  pinned:       boolean;
  ts:           string;
  title:        string;
  body:         string;
  likes:        number;
  commentCount: number;
  category:     CollabAnnCategory;
  attachments?: string[];
  audience:     string;
}

export const collabAnnouncements: CollabAnnouncement[] = [
  {
    id: 'ann-001', author: 'Alice Chen', role: 'Reconciliation Lead', avatar: 'AC', pinned: true,
    ts: '2026-05-23T07:00:00Z',
    title: 'ECB EUR Feed Outage — Manual Fallback Active',
    body: 'ECB API is averaging 1.8s response times as of 07:00 UTC. The ops team has activated the manual fallback process. All EUR nostro breaks must be routed through NostroSearch for manual review until the feed stabilises. Expected resolution: 14:00 UTC. Track updates in this thread.',
    likes: 14, commentCount: 7, category: 'incident', attachments: ['ECB_Fallback_Runbook_v3.pdf'], audience: 'All Ops',
  },
  {
    id: 'ann-002', author: 'Bob Martinez', role: 'Ops Manager', avatar: 'BM', pinned: false,
    ts: '2026-05-22T16:30:00Z',
    title: 'T-1 End-of-Day Reconciliation Closed',
    body: 'T-1 reconciliation is closed with a 98.6% match rate across all currencies. Outstanding breaks: EUR 228, SGD 164. Escalation notices sent to respective counterparty desks. No SLA breaches recorded for the day.',
    likes: 9, commentCount: 3, category: 'status', audience: 'All Ops',
  },
  {
    id: 'ann-003', author: 'Carol Singh', role: 'Risk Officer', avatar: 'CS', pinned: true,
    ts: '2026-05-22T10:00:00Z',
    title: 'New SLA Thresholds Effective Jun 1',
    body: 'From June 1, break resolution SLA tightens from 24 h → 18 h across all currencies. All exception queues require re-prioritisation before May 31. Updated runbooks and training materials are published on the docs portal. Please confirm team readiness by May 28.',
    likes: 22, commentCount: 11, category: 'policy', attachments: ['SLA_Policy_2026_v2.pdf', 'Training_Schedule.xlsx'], audience: 'All Teams',
  },
  {
    id: 'ann-004', author: 'Dan Okafor', role: 'Ops Analyst', avatar: 'DO', pinned: false,
    ts: '2026-05-21T09:15:00Z',
    title: 'DBS SGD Integration Maintenance Window — May 24',
    body: 'Scheduled maintenance for the DBS SGD Nostro API connector on May 24, 22:00–02:00 UTC. No automated statements will be received during this window. Ops team to use previous-day balances for intraday reconciliation. Standby escalation roster attached.',
    likes: 5, commentCount: 2, category: 'maintenance', attachments: ['DBS_Maintenance_Roster.pdf'], audience: 'SGD Ops',
  },
  {
    id: 'ann-005', author: 'Alice Chen', role: 'Reconciliation Lead', avatar: 'AC', pinned: false,
    ts: '2026-05-20T17:00:00Z',
    title: 'Q1 Performance Review — Reconciliation KPIs',
    body: 'Q1 reconciliation performance: match rate 98.9% (target 98.5% ✓), SLA compliance 97.1% (target 95% ✓), break age < 24 h: 89% (target 85% ✓). Exceptional work by the full team. Q2 targets to be circulated next week.',
    likes: 34, commentCount: 15, category: 'recognition', audience: 'All Ops',
  },
  {
    id: 'ann-006', author: 'Eva Müller', role: 'Compliance Officer', avatar: 'EM', pinned: false,
    ts: '2026-05-19T11:30:00Z',
    title: 'Regulatory Audit Scheduled — Jun 3–7',
    body: 'External regulatory audit covering SWIFT audit trails and nostro reconciliation controls is scheduled for Jun 3–7. All teams are required to ensure complete run history and break evidence packs are available. Audit contact: Eva Müller.',
    likes: 8, commentCount: 6, category: 'policy', audience: 'All Teams',
  },
  {
    id: 'ann-007', author: 'Bob Martinez', role: 'Ops Manager', avatar: 'BM', pinned: false,
    ts: '2026-05-18T08:45:00Z',
    title: 'CHF Correspondent Bank Migration Complete',
    body: 'CHF nostro correspondent bank migration to UBS completed successfully. All CHF SWIFT messages are now routing through the new BIC. No breaks have been identified from the cutover. Monitoring continues for 48 h.',
    likes: 11, commentCount: 4, category: 'status', audience: 'CHF Ops',
  },
  {
    id: 'ann-008', author: 'Carol Singh', role: 'Risk Officer', avatar: 'CS', pinned: false,
    ts: '2026-05-17T14:00:00Z',
    title: 'JPY High-Value Monitoring — Daily Limit Raised',
    body: 'With effect from May 18, the JPY daily high-value monitoring threshold is raised from ¥500M to ¥750M to reflect increased settlement volumes. Alert rules updated in NostroAlerts. Confirm awareness in the thread.',
    likes: 6, commentCount: 8, category: 'policy', audience: 'JPY Ops',
  },
];

// ─── Collaboration: approvals ─────────────────────────────────────────────────

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'escalated' | 'expired';
export type ApprovalType   = 'manual-match' | 'sla-extension' | 'auto-close' | 'write-off' | 'override';

export interface CollabApproval {
  id:           string;
  ref:          string;
  type:         ApprovalType;
  amount:       number;
  currency:     string;
  requestor:    string;
  approver:     string;
  reason:       string;
  status:       ApprovalStatus;
  raised:       string;
  slaDeadline:  string;
  priority:     'critical' | 'high' | 'normal';
  escalationLv: number;
  comments:     { author: string; ts: string; text: string }[];
}

export const collabApprovals: CollabApproval[] = [
  {
    id: 'appr-001', ref: 'EUR-BRK-0047', type: 'manual-match',  amount: 450000, currency: 'EUR',
    requestor: 'Alice Chen',   approver: 'Bob Martinez',
    reason: 'ECB API lag confirmed by counterparty. Nostro and their ledger agree on T-1 basis. Approve manual match to clear break.',
    status: 'pending', raised: '2026-05-23T08:00:00Z', slaDeadline: '2026-05-23T20:00:00Z',
    priority: 'critical', escalationLv: 1,
    comments: [{ author: 'Alice Chen', ts: '2026-05-23T08:30:00Z', text: 'ECB operations team email attached in break evidence pack.' }],
  },
  {
    id: 'appr-002', ref: 'SGD-BRK-0012', type: 'sla-extension', amount: 560000, currency: 'SGD',
    requestor: 'Dan Okafor',   approver: 'Alice Chen',
    reason: 'DBS feed has been missing since T-1. DBS support ticket #DBS-45892 raised. Requesting 48-hour SLA extension pending feed restoration.',
    status: 'pending', raised: '2026-05-23T06:30:00Z', slaDeadline: '2026-05-23T18:30:00Z',
    priority: 'high', escalationLv: 1,
    comments: [],
  },
  {
    id: 'appr-003', ref: 'CHF-WRK-0003', type: 'auto-close',    amount: 20000,  currency: 'CHF',
    requestor: 'Bob Martinez', approver: 'Alice Chen',
    reason: 'Variance of CHF 20,000 is within the ±0.05% tolerance band for UBS CHF nostro. Request auto-close per tolerance policy v2.',
    status: 'approved', raised: '2026-05-22T14:00:00Z', slaDeadline: '2026-05-23T14:00:00Z',
    priority: 'normal', escalationLv: 0,
    comments: [{ author: 'Alice Chen', ts: '2026-05-22T15:10:00Z', text: 'Confirmed within tolerance. Approved.' }],
  },
  {
    id: 'appr-004', ref: 'GBP-BRK-0008', type: 'manual-match',  amount: 8200,   currency: 'GBP',
    requestor: 'Carol Singh',  approver: 'Bob Martinez',
    reason: 'Barclays confirmed duplicate reference resolved on their side. SWIFT confirmation MT900 received. Request break closure.',
    status: 'rejected', raised: '2026-05-22T11:00:00Z', slaDeadline: '2026-05-22T23:00:00Z',
    priority: 'normal', escalationLv: 0,
    comments: [{ author: 'Bob Martinez', ts: '2026-05-22T13:00:00Z', text: 'MT900 ref does not match our records. Returning for investigation.' }],
  },
  {
    id: 'appr-005', ref: 'USD-BRK-0031', type: 'write-off',      amount: 1200,   currency: 'USD',
    requestor: 'Alice Chen',   approver: 'Carol Singh',
    reason: 'USD 1,200 residual from Dec 2025 CHIPS settlement. Aged 150+ days, all investigation exhausted. Requesting write-off per policy §7.4.',
    status: 'pending', raised: '2026-05-23T09:00:00Z', slaDeadline: '2026-05-24T17:00:00Z',
    priority: 'normal', escalationLv: 0,
    comments: [],
  },
  {
    id: 'appr-006', ref: 'JPY-BRK-0019', type: 'sla-extension',  amount: 98000000, currency: 'JPY',
    requestor: 'Bob Martinez', approver: 'Carol Singh',
    reason: 'BOJ holiday on May 25 means value-date correction cannot be processed until May 26. Requesting 48-hour SLA extension.',
    status: 'escalated', raised: '2026-05-22T08:00:00Z', slaDeadline: '2026-05-23T08:00:00Z',
    priority: 'high', escalationLv: 2,
    comments: [
      { author: 'Alice Chen',  ts: '2026-05-22T10:00:00Z', text: 'Escalated to Level 2 — requires Risk Officer sign-off for JPY high-value.' },
      { author: 'Carol Singh', ts: '2026-05-22T12:00:00Z', text: 'Under review.' },
    ],
  },
  {
    id: 'appr-007', ref: 'EUR-BRK-0051', type: 'override',       amount: 230000, currency: 'EUR',
    requestor: 'Dan Okafor',   approver: 'Alice Chen',
    reason: 'Counterparty Deutsche Bank sent amended MT940 post cut-off. Override required to reprocess against amended statement.',
    status: 'pending', raised: '2026-05-23T10:30:00Z', slaDeadline: '2026-05-24T10:30:00Z',
    priority: 'high', escalationLv: 1,
    comments: [],
  },
  {
    id: 'appr-008', ref: 'SGD-WRK-0004', type: 'auto-close',     amount: 5500,   currency: 'SGD',
    requestor: 'Dan Okafor',   approver: 'Bob Martinez',
    reason: 'SGD 5,500 rounding difference from DBS batch netting. Within tolerance. Request auto-close.',
    status: 'approved', raised: '2026-05-21T15:00:00Z', slaDeadline: '2026-05-22T15:00:00Z',
    priority: 'normal', escalationLv: 0,
    comments: [{ author: 'Bob Martinez', ts: '2026-05-21T16:30:00Z', text: 'Approved — rounding tolerance confirmed.' }],
  },
];

// ─── Collaboration: mentions ──────────────────────────────────────────────────

export type MentionContextType = 'break' | 'run' | 'alert' | 'announcement' | 'approval' | 'task';

export interface CollabMention {
  id:          string;
  from:        string;
  fromRole:    string;
  avatar:      string;
  ts:          string;
  context:     string;
  contextType: MentionContextType;
  msg:         string;
  read:        boolean;
  priority:    'urgent' | 'normal';
  replied:     boolean;
}

export const collabMentions: CollabMention[] = [
  { id: 'men-001', from: 'Bob Martinez', fromRole: 'Ops Manager',        avatar: 'BM', ts: '2026-05-23T09:15:00Z', context: 'EUR-BRK-0047', contextType: 'break',        msg: '@you ECB confirmed the timing lag via email. Can you approve the manual match by EOD today?',                                         read: false, priority: 'urgent', replied: false },
  { id: 'men-002', from: 'Alice Chen',   fromRole: 'Reconciliation Lead', avatar: 'AC', ts: '2026-05-23T08:45:00Z', context: 'SGD DBS Feed',  contextType: 'alert',        msg: '@you DBS support ticket #DBS-45892 raised. Please monitor feed status and update the SLA extension request when feed restores.',          read: false, priority: 'urgent', replied: false },
  { id: 'men-003', from: 'Carol Singh',  fromRole: 'Risk Officer',        avatar: 'CS', ts: '2026-05-23T08:00:00Z', context: 'JPY-BRK-0019', contextType: 'approval',     msg: '@you The JPY escalated approval needs Risk sign-off. I\'ve reviewed and need your notes on the BOJ holiday before I can approve.',          read: false, priority: 'normal', replied: false },
  { id: 'men-004', from: 'Dan Okafor',   fromRole: 'Ops Analyst',         avatar: 'DO', ts: '2026-05-23T07:30:00Z', context: 'Run RUN-20260523', contextType: 'run',       msg: '@you Today\'s morning run completed with 3 critical breaks. Can you review EUR-BRK-0047 and EUR-BRK-0051 before 10:00?',                  read: false, priority: 'urgent', replied: false },
  { id: 'men-005', from: 'Alice Chen',   fromRole: 'Reconciliation Lead', avatar: 'AC', ts: '2026-05-22T17:30:00Z', context: 'SLA Policy',   contextType: 'announcement', msg: '@you Please review the new SLA runbook (v2) and confirm that team training is scheduled before May 28.',                                    read: true,  priority: 'normal', replied: true  },
  { id: 'men-006', from: 'Bob Martinez', fromRole: 'Ops Manager',        avatar: 'BM', ts: '2026-05-22T16:00:00Z', context: 'CHF-WRK-0003', contextType: 'approval',     msg: '@you Approval appr-003 is awaiting your sign-off. CHF variance within tolerance — should be quick.',                                         read: true,  priority: 'normal', replied: true  },
  { id: 'men-007', from: 'Eva Müller',   fromRole: 'Compliance Officer',  avatar: 'EM', ts: '2026-05-22T11:00:00Z', context: 'Audit Jun 3',  contextType: 'task',         msg: '@you I\'ve assigned you the SWIFT audit trail evidence pack task. Target completion: May 30. See Tasks tab.',                              read: true,  priority: 'normal', replied: false },
  { id: 'men-008', from: 'Carol Singh',  fromRole: 'Risk Officer',        avatar: 'CS', ts: '2026-05-21T14:15:00Z', context: 'USD-BRK-0031', contextType: 'break',        msg: '@you The USD write-off request needs your final confirmation before it goes to the approval queue. Please confirm ageing data is complete.', read: true,  priority: 'normal', replied: true  },
  { id: 'men-009', from: 'Dan Okafor',   fromRole: 'Ops Analyst',         avatar: 'DO', ts: '2026-05-21T09:00:00Z', context: 'SGD-BRK-0012', contextType: 'break',        msg: '@you DBS still not sending statements. Should we escalate to Level 2 now?',                                                                  read: true,  priority: 'urgent', replied: true  },
  { id: 'men-010', from: 'Alice Chen',   fromRole: 'Reconciliation Lead', avatar: 'AC', ts: '2026-05-20T16:30:00Z', context: 'Q1 Review',    contextType: 'announcement', msg: '@you Great Q1 numbers. Can you put together a slide on break root-cause trends for the all-hands on Jun 2?',                                  read: true,  priority: 'normal', replied: true  },
];

// ─── Collaboration: activity feed ────────────────────────────────────────────

export type ActivityType = 'approval' | 'comment' | 'mention' | 'status-change' | 'announcement' | 'assignment' | 'escalation' | 'resolution';

export interface CollabActivity {
  id:     string;
  type:   ActivityType;
  actor:  string;
  avatar: string;
  ts:     string;
  title:  string;
  detail: string;
  entity: string;
  link:   string;
}

export const collabActivityFeed: CollabActivity[] = [
  { id: 'act-001', type: 'announcement',  actor: 'Alice Chen',   avatar: 'AC', ts: '2026-05-23T07:00:00Z', title: 'Incident announced',       detail: 'ECB EUR Feed Outage — Manual Fallback Active',                                entity: 'ann-001',     link: '#announcements' },
  { id: 'act-002', type: 'approval',      actor: 'Alice Chen',   avatar: 'AC', ts: '2026-05-23T08:00:00Z', title: 'Approval requested',       detail: 'Manual match approval for EUR-BRK-0047 (€450,000)',                           entity: 'appr-001',    link: '#approvals' },
  { id: 'act-003', type: 'mention',       actor: 'Bob Martinez', avatar: 'BM', ts: '2026-05-23T09:15:00Z', title: 'Mentioned you',            detail: 'On EUR-BRK-0047: ECB confirmed the timing lag. Can you approve?',             entity: 'men-001',     link: '#mentions' },
  { id: 'act-004', type: 'approval',      actor: 'Dan Okafor',   avatar: 'DO', ts: '2026-05-23T06:30:00Z', title: 'SLA extension requested',  detail: 'SGD-BRK-0012: 48-hour SLA extension while DBS feed is down',                 entity: 'appr-002',    link: '#approvals' },
  { id: 'act-005', type: 'escalation',    actor: 'Alice Chen',   avatar: 'AC', ts: '2026-05-22T10:00:00Z', title: 'Escalated to Level 2',     detail: 'JPY-BRK-0019 escalated — requires Risk Officer sign-off',                    entity: 'appr-006',    link: '#approvals' },
  { id: 'act-006', type: 'approval',      actor: 'Alice Chen',   avatar: 'AC', ts: '2026-05-22T15:10:00Z', title: 'Approval granted',         detail: 'CHF-WRK-0003 auto-close approved — within tolerance',                        entity: 'appr-003',    link: '#approvals' },
  { id: 'act-007', type: 'announcement',  actor: 'Bob Martinez', avatar: 'BM', ts: '2026-05-22T16:30:00Z', title: 'Status update posted',     detail: 'T-1 EOD reconciliation closed: 98.6% match rate',                            entity: 'ann-002',     link: '#announcements' },
  { id: 'act-008', type: 'comment',       actor: 'Alice Chen',   avatar: 'AC', ts: '2026-05-22T15:10:00Z', title: 'Comment on approval',      detail: 'CHF-WRK-0003: Confirmed within tolerance. Approved.',                        entity: 'appr-003',    link: '#approvals' },
  { id: 'act-009', type: 'approval',      actor: 'Bob Martinez', avatar: 'BM', ts: '2026-05-22T13:00:00Z', title: 'Approval rejected',        detail: 'GBP-BRK-0008: MT900 ref does not match — returned for investigation',        entity: 'appr-004',    link: '#approvals' },
  { id: 'act-010', type: 'status-change', actor: 'System',       avatar: 'SY', ts: '2026-05-22T18:00:00Z', title: 'Run completed',            detail: 'Daily reconciliation run RUN-20260522 completed: 98.6% match rate',          entity: 'RUN-20260522', link: '#' },
  { id: 'act-011', type: 'assignment',    actor: 'Eva Müller',   avatar: 'EM', ts: '2026-05-22T11:00:00Z', title: 'Task assigned',            detail: 'SWIFT audit trail evidence pack assigned to you — due May 30',               entity: 'task-006',    link: '#tasks' },
  { id: 'act-012', type: 'announcement',  actor: 'Carol Singh',  avatar: 'CS', ts: '2026-05-22T10:00:00Z', title: 'Policy update posted',     detail: 'New SLA Thresholds Effective Jun 1 — breaks from 24 h → 18 h',              entity: 'ann-003',     link: '#announcements' },
  { id: 'act-013', type: 'approval',      actor: 'Bob Martinez', avatar: 'BM', ts: '2026-05-21T16:30:00Z', title: 'Approval granted',         detail: 'SGD-WRK-0004 auto-close approved — rounding tolerance confirmed',           entity: 'appr-008',    link: '#approvals' },
  { id: 'act-014', type: 'resolution',    actor: 'Dan Okafor',   avatar: 'DO', ts: '2026-05-21T14:00:00Z', title: 'Break resolved',           detail: 'CHF-BRK-0022 closed — UBS confirmed amended SWIFT message received',        entity: 'CHF-BRK-0022', link: '#' },
  { id: 'act-015', type: 'announcement',  actor: 'Alice Chen',   avatar: 'AC', ts: '2026-05-20T17:00:00Z', title: 'Recognition posted',       detail: 'Q1 Performance Review — Reconciliation KPIs: all targets met',              entity: 'ann-005',     link: '#announcements' },
];

// ─── Collaboration: tasks ─────────────────────────────────────────────────────

export type TaskStatus   = 'open' | 'in-progress' | 'resolved' | 'escalated';
export type TaskPriority = 'critical' | 'high' | 'normal' | 'low';

export interface CollabTask {
  id:           string;
  title:        string;
  description:  string;
  assignee:     string;
  assigneeAvatar: string;
  status:       TaskStatus;
  priority:     TaskPriority;
  linkedEntity: string;
  linkedType:   string;
  dueDate:      string;
  createdBy:    string;
  createdAt:    string;
  commentCount: number;
  tags:         string[];
}

export const collabTasks: CollabTask[] = [
  { id: 'task-001', title: 'Resolve EUR-BRK-0047 manual match',         description: 'Obtain ECB confirmation email and submit manual match approval for EUR 450k break.',      assignee: 'Alice Chen',  assigneeAvatar: 'AC', status: 'in-progress', priority: 'critical', linkedEntity: 'EUR-BRK-0047',    linkedType: 'break',        dueDate: '2026-05-23T20:00:00Z', createdBy: 'Bob Martinez', createdAt: '2026-05-23T07:30:00Z', commentCount: 3, tags: ['eur', 'ecb', 'manual-match'] },
  { id: 'task-002', title: 'Monitor DBS SGD feed restoration',           description: 'Track DBS support ticket #DBS-45892. Update SLA extension request once feed restores.',   assignee: 'Dan Okafor',  assigneeAvatar: 'DO', status: 'in-progress', priority: 'high',     linkedEntity: 'SGD-BRK-0012',    linkedType: 'break',        dueDate: '2026-05-24T18:00:00Z', createdBy: 'Alice Chen',  createdAt: '2026-05-23T06:45:00Z', commentCount: 1, tags: ['sgd', 'dbs', 'feed'] },
  { id: 'task-003', title: 'Investigate GBP-BRK-0008 MT900 mismatch',   description: 'Cross-check Barclays MT900 ref against SWIFT archive. Determine correct break owner.',   assignee: 'Carol Singh', assigneeAvatar: 'CS', status: 'open',        priority: 'high',     linkedEntity: 'GBP-BRK-0008',    linkedType: 'break',        dueDate: '2026-05-24T12:00:00Z', createdBy: 'Bob Martinez', createdAt: '2026-05-22T14:00:00Z', commentCount: 2, tags: ['gbp', 'barclays', 'swift'] },
  { id: 'task-004', title: 'Prepare SLA runbook training schedule',      description: 'Schedule team training on new 18-hour SLA runbook. Confirm all ops staff by May 28.',     assignee: 'Bob Martinez',assigneeAvatar: 'BM', status: 'open',        priority: 'high',     linkedEntity: 'ann-003',         linkedType: 'announcement', dueDate: '2026-05-28T17:00:00Z', createdBy: 'Carol Singh', createdAt: '2026-05-22T10:30:00Z', commentCount: 4, tags: ['sla', 'training', 'policy'] },
  { id: 'task-005', title: 'USD-BRK-0031 write-off documentation',       description: 'Complete ageing evidence pack for USD 1,200 write-off request per policy §7.4.',          assignee: 'Alice Chen',  assigneeAvatar: 'AC', status: 'in-progress', priority: 'normal',   linkedEntity: 'USD-BRK-0031',    linkedType: 'break',        dueDate: '2026-05-24T17:00:00Z', createdBy: 'Alice Chen',  createdAt: '2026-05-23T09:05:00Z', commentCount: 0, tags: ['usd', 'write-off'] },
  { id: 'task-006', title: 'SWIFT audit trail evidence pack',             description: 'Compile SWIFT MT940/MT950 audit trail for Jun 3–7 regulatory audit. Due: May 30.',       assignee: 'Dan Okafor',  assigneeAvatar: 'DO', status: 'open',        priority: 'high',     linkedEntity: 'Audit Jun 3',     linkedType: 'compliance',   dueDate: '2026-05-30T17:00:00Z', createdBy: 'Eva Müller',  createdAt: '2026-05-22T11:00:00Z', commentCount: 1, tags: ['audit', 'swift', 'regulatory'] },
  { id: 'task-007', title: 'JPY escalation — Risk Officer sign-off',     description: 'Chase Carol Singh for Level-2 sign-off on JPY-BRK-0019 SLA extension approval.',         assignee: 'Bob Martinez',assigneeAvatar: 'BM', status: 'escalated',   priority: 'high',     linkedEntity: 'appr-006',        linkedType: 'approval',     dueDate: '2026-05-23T17:00:00Z', createdBy: 'Alice Chen',  createdAt: '2026-05-22T10:05:00Z', commentCount: 2, tags: ['jpy', 'escalation', 'risk'] },
  { id: 'task-008', title: 'Q2 target distribution to team',              description: 'Prepare Q2 reconciliation KPI targets and circulate to all ops team leads.',              assignee: 'Alice Chen',  assigneeAvatar: 'AC', status: 'open',        priority: 'low',      linkedEntity: 'ann-005',         linkedType: 'announcement', dueDate: '2026-05-27T17:00:00Z', createdBy: 'Alice Chen',  createdAt: '2026-05-20T17:30:00Z', commentCount: 0, tags: ['q2', 'targets'] },
  { id: 'task-009', title: 'DBS maintenance standby roster confirmation', description: 'Confirm standby ops roster for DBS maintenance window May 24, 22:00–02:00 UTC.',         assignee: 'Bob Martinez',assigneeAvatar: 'BM', status: 'open',        priority: 'normal',   linkedEntity: 'ann-004',         linkedType: 'announcement', dueDate: '2026-05-24T18:00:00Z', createdBy: 'Dan Okafor', createdAt: '2026-05-21T09:30:00Z', commentCount: 0, tags: ['dbs', 'maintenance', 'sgd'] },
  { id: 'task-010', title: 'Break root-cause trends slide for all-hands', description: 'Build slide on break root-cause trends Q1 for all-hands meeting Jun 2.',                 assignee: 'Alice Chen',  assigneeAvatar: 'AC', status: 'open',        priority: 'normal',   linkedEntity: 'ann-005',         linkedType: 'announcement', dueDate: '2026-06-01T17:00:00Z', createdBy: 'Alice Chen',  createdAt: '2026-05-20T17:00:00Z', commentCount: 1, tags: ['q1', 'allhands', 'breaks'] },
  { id: 'task-011', title: 'EUR-BRK-0051 Deutsche Bank amended reprocess', description: 'Reprocess EUR-BRK-0051 once override approval granted — amended MT940 received.',     assignee: 'Dan Okafor',  assigneeAvatar: 'DO', status: 'open',        priority: 'high',     linkedEntity: 'EUR-BRK-0051',    linkedType: 'break',        dueDate: '2026-05-24T09:00:00Z', createdBy: 'Dan Okafor', createdAt: '2026-05-23T10:35:00Z', commentCount: 0, tags: ['eur', 'deutsche', 'reprocess'] },
  { id: 'task-012', title: 'CHF correspondent bank post-migration check', description: 'Run 48-hour post-cutover monitoring for CHF UBS migration. Confirm no new breaks.',      assignee: 'Carol Singh', assigneeAvatar: 'CS', status: 'resolved',    priority: 'normal',   linkedEntity: 'ann-007',         linkedType: 'announcement', dueDate: '2026-05-20T17:00:00Z', createdBy: 'Bob Martinez', createdAt: '2026-05-18T09:00:00Z', commentCount: 3, tags: ['chf', 'ubs', 'migration'] },
];

// ─── Collaboration: extended team ─────────────────────────────────────────────

export interface CollabTeamMember {
  id:             string;
  name:           string;
  role:           string;
  avatar:         string;
  online:         boolean;
  workload:       number;   // 0–100 %
  queueCount:     number;
  specialization: string[];
  lastActive:     string;
  timezone:       string;
  slaMet:         number;   // % SLA met this week
}

export const collabTeamExtended: CollabTeamMember[] = [
  { id: 'tm-001', name: 'Alice Chen',   role: 'Reconciliation Lead',  avatar: 'AC', online: true,  workload: 82, queueCount: 7,  specialization: ['EUR', 'USD', 'Manual Match'],    lastActive: '2026-05-23T09:45:00Z', timezone: 'UTC+0',  slaMet: 97 },
  { id: 'tm-002', name: 'Bob Martinez', role: 'Ops Manager',           avatar: 'BM', online: true,  workload: 65, queueCount: 4,  specialization: ['GBP', 'CHF', 'SWIFT Audit'],     lastActive: '2026-05-23T09:30:00Z', timezone: 'UTC+0',  slaMet: 100 },
  { id: 'tm-003', name: 'Carol Singh',  role: 'Risk Officer',          avatar: 'CS', online: true,  workload: 48, queueCount: 3,  specialization: ['JPY', 'Regulatory', 'Approvals'], lastActive: '2026-05-23T09:00:00Z', timezone: 'UTC+1',  slaMet: 100 },
  { id: 'tm-004', name: 'Dan Okafor',   role: 'Ops Analyst',           avatar: 'DO', online: true,  workload: 91, queueCount: 9,  specialization: ['SGD', 'HKD', 'DBS Integration'],  lastActive: '2026-05-23T09:50:00Z', timezone: 'UTC+8',  slaMet: 89 },
  { id: 'tm-005', name: 'Eva Müller',   role: 'Compliance Officer',    avatar: 'EM', online: false, workload: 35, queueCount: 2,  specialization: ['Regulatory', 'Audit', 'Policy'],  lastActive: '2026-05-22T18:00:00Z', timezone: 'UTC+1',  slaMet: 100 },
  { id: 'tm-006', name: 'Frank Liu',    role: 'Senior Analyst',        avatar: 'FL', online: true,  workload: 74, queueCount: 5,  specialization: ['USD', 'CHIPS', 'Break Analysis'], lastActive: '2026-05-23T08:55:00Z', timezone: 'UTC-5',  slaMet: 95 },
  { id: 'tm-007', name: 'Grace Park',   role: 'Ops Analyst',           avatar: 'GP', online: false, workload: 20, queueCount: 1,  specialization: ['JPY', 'KRW', 'BOJ Settlements'],  lastActive: '2026-05-22T14:30:00Z', timezone: 'UTC+9',  slaMet: 100 },
  { id: 'tm-008', name: 'Harry Kim',    role: 'Junior Analyst',        avatar: 'HK', online: true,  workload: 55, queueCount: 3,  specialization: ['EUR', 'GBP', 'Reconciliation'],   lastActive: '2026-05-23T09:40:00Z', timezone: 'UTC+0',  slaMet: 92 },
  { id: 'tm-009', name: 'Isabel Reyes', role: 'Ops Analyst',           avatar: 'IR', online: false, workload: 0,  queueCount: 0,  specialization: ['USD', 'CAD', 'FED Wire'],         lastActive: '2026-05-22T17:00:00Z', timezone: 'UTC-5',  slaMet: 98 },
  { id: 'tm-010', name: 'James Patel',  role: 'Tech Ops',              avatar: 'JP', online: true,  workload: 40, queueCount: 2,  specialization: ['Integrations', 'SWIFT', 'API'],   lastActive: '2026-05-23T09:20:00Z', timezone: 'UTC+5:30', slaMet: 100 },
];

// ─── Audit Log: extended events ───────────────────────────────────────────────

export type AuditActionCategory = 'auth' | 'data' | 'config' | 'approval' | 'export' | 'break' | 'override' | 'system';
export type AuditOutcome        = 'success' | 'failure';
export type AuditSeverity       = 'info' | 'warning' | 'critical';

export interface AuditEventExtended {
  id:             string;
  timestamp:      string;
  userId:         string;
  userName:       string;
  userRole:       string;
  action:         string;
  actionCategory: AuditActionCategory;
  entityType:     string;
  entityId:       string;
  severity:       AuditSeverity;
  details:        string;
  ip:             string;
  sessionId:      string;
  outcome:        AuditOutcome;
  changedFields?: string[];
}

export const auditEventsExtended: AuditEventExtended[] = [
  { id: 'aex-001', timestamp: '2026-05-23T09:30:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'INVITE_USER',        actionCategory: 'config',   entityType: 'User',                entityId: 'u10',          severity: 'info',     details: 'Invited harry.kim@bank.com as Ops Analyst',                               ip: '10.0.1.5',    sessionId: 'sess-a1b2', outcome: 'success', changedFields: ['email','role'] },
  { id: 'aex-002', timestamp: '2026-05-23T09:15:00Z', userId: 'u3', userName: 'Carol Singh',   userRole: 'Risk Officer',        action: 'APPROVE_ACTION',     actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-003',     severity: 'info',     details: 'Approved CHF-WRK-0003 auto-close — within tolerance band',                ip: '10.0.1.8',    sessionId: 'sess-c3d4', outcome: 'success' },
  { id: 'aex-003', timestamp: '2026-05-23T09:00:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'SUBMIT_APPROVAL',    actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-001',     severity: 'info',     details: 'Submitted manual match request for EUR-BRK-0047 (€450,000)',              ip: '10.0.1.5',    sessionId: 'sess-a1b2', outcome: 'success' },
  { id: 'aex-004', timestamp: '2026-05-23T08:55:00Z', userId: 'u6', userName: 'Frank Liu',     userRole: 'Senior Analyst',      action: 'LOGIN_FAILED',       actionCategory: 'auth',     entityType: 'Auth',                entityId: 'u6',           severity: 'critical', details: '5 consecutive failed login attempts from IP 192.168.2.44',               ip: '192.168.2.44',sessionId: '',          outcome: 'failure' },
  { id: 'aex-005', timestamp: '2026-05-23T08:45:00Z', userId: 'u2', userName: 'Bob Martinez',  userRole: 'Ops Manager',         action: 'REJECT_APPROVAL',    actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-004',     severity: 'warning',  details: 'Rejected GBP-BRK-0008 — MT900 ref mismatch; returned for investigation', ip: '10.0.1.12',   sessionId: 'sess-b5f6', outcome: 'success' },
  { id: 'aex-006', timestamp: '2026-05-23T08:30:00Z', userId: 'u4', userName: 'Dan Okafor',    userRole: 'Ops Analyst',         action: 'OVERRIDE_MATCH',     actionCategory: 'override', entityType: 'ReconciliationMatch', entityId: 'EUR-BRK-0051', severity: 'warning',  details: 'Override applied: Deutsche Bank amended MT940 post cut-off. Reprocessed.', ip: '10.0.1.15',  sessionId: 'sess-d7g8', outcome: 'success', changedFields: ['matchStatus','statementRef'] },
  { id: 'aex-007', timestamp: '2026-05-23T08:00:00Z', userId: 'system', userName: 'System',    userRole: 'System',              action: 'RUN_COMPLETED',      actionCategory: 'system',   entityType: 'ReconciliationRun',   entityId: 'RUN-20260523', severity: 'info',     details: 'Morning run completed: 98.7% match rate, 392 breaks, 3 critical',         ip: '127.0.0.1',   sessionId: 'sys',       outcome: 'success' },
  { id: 'aex-008', timestamp: '2026-05-23T07:55:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'EXPORT_DATA',        actionCategory: 'export',   entityType: 'AuditLog',            entityId: 'export-001',   severity: 'warning',  details: 'Exported 750 audit records to CSV — date range May 1–23',                 ip: '10.0.1.5',    sessionId: 'sess-a1b2', outcome: 'success' },
  { id: 'aex-009', timestamp: '2026-05-23T07:30:00Z', userId: 'u4', userName: 'Dan Okafor',    userRole: 'Ops Analyst',         action: 'ASSIGN_BREAK',       actionCategory: 'break',    entityType: 'Break',               entityId: 'SGD-BRK-0012', severity: 'info',     details: 'Assigned SGD-BRK-0012 to self for DBS feed investigation',                ip: '10.0.1.15',   sessionId: 'sess-d7g8', outcome: 'success', changedFields: ['assignee'] },
  { id: 'aex-010', timestamp: '2026-05-23T07:00:00Z', userId: 'u2', userName: 'Bob Martinez',  userRole: 'Ops Manager',         action: 'LOGIN',              actionCategory: 'auth',     entityType: 'Auth',                entityId: 'u2',           severity: 'info',     details: 'Successful login from trusted IP',                                        ip: '10.0.1.12',   sessionId: 'sess-b5f6', outcome: 'success' },
  { id: 'aex-011', timestamp: '2026-05-23T06:50:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'LOGIN',              actionCategory: 'auth',     entityType: 'Auth',                entityId: 'u1',           severity: 'info',     details: 'Successful login from trusted IP',                                        ip: '10.0.1.5',    sessionId: 'sess-a1b2', outcome: 'success' },
  { id: 'aex-012', timestamp: '2026-05-23T06:47:00Z', userId: 'system', userName: 'System',    userRole: 'System',              action: 'FEED_INGESTED',      actionCategory: 'system',   entityType: 'IntegrationFeed',     entityId: 'feed-ecb-eur', severity: 'warning',  details: 'ECB EUR feed ingested with 1.8s avg latency — fallback mode active',       ip: '127.0.0.1',   sessionId: 'sys',       outcome: 'success' },
  { id: 'aex-013', timestamp: '2026-05-23T06:30:00Z', userId: 'u4', userName: 'Dan Okafor',    userRole: 'Ops Analyst',         action: 'SUBMIT_APPROVAL',    actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-002',     severity: 'info',     details: 'Submitted 48h SLA extension request for SGD-BRK-0012',                    ip: '10.0.1.15',   sessionId: 'sess-d7g8', outcome: 'success' },
  { id: 'aex-014', timestamp: '2026-05-22T18:00:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'UPDATE_ROLE',        actionCategory: 'config',   entityType: 'Role',                entityId: 'role-approver', severity: 'warning', details: 'Added EXPORT_AUDIT permission to Approver role',                          ip: '10.0.1.5',    sessionId: 'sess-a3c4', outcome: 'success', changedFields: ['permissions'] },
  { id: 'aex-015', timestamp: '2026-05-22T17:45:00Z', userId: 'u5', userName: 'Eva Müller',    userRole: 'Compliance Officer',  action: 'VIEW_AUDIT_LOG',     actionCategory: 'export',   entityType: 'AuditLog',            entityId: 'view-001',     severity: 'info',     details: 'Viewed audit log — filter: severity=critical, date=May 2026',             ip: '10.0.1.20',   sessionId: 'sess-e9h0', outcome: 'success' },
  { id: 'aex-016', timestamp: '2026-05-22T16:30:00Z', userId: 'system', userName: 'System',    userRole: 'System',              action: 'RUN_COMPLETED',      actionCategory: 'system',   entityType: 'ReconciliationRun',   entityId: 'RUN-20260522', severity: 'info',     details: 'EOD run completed: 98.6% match rate',                                     ip: '127.0.0.1',   sessionId: 'sys',       outcome: 'success' },
  { id: 'aex-017', timestamp: '2026-05-22T15:10:00Z', userId: 'u3', userName: 'Carol Singh',   userRole: 'Risk Officer',        action: 'APPROVE_ACTION',     actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-003',     severity: 'info',     details: 'Approved CHF tolerance auto-close',                                       ip: '10.0.1.8',    sessionId: 'sess-c5e6', outcome: 'success' },
  { id: 'aex-018', timestamp: '2026-05-22T14:30:00Z', userId: 'u2', userName: 'Bob Martinez',  userRole: 'Ops Manager',         action: 'UPDATE_CONFIG',      actionCategory: 'config',   entityType: 'ReconciliationConfig', entityId: 'cfg-001',      severity: 'warning',  details: 'Changed EUR tolerance threshold from 0.03% to 0.05%',                     ip: '10.0.1.12',   sessionId: 'sess-b5f6', outcome: 'success', changedFields: ['eurTolerance'] },
  { id: 'aex-019', timestamp: '2026-05-22T13:00:00Z', userId: 'u2', userName: 'Bob Martinez',  userRole: 'Ops Manager',         action: 'REJECT_APPROVAL',    actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-004',     severity: 'info',     details: 'Rejected GBP-BRK-0008 manual match — ref mismatch',                       ip: '10.0.1.12',   sessionId: 'sess-b5f6', outcome: 'success' },
  { id: 'aex-020', timestamp: '2026-05-22T12:00:00Z', userId: 'u9', userName: 'Isabel Reyes',  userRole: 'Ops Analyst',         action: 'LOGIN_FAILED',       actionCategory: 'auth',     entityType: 'Auth',                entityId: 'u9',           severity: 'critical', details: 'Login attempt from unrecognised IP 203.0.113.52 — blocked',               ip: '203.0.113.52',sessionId: '',          outcome: 'failure' },
  { id: 'aex-021', timestamp: '2026-05-22T11:00:00Z', userId: 'u5', userName: 'Eva Müller',    userRole: 'Compliance Officer',  action: 'EXPORT_REPORT',      actionCategory: 'export',   entityType: 'Report',              entityId: 'rpt-010',      severity: 'info',     details: 'Exported Monthly Regulatory Capital Report PDF',                          ip: '10.0.1.20',   sessionId: 'sess-e9h0', outcome: 'success' },
  { id: 'aex-022', timestamp: '2026-05-22T10:00:00Z', userId: 'u3', userName: 'Carol Singh',   userRole: 'Risk Officer',        action: 'CREATE_POLICY',      actionCategory: 'config',   entityType: 'SLAPolicy',           entityId: 'sla-pol-002',  severity: 'warning',  details: 'Created new SLA policy: break resolution 18h threshold, effective Jun 1', ip: '10.0.1.8',    sessionId: 'sess-c5e6', outcome: 'success', changedFields: ['resolutionSLA','effectiveDate'] },
  { id: 'aex-023', timestamp: '2026-05-22T09:30:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'OVERRIDE_MATCH',     actionCategory: 'override', entityType: 'ReconciliationMatch', entityId: 'CHF-BRK-0022', severity: 'warning',  details: 'Override: UBS confirmed amended SWIFT — match forced to resolved',         ip: '10.0.1.5',    sessionId: 'sess-a3c4', outcome: 'success', changedFields: ['matchStatus'] },
  { id: 'aex-024', timestamp: '2026-05-22T08:15:00Z', userId: 'system', userName: 'System',    userRole: 'System',              action: 'ALERT_TRIGGERED',    actionCategory: 'system',   entityType: 'Alert',               entityId: 'nal-001',      severity: 'critical', details: 'Critical alert: EUR duplicate entry detected — ECB Nostro statement',     ip: '127.0.0.1',   sessionId: 'sys',       outcome: 'success' },
  { id: 'aex-025', timestamp: '2026-05-22T08:00:00Z', userId: 'u2', userName: 'Bob Martinez',  userRole: 'Ops Manager',         action: 'ESCALATE_APPROVAL',  actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-006',     severity: 'warning',  details: 'Escalated JPY-BRK-0019 SLA extension to Level 2 — BOJ holiday',           ip: '10.0.1.12',   sessionId: 'sess-b3a2', outcome: 'success' },
  { id: 'aex-026', timestamp: '2026-05-21T18:00:00Z', userId: 'system', userName: 'System',    userRole: 'System',              action: 'RUN_COMPLETED',      actionCategory: 'system',   entityType: 'ReconciliationRun',   entityId: 'RUN-20260521', severity: 'info',     details: 'EOD run completed: 98.4% match rate',                                     ip: '127.0.0.1',   sessionId: 'sys',       outcome: 'success' },
  { id: 'aex-027', timestamp: '2026-05-21T16:30:00Z', userId: 'u2', userName: 'Bob Martinez',  userRole: 'Ops Manager',         action: 'APPROVE_ACTION',     actionCategory: 'approval', entityType: 'ApprovalRequest',     entityId: 'appr-008',     severity: 'info',     details: 'Approved SGD-WRK-0004 auto-close — rounding tolerance',                   ip: '10.0.1.12',   sessionId: 'sess-b3a2', outcome: 'success' },
  { id: 'aex-028', timestamp: '2026-05-21T14:00:00Z', userId: 'u4', userName: 'Dan Okafor',    userRole: 'Ops Analyst',         action: 'RESOLVE_BREAK',      actionCategory: 'break',    entityType: 'Break',               entityId: 'CHF-BRK-0022', severity: 'info',     details: 'CHF-BRK-0022 resolved — UBS confirmed amended SWIFT message',             ip: '10.0.1.15',   sessionId: 'sess-d1a2', outcome: 'success', changedFields: ['status','resolvedAt'] },
  { id: 'aex-029', timestamp: '2026-05-21T11:00:00Z', userId: 'u8', userName: 'Harry Kim',     userRole: 'Junior Analyst',      action: 'VIEW_BREAK',         actionCategory: 'data',     entityType: 'Break',               entityId: 'EUR-BRK-0041', severity: 'info',     details: 'Viewed break EUR-BRK-0041 detail page',                                   ip: '10.0.1.22',   sessionId: 'sess-h5k6', outcome: 'success' },
  { id: 'aex-030', timestamp: '2026-05-21T09:00:00Z', userId: 'u4', userName: 'Dan Okafor',    userRole: 'Ops Analyst',         action: 'CREATE_BREAK',       actionCategory: 'break',    entityType: 'Break',               entityId: 'SGD-BRK-0012', severity: 'warning',  details: 'Break SGD-BRK-0012 created: DBS feed absent since T-1',                   ip: '10.0.1.15',   sessionId: 'sess-d9b0', outcome: 'success', changedFields: ['status','breakId'] },
  { id: 'aex-031', timestamp: '2026-05-20T17:00:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'LOGOUT',             actionCategory: 'auth',     entityType: 'Auth',                entityId: 'u1',           severity: 'info',     details: 'Normal logout — session duration 8h 12m',                                 ip: '10.0.1.5',    sessionId: 'sess-a0z9', outcome: 'success' },
  { id: 'aex-032', timestamp: '2026-05-20T16:00:00Z', userId: 'u3', userName: 'Carol Singh',   userRole: 'Risk Officer',        action: 'UPDATE_RISK_SCORE',  actionCategory: 'config',   entityType: 'RiskScore',           entityId: 'feed-validation', severity: 'warning', details: 'Feed Validation risk score updated 48→55 after ECB API incidents',       ip: '10.0.1.8',    sessionId: 'sess-c7f8', outcome: 'success', changedFields: ['score','risk'] },
  { id: 'aex-033', timestamp: '2026-05-20T14:00:00Z', userId: 'u5', userName: 'Eva Müller',    userRole: 'Compliance Officer',  action: 'COMPLIANCE_CHECK',   actionCategory: 'config',   entityType: 'ComplianceControl',   entityId: 'sox-003',      severity: 'info',     details: 'SOX-003 Audit Trail Completeness check passed — 100% events retained',   ip: '10.0.1.20',   sessionId: 'sess-e1g2', outcome: 'success' },
  { id: 'aex-034', timestamp: '2026-05-20T11:30:00Z', userId: 'u2', userName: 'Bob Martinez',  userRole: 'Ops Manager',         action: 'DISABLE_INTEGRATION',actionCategory: 'config',   entityType: 'Integration',         entityId: 'int-dbs-sgd',  severity: 'warning',  details: 'DBS SGD integration temporarily disabled — maintenance window',            ip: '10.0.1.12',   sessionId: 'sess-b7c8', outcome: 'success', changedFields: ['enabled'] },
  { id: 'aex-035', timestamp: '2026-05-20T09:15:00Z', userId: 'system', userName: 'System',    userRole: 'System',              action: 'FEED_FAILED',        actionCategory: 'system',   entityType: 'IntegrationFeed',     entityId: 'feed-mufg-jpy', severity: 'critical', details: 'MUFG SFTP feed failed — connection timeout after 3 retries',             ip: '127.0.0.1',   sessionId: 'sys',       outcome: 'failure' },
  { id: 'aex-036', timestamp: '2026-05-19T17:00:00Z', userId: 'u3', userName: 'Carol Singh',   userRole: 'Risk Officer',        action: 'EXPORT_REPORT',      actionCategory: 'export',   entityType: 'Report',              entityId: 'rpt-003',      severity: 'info',     details: 'Exported Monthly SLA Compliance Report PDF',                              ip: '10.0.1.8',    sessionId: 'sess-c9a0', outcome: 'success' },
  { id: 'aex-037', timestamp: '2026-05-19T14:00:00Z', userId: 'u1', userName: 'Alice Chen',    userRole: 'Reconciliation Lead', action: 'OVERRIDE_MATCH',     actionCategory: 'override', entityType: 'ReconciliationMatch', entityId: 'USD-BRK-0028', severity: 'warning',  details: 'Override: FED Wire confirmed same-day settlement. Match forced.',          ip: '10.0.1.5',    sessionId: 'sess-a2b3', outcome: 'success', changedFields: ['matchStatus','notes'] },
  { id: 'aex-038', timestamp: '2026-05-19T11:00:00Z', userId: 'u6', userName: 'Frank Liu',     userRole: 'Senior Analyst',      action: 'UPDATE_BREAK',       actionCategory: 'break',    entityType: 'Break',               entityId: 'USD-BRK-0031', severity: 'info',     details: 'Updated USD-BRK-0031 ageing data — investigation notes added',             ip: '10.0.1.18',   sessionId: 'sess-f3h4', outcome: 'success', changedFields: ['notes','ageingEvidence'] },
  { id: 'aex-039', timestamp: '2026-05-19T08:30:00Z', userId: 'u7', userName: 'Grace Park',    userRole: 'Ops Analyst',         action: 'LOGIN',              actionCategory: 'auth',     entityType: 'Auth',                entityId: 'u7',           severity: 'info',     details: 'Successful login',                                                        ip: '10.0.1.25',   sessionId: 'sess-g5i6', outcome: 'success' },
  { id: 'aex-040', timestamp: '2026-05-18T18:00:00Z', userId: 'system', userName: 'System',    userRole: 'System',              action: 'SCHEDULED_REPORT',   actionCategory: 'system',   entityType: 'Report',              entityId: 'rpt-001',      severity: 'info',     details: 'Scheduled daily reconciliation report generated and distributed',         ip: '127.0.0.1',   sessionId: 'sys',       outcome: 'success' },
];

// ─── Audit Log: risk scores ───────────────────────────────────────────────────

export interface AuditRiskArea {
  id:            string;
  area:          string;
  score:         number;
  max:           number;
  risk:          'low' | 'medium' | 'high' | 'critical';
  trend:         'improving' | 'stable' | 'degrading';
  lastAssessed:  string;
  owner:         string;
  highIssues:    number;
  findings:      string[];
}

export const auditRiskAreas: AuditRiskArea[] = [
  { id: 'risk-001', area: 'Data Integrity',        score: 92, max: 100, risk: 'low',      trend: 'stable',     lastAssessed: '2026-05-23', owner: 'Alice Chen',   highIssues: 0, findings: ['All hash checks pass', 'No orphaned records detected', 'Backup integrity verified'] },
  { id: 'risk-002', area: 'Access Control',        score: 84, max: 100, risk: 'low',      trend: 'stable',     lastAssessed: '2026-05-23', owner: 'Eva Müller',   highIssues: 1, findings: ['5 failed logins from unrecognised IP blocked', 'MFA enforced for all admin roles', 'Quarterly access review overdue by 3 days'] },
  { id: 'risk-003', area: 'Reconciliation Process',score: 73, max: 100, risk: 'medium',   trend: 'degrading',  lastAssessed: '2026-05-23', owner: 'Alice Chen',   highIssues: 2, findings: ['Match rate 98.7% — below 99% target this week', 'EUR break ageing > 48h: 12 breaks', 'ECB feed latency impacting intraday accuracy'] },
  { id: 'risk-004', area: 'Exception Handling',    score: 68, max: 100, risk: 'medium',   trend: 'stable',     lastAssessed: '2026-05-22', owner: 'Bob Martinez', highIssues: 3, findings: ['9 breaks exceed SLA threshold', 'JPY escalation unresolved > 24h', 'Override rate 2.1% — above 1.5% policy limit', 'CHF write-off queue has 4 aged items'] },
  { id: 'risk-005', area: 'Feed Validation',       score: 55, max: 100, risk: 'high',     trend: 'degrading',  lastAssessed: '2026-05-23', owner: 'James Patel',  highIssues: 4, findings: ['ECB EUR feed avg latency 1.8s (threshold: 0.5s)', 'MUFG SFTP failed 3 retries on May 20', 'DBS SGD feed missing since T-1', 'No automatic fallback for HKD feed — manual only'] },
  { id: 'risk-006', area: 'SLA Compliance',        score: 80, max: 100, risk: 'low',      trend: 'improving',  lastAssessed: '2026-05-22', owner: 'Carol Singh',  highIssues: 1, findings: ['97.1% SLA met — above 95% target', 'Break resolution SLA tightening Jun 1: 24h→18h', '2 SLA breaches this week (EUR, JPY)'] },
  { id: 'risk-007', area: 'Configuration Mgmt',    score: 78, max: 100, risk: 'medium',   trend: 'stable',     lastAssessed: '2026-05-22', owner: 'Bob Martinez', highIssues: 1, findings: ['EUR tolerance changed without 4-eyes approval', 'Integration disable event not escalated', '3 config changes this week vs avg 1'] },
  { id: 'risk-008', area: 'User Access Review',    score: 88, max: 100, risk: 'low',      trend: 'stable',     lastAssessed: '2026-05-20', owner: 'Eva Müller',   highIssues: 0, findings: ['All active users reviewed Q1 2026', 'Least-privilege policy enforced', 'Service accounts catalogued and audited'] },
  { id: 'risk-009', area: 'Regulatory Reporting',  score: 91, max: 100, risk: 'low',      trend: 'stable',     lastAssessed: '2026-05-19', owner: 'Eva Müller',   highIssues: 0, findings: ['SWIFT audit trail complete for 60-day retention window', 'SOX evidence pack prepared for Jun audit', 'Basel III capital report on schedule'] },
  { id: 'risk-010', area: 'AI Match Quality',      score: 62, max: 100, risk: 'high',     trend: 'improving',  lastAssessed: '2026-05-23', owner: 'Alice Chen',   highIssues: 2, findings: ['False-positive rate 3.2% vs 2% target', 'AI override rate 8% this week — above threshold', 'Confidence band < 85% for JPY matches: 18% of batch'] },
];

// ─── Audit Log: 7-day volume ──────────────────────────────────────────────────

const _auditDays = Array.from({ length: 7 }, (_, i) => {
  const d = new Date('2026-05-17'); d.setDate(d.getDate() + i);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit' });
});

export const auditVolume7d = _auditDays.map((date, i) => ({
  date,
  info:     Math.round(48 + Math.sin(i / 1.2) * 14),
  warning:  Math.round(12 + Math.sin(i / 1.8) * 5),
  critical: Math.max(0, Math.round(2.5 - Math.cos(i) * 1.8)),
}));

// ─── Audit Log: top users ─────────────────────────────────────────────────────

export const auditTopUsers = [
  { user: 'Alice Chen',   role: 'Reconciliation Lead', events: 12, approval: 4, override: 2, config: 2, auth: 2, other: 2 },
  { user: 'System',       role: 'System',              events: 10, approval: 0, override: 0, config: 0, auth: 0, other: 10 },
  { user: 'Bob Martinez', role: 'Ops Manager',         events:  8, approval: 4, override: 0, config: 2, auth: 1, other: 1 },
  { user: 'Carol Singh',  role: 'Risk Officer',        events:  5, approval: 3, override: 0, config: 2, auth: 0, other: 0 },
  { user: 'Dan Okafor',   role: 'Ops Analyst',         events:  5, approval: 1, override: 0, config: 0, auth: 1, other: 3 },
  { user: 'Eva Müller',   role: 'Compliance Officer',  events:  4, approval: 0, override: 0, config: 1, auth: 0, other: 3 },
  { user: 'Frank Liu',    role: 'Senior Analyst',      events:  2, approval: 0, override: 0, config: 0, auth: 1, other: 1 },
  { user: 'Harry Kim',    role: 'Junior Analyst',      events:  1, approval: 0, override: 0, config: 0, auth: 0, other: 1 },
];

// ─── Audit Log: compliance controls ──────────────────────────────────────────

export type ComplianceStatus = 'pass' | 'warn' | 'fail' | 'pending';
export type ComplianceFramework = 'SOX' | 'Basel III' | 'SWIFT' | 'Internal';

export interface ComplianceControl {
  id:          string;
  controlId:   string;
  name:        string;
  framework:   ComplianceFramework;
  description: string;
  status:      ComplianceStatus;
  lastChecked: string;
  nextReview:  string;
  owner:       string;
  evidence:    string;
  findings?:   string;
}

export const auditComplianceControls: ComplianceControl[] = [
  { id: 'cc-001', controlId: 'SOX-001', name: 'Segregation of Duties',         framework: 'SOX',       description: 'No single user can initiate, approve, and post a transaction.',                                  status: 'pass', lastChecked: '2026-05-20', nextReview: '2026-08-20', owner: 'Eva Müller',   evidence: '4-eyes approval enforced on all overrides and write-offs' },
  { id: 'cc-002', controlId: 'SOX-002', name: 'Change Management Controls',    framework: 'SOX',       description: 'All config changes require documented approval and are logged immutably.',                       status: 'warn', lastChecked: '2026-05-22', nextReview: '2026-06-22', owner: 'Bob Martinez', evidence: '3 config changes this week; 1 missing secondary approval', findings: 'EUR tolerance change (aex-018) lacked 4-eyes sign-off' },
  { id: 'cc-003', controlId: 'SOX-003', name: 'Audit Trail Completeness',      framework: 'SOX',       description: '100% of user and system actions logged with timestamp, IP, and outcome.',                        status: 'pass', lastChecked: '2026-05-20', nextReview: '2026-08-20', owner: 'Eva Müller',   evidence: 'Zero gaps in audit log for 90-day retention window' },
  { id: 'cc-004', controlId: 'SOX-004', name: 'Access Control Review',         framework: 'SOX',       description: 'Quarterly review of all user roles and permissions.',                                            status: 'warn', lastChecked: '2026-05-03', nextReview: '2026-06-03', owner: 'Eva Müller',   evidence: 'Q2 review due Jun 3 — 11 days remaining', findings: 'One service account with stale permissions identified' },
  { id: 'cc-005', controlId: 'BSL-001', name: 'Capital Adequacy Reporting',    framework: 'Basel III', description: 'Monthly capital adequacy report submitted within 5 business days of month-end.',                  status: 'pass', lastChecked: '2026-05-07', nextReview: '2026-06-07', owner: 'Carol Singh',  evidence: 'April report submitted May 7 (T+5) — within SLA' },
  { id: 'cc-006', controlId: 'BSL-002', name: 'Nostro Account Reconciliation', framework: 'Basel III', description: 'Daily reconciliation of all nostro accounts with < 1% unresolved break rate at end of business.', status: 'warn', lastChecked: '2026-05-23', nextReview: '2026-05-24', owner: 'Alice Chen',   evidence: 'Match rate 98.7%; EUR break count 228 exceeds 200 threshold', findings: 'EUR unresolved breaks at 228 — above 200 control threshold' },
  { id: 'cc-007', controlId: 'BSL-003', name: 'Counterparty Exposure Limits',  framework: 'Basel III', description: 'No single counterparty nostro exposure to exceed 15% of total.',                                 status: 'pass', lastChecked: '2026-05-22', nextReview: '2026-05-29', owner: 'Carol Singh',  evidence: 'Highest single counterparty: ECB at 11.2% — within limit' },
  { id: 'cc-008', controlId: 'SWF-001', name: 'SWIFT Message Integrity',       framework: 'SWIFT',     description: 'All SWIFT MT940/MT950 messages authenticated and checksummed on receipt.',                        status: 'pass', lastChecked: '2026-05-23', nextReview: '2026-06-23', owner: 'James Patel',  evidence: 'Zero message integrity failures in 30-day window' },
  { id: 'cc-009', controlId: 'SWF-002', name: 'SWIFT Audit Trail Retention',   framework: 'SWIFT',     description: '60-day immutable retention of all SWIFT messages per SWIFT CSP requirements.',                    status: 'pass', lastChecked: '2026-05-19', nextReview: '2026-08-19', owner: 'Eva Müller',   evidence: 'Full 60-day archive verified May 19; export test passed' },
  { id: 'cc-010', controlId: 'SWF-003', name: 'BIC Validation on Ingestion',   framework: 'SWIFT',     description: 'All incoming SWIFT messages validated against authorised BIC register on ingestion.',              status: 'pass', lastChecked: '2026-05-23', nextReview: '2026-06-23', owner: 'James Patel',  evidence: '100% of messages BIC-validated; 2 unknown BIC messages quarantined' },
  { id: 'cc-011', controlId: 'INT-001', name: 'Break Age SLA Compliance',      framework: 'Internal',  description: '95% of breaks resolved within 24h (from Jun 1: 18h) SLA.',                                        status: 'warn', lastChecked: '2026-05-23', nextReview: '2026-05-30', owner: 'Alice Chen',   evidence: 'Current rate 89% — below 95% target; 9 breaks breaching SLA', findings: '9 breaks exceed 24h threshold — EUR (5), SGD (3), JPY (1)' },
  { id: 'cc-012', controlId: 'INT-002', name: 'Override Justification Policy', framework: 'Internal',  description: 'All match overrides require documented justification and secondary approver.',                     status: 'fail', lastChecked: '2026-05-23', nextReview: '2026-05-24', owner: 'Bob Martinez', evidence: 'Override aex-037 (USD-BRK-0028) missing secondary approver signature', findings: 'USD-BRK-0028 override lacks required secondary approval — remediation required within 24h' },
];
