import type {
  WorkflowException, ExceptionTeam, AssignmentRule,
  ExceptionCategory, ExceptionPriority, ExceptionStatus,
} from '@/types/types';

// ─── Team members ─────────────────────────────────────────────────────────────

export const mockTeamMembers = [
  { id: 'u-01', userId: 'u-01', name: 'Alice Chen',     email: 'alice@acme.com',   role: 'Senior Analyst',  assignedCount: 8,  resolvedCount: 142, avgResolutionHours: 3.2,  joinedTeamAt: '2024-01-10T00:00:00Z', avatar: 'AC' },
  { id: 'u-02', userId: 'u-02', name: 'Bob Ramirez',    email: 'bob@acme.com',     role: 'Analyst',         assignedCount: 12, resolvedCount: 98,  avgResolutionHours: 5.1,  joinedTeamAt: '2024-02-15T00:00:00Z', avatar: 'BR' },
  { id: 'u-03', userId: 'u-03', name: 'Carol Mbeki',    email: 'carol@acme.com',   role: 'Senior Analyst',  assignedCount: 5,  resolvedCount: 187, avgResolutionHours: 2.8,  joinedTeamAt: '2023-11-20T00:00:00Z', avatar: 'CM' },
  { id: 'u-04', userId: 'u-04', name: 'David Kim',      email: 'david@acme.com',   role: 'Team Lead',       assignedCount: 3,  resolvedCount: 231, avgResolutionHours: 2.1,  joinedTeamAt: '2023-09-05T00:00:00Z', avatar: 'DK' },
  { id: 'u-05', userId: 'u-05', name: 'Elena Santos',   email: 'elena@acme.com',   role: 'Analyst',         assignedCount: 15, resolvedCount: 76,  avgResolutionHours: 6.4,  joinedTeamAt: '2024-04-01T00:00:00Z', avatar: 'ES' },
  { id: 'u-06', userId: 'u-06', name: 'Frank Osei',     email: 'frank@acme.com',   role: 'Senior Analyst',  assignedCount: 7,  resolvedCount: 164, avgResolutionHours: 3.7,  joinedTeamAt: '2023-12-01T00:00:00Z', avatar: 'FO' },
  { id: 'u-07', userId: 'u-07', name: 'Grace Tanaka',   email: 'grace@acme.com',   role: 'Analyst',         assignedCount: 10, resolvedCount: 112, avgResolutionHours: 4.3,  joinedTeamAt: '2024-03-10T00:00:00Z', avatar: 'GT' },
  { id: 'u-08', userId: 'u-08', name: 'Hassan Al-Farsi',email: 'hassan@acme.com',  role: 'FX Specialist',   assignedCount: 6,  resolvedCount: 198, avgResolutionHours: 2.5,  joinedTeamAt: '2023-10-15T00:00:00Z', avatar: 'HA' },
];

// ─── Teams ────────────────────────────────────────────────────────────────────

export const mockTeams: ExceptionTeam[] = [
  {
    id: 'team-01',
    name: 'Alpha — Ledger Ops',
    description: 'Handles amount mismatches and missing entries from GL sources',
    specializations: ['amount_mismatch', 'missing_entry'],
    capacityLimit: 50,
    currentLoad: 20,
    color: '#2563eb',
    members: [mockTeamMembers[0], mockTeamMembers[1], mockTeamMembers[2]],
    createdAt: '2023-09-01T00:00:00Z',
    updatedAt: '2026-05-01T00:00:00Z',
  },
  {
    id: 'team-02',
    name: 'Beta — FX & Counterparty',
    description: 'Specialises in FX rate discrepancies and counterparty disputes',
    specializations: ['fx_rate', 'counterparty'],
    capacityLimit: 40,
    currentLoad: 13,
    color: '#7c3aed',
    members: [mockTeamMembers[3], mockTeamMembers[7]],
    createdAt: '2023-09-01T00:00:00Z',
    updatedAt: '2026-05-01T00:00:00Z',
  },
  {
    id: 'team-03',
    name: 'Gamma — Duplicates & Timing',
    description: 'Investigates duplicate entries and timing-related exceptions',
    specializations: ['duplicate', 'timing'],
    capacityLimit: 60,
    currentLoad: 25,
    color: '#059669',
    members: [mockTeamMembers[4], mockTeamMembers[5], mockTeamMembers[6]],
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2026-04-20T00:00:00Z',
  },
  {
    id: 'team-04',
    name: 'Escalation Desk',
    description: 'Receives all escalated exceptions beyond primary team SLA',
    specializations: ['amount_mismatch', 'missing_entry', 'duplicate', 'timing', 'fx_rate', 'counterparty'],
    capacityLimit: 30,
    currentLoad: 8,
    color: '#dc2626',
    members: [mockTeamMembers[3], mockTeamMembers[0]],
    createdAt: '2024-06-01T00:00:00Z',
    updatedAt: '2026-05-10T00:00:00Z',
  },
];

// ─── Assignment rules ─────────────────────────────────────────────────────────

export const mockAssignmentRules: AssignmentRule[] = [
  {
    id: 'rule-01',
    name: 'Critical Amount Mismatch → Alpha Team',
    description: 'All critical amount mismatch exceptions auto-assign to Alpha Ledger Ops',
    active: true,
    priority: 1,
    conditions: [
      { field: 'priority',  operator: 'equals', value: 'critical' },
      { field: 'category',  operator: 'equals', value: 'amount_mismatch' },
    ],
    conditionLogic: 'AND',
    assignmentMethod: 'load_balanced',
    targetTeamId: 'team-01',
    targetTeamName: 'Alpha — Ledger Ops',
    appliedCount: 47,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2026-05-01T00:00:00Z',
  },
  {
    id: 'rule-02',
    name: 'FX Rate Exceptions → Beta FX Team',
    description: 'Any FX rate discrepancy routed to the FX & Counterparty team',
    active: true,
    priority: 2,
    conditions: [
      { field: 'category', operator: 'equals', value: 'fx_rate' },
    ],
    conditionLogic: 'AND',
    assignmentMethod: 'round_robin',
    targetTeamId: 'team-02',
    targetTeamName: 'Beta — FX & Counterparty',
    appliedCount: 31,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2026-04-15T00:00:00Z',
  },
  {
    id: 'rule-03',
    name: 'High-Value Variance > $100k → Hassan',
    description: 'Large variance exceptions go directly to Hassan (FX Specialist)',
    active: true,
    priority: 3,
    conditions: [
      { field: 'amount_min', operator: 'greater_than', value: '100000' },
    ],
    conditionLogic: 'AND',
    assignmentMethod: 'specific_user',
    targetUserId: 'u-08',
    targetUserName: 'Hassan Al-Farsi',
    appliedCount: 12,
    createdAt: '2024-03-01T00:00:00Z',
    updatedAt: '2026-05-05T00:00:00Z',
  },
  {
    id: 'rule-04',
    name: 'Duplicate Entries → Gamma Team',
    description: 'Detected duplicates distributed load-balanced across Gamma team',
    active: true,
    priority: 4,
    conditions: [
      { field: 'category', operator: 'equals', value: 'duplicate' },
    ],
    conditionLogic: 'AND',
    assignmentMethod: 'load_balanced',
    targetTeamId: 'team-03',
    targetTeamName: 'Gamma — Duplicates & Timing',
    appliedCount: 28,
    createdAt: '2024-02-01T00:00:00Z',
    updatedAt: '2026-04-28T00:00:00Z',
  },
  {
    id: 'rule-05',
    name: 'USD Counterparty Disputes → David Kim',
    description: 'USD-denominated counterparty exceptions go to Team Lead David Kim',
    active: false,
    priority: 5,
    conditions: [
      { field: 'category',  operator: 'equals', value: 'counterparty' },
      { field: 'currency',  operator: 'equals', value: 'USD' },
    ],
    conditionLogic: 'AND',
    assignmentMethod: 'specific_user',
    targetUserId: 'u-04',
    targetUserName: 'David Kim',
    appliedCount: 9,
    createdAt: '2024-04-01T00:00:00Z',
    updatedAt: '2026-03-10T00:00:00Z',
  },
];

// ─── Exception factory helpers ────────────────────────────────────────────────

function makeTimeline(exId: string, events: { type: WorkflowException['timeline'][number]['type']; actor: string; actorName: string; desc: string; at: string; meta?: Record<string, string> }[]) {
  return events.map((e, i) => ({
    id: `tl-${exId}-${i}`,
    exceptionId: exId,
    type: e.type,
    actorId: e.actor,
    actorName: e.actorName,
    description: e.desc,
    metadata: e.meta,
    createdAt: e.at,
  }));
}

function makeComments(exId: string, items: { author: string; authorName: string; content: string; vis: 'internal' | 'external'; mentions?: string[]; at: string }[]) {
  return items.map((c, i) => ({
    id: `cmt-${exId}-${i}`,
    exceptionId: exId,
    authorId: c.author,
    authorName: c.authorName,
    content: c.content,
    visibility: c.vis,
    mentions: c.mentions ?? [],
    attachments: [],
    createdAt: c.at,
  }));
}

// ─── Exceptions ───────────────────────────────────────────────────────────────

export const mockExceptions: WorkflowException[] = [
  {
    id: 'EXC-2026-0001',
    runId: 'run-001',
    runName: 'Daily USD Nostro — 2026-05-22',
    category: 'amount_mismatch',
    priority: 'critical',
    status: 'escalated',
    title: 'USD 245,000 variance — JP Morgan settlement',
    description: 'Reference ledger shows $245,000 debit but SWIFT MT940 records $242,850. Variance of $2,150 unresolved for 3 days.',
    referenceAmount: 245000,
    amountSideAmount: 242850,
    variance: 2150,
    currency: 'USD',
    counterparty: 'JP Morgan Chase',
    assigneeId: 'u-04',
    assigneeName: 'David Kim',
    assigneeAvatar: 'DK',
    teamId: 'team-04',
    teamName: 'Escalation Desk',
    slaDueAt: '2026-05-20T18:00:00Z',
    slaBreached: true,
    ageHours: 72,
    relatedTransactions: [
      { id: 'rt-01', runId: 'run-001', side: 'reference', transactionId: 'TXN-REF-88421', amount: 245000, currency: 'USD', valueDate: '2026-05-22', counterparty: 'JP Morgan Chase', matchConfidence: 0.62 },
      { id: 'rt-02', runId: 'run-001', side: 'amount', transactionId: 'TXN-AMT-99312', amount: 242850, currency: 'USD', valueDate: '2026-05-22', counterparty: 'JP Morgan Chase', matchConfidence: 0.62 },
    ],
    comments: makeComments('EXC-2026-0001', [
      { author: 'u-01', authorName: 'Alice Chen', content: 'Checked with treasury — the $2,150 looks like a fee deducted at JP Morgan end. Waiting for their fee confirmation.', vis: 'internal', at: '2026-05-22T10:00:00Z' },
      { author: 'u-04', authorName: 'David Kim', content: '@Alice Chen — Please escalate to counterparty operations and get written confirmation before close of business.', vis: 'internal', mentions: ['u-01'], at: '2026-05-22T14:30:00Z' },
      { author: 'u-01', authorName: 'Alice Chen', content: 'Confirmed with JP Morgan ops. Fee invoice attached. Processing adjustment.', vis: 'external', at: '2026-05-23T09:15:00Z' },
    ]),
    timeline: makeTimeline('EXC-2026-0001', [
      { type: 'created',        actor: 'system',  actorName: 'System',      desc: 'Exception auto-created from run Daily USD Nostro — 2026-05-22',   at: '2026-05-22T06:10:00Z' },
      { type: 'assigned',       actor: 'u-01',    actorName: 'Alice Chen',  desc: 'Assigned to Alice Chen via rule: Critical Amount Mismatch',       at: '2026-05-22T06:11:00Z' },
      { type: 'status_changed', actor: 'u-01',    actorName: 'Alice Chen',  desc: 'Status changed from Open to Assigned',                           at: '2026-05-22T06:11:00Z' },
      { type: 'comment_added',  actor: 'u-01',    actorName: 'Alice Chen',  desc: 'Comment added (internal)',                                        at: '2026-05-22T10:00:00Z' },
      { type: 'escalated',      actor: 'system',  actorName: 'System',      desc: 'Auto-escalated: SLA breached. Routed to Escalation Desk',         at: '2026-05-22T18:01:00Z' },
      { type: 'reassigned',     actor: 'u-04',    actorName: 'David Kim',   desc: 'Reassigned from Alice Chen to David Kim (Escalation Desk)',       at: '2026-05-22T18:05:00Z' },
    ]),
    createdAt: '2026-05-22T06:10:00Z',
    updatedAt: '2026-05-23T09:15:00Z',
    createdBy: 'system',
  },
  {
    id: 'EXC-2026-0002',
    runId: 'run-001',
    runName: 'Daily USD Nostro — 2026-05-22',
    category: 'missing_entry',
    priority: 'high',
    status: 'in_review',
    title: 'Missing SWIFT credit entry — Deutsche Bank EUR 89,500',
    description: 'EUR 89,500 credit appears in ledger but has no corresponding SWIFT MT940 entry. Possible late message or processing delay.',
    referenceAmount: 89500,
    currency: 'EUR',
    counterparty: 'Deutsche Bank AG',
    assigneeId: 'u-02',
    assigneeName: 'Bob Ramirez',
    assigneeAvatar: 'BR',
    teamId: 'team-01',
    teamName: 'Alpha — Ledger Ops',
    slaDueAt: '2026-05-24T18:00:00Z',
    slaBreached: false,
    ageHours: 18,
    relatedTransactions: [
      { id: 'rt-03', runId: 'run-001', side: 'reference', transactionId: 'TXN-REF-88422', amount: 89500, currency: 'EUR', valueDate: '2026-05-22', counterparty: 'Deutsche Bank AG' },
    ],
    comments: makeComments('EXC-2026-0002', [
      { author: 'u-02', authorName: 'Bob Ramirez', content: 'Checked SWIFT inbox — no matching MT940 received as of 09:00. Could be a late file.', vis: 'internal', at: '2026-05-23T09:00:00Z' },
      { author: 'u-02', authorName: 'Bob Ramirez', content: '@Carol Mbeki — Can you check if there is a pending file in the SFTP queue for Deutsche Bank?', vis: 'internal', mentions: ['u-03'], at: '2026-05-23T09:05:00Z' },
    ]),
    timeline: makeTimeline('EXC-2026-0002', [
      { type: 'created',        actor: 'system', actorName: 'System',      desc: 'Exception created from unmatched reference transaction',       at: '2026-05-22T06:12:00Z' },
      { type: 'assigned',       actor: 'system', actorName: 'System',      desc: 'Auto-assigned to Alpha team (round-robin)',                   at: '2026-05-22T06:12:00Z' },
      { type: 'status_changed', actor: 'u-02',   actorName: 'Bob Ramirez', desc: 'Status moved to In Review',                                  at: '2026-05-23T09:00:00Z' },
    ]),
    createdAt: '2026-05-22T06:12:00Z',
    updatedAt: '2026-05-23T09:05:00Z',
    createdBy: 'system',
  },
  {
    id: 'EXC-2026-0003',
    runId: 'run-002',
    runName: 'Weekly EUR Ledger — 2026-05-19',
    category: 'fx_rate',
    priority: 'high',
    status: 'pending_approval',
    title: 'EUR/USD FX rate discrepancy — Société Générale',
    description: 'Trade booked at 1.0823 but settlement rate was 1.0791. Rate delta of 0.0032 causing €15,200 variance on a €4.75M notional.',
    referenceAmount: 4750000,
    amountSideAmount: 4734800,
    variance: 15200,
    currency: 'EUR',
    counterparty: 'Société Générale',
    assigneeId: 'u-08',
    assigneeName: 'Hassan Al-Farsi',
    assigneeAvatar: 'HA',
    teamId: 'team-02',
    teamName: 'Beta — FX & Counterparty',
    slaDueAt: '2026-05-26T18:00:00Z',
    slaBreached: false,
    ageHours: 96,
    relatedTransactions: [
      { id: 'rt-04', runId: 'run-002', side: 'reference', transactionId: 'TXN-FX-11201', amount: 4750000, currency: 'EUR', valueDate: '2026-05-19', counterparty: 'Société Générale', matchConfidence: 0.78 },
      { id: 'rt-05', runId: 'run-002', side: 'amount', transactionId: 'TXN-FX-11202', amount: 4734800, currency: 'EUR', valueDate: '2026-05-19', counterparty: 'Société Générale', matchConfidence: 0.78 },
    ],
    comments: makeComments('EXC-2026-0003', [
      { author: 'u-08', authorName: 'Hassan Al-Farsi', content: 'FX rate confirmed with Reuters data. Settlement rate difference is legitimate. Proposing adjustment write-off.', vis: 'internal', at: '2026-05-20T11:00:00Z' },
      { author: 'u-04', authorName: 'David Kim', content: 'Reviewed and agreed. Submitted to approval workflow.', vis: 'internal', at: '2026-05-21T08:30:00Z' },
    ]),
    timeline: makeTimeline('EXC-2026-0003', [
      { type: 'created',          actor: 'system', actorName: 'System',           desc: 'Exception created from FX rate discrepancy detection',          at: '2026-05-19T08:00:00Z' },
      { type: 'assigned',         actor: 'system', actorName: 'System',           desc: 'Auto-assigned to Hassan Al-Farsi (FX Specialist rule)',          at: '2026-05-19T08:01:00Z' },
      { type: 'status_changed',   actor: 'u-08',   actorName: 'Hassan Al-Farsi',  desc: 'Moved to In Review',                                           at: '2026-05-20T11:00:00Z' },
      { type: 'status_changed',   actor: 'u-04',   actorName: 'David Kim',        desc: 'Submitted to Pending Approval workflow',                        at: '2026-05-21T08:30:00Z' },
    ]),
    createdAt: '2026-05-19T08:00:00Z',
    updatedAt: '2026-05-21T08:30:00Z',
    createdBy: 'system',
  },
  {
    id: 'EXC-2026-0004',
    runId: 'run-003',
    runName: 'Daily GBP Nostro — 2026-05-23',
    category: 'duplicate',
    priority: 'medium',
    status: 'assigned',
    title: 'Duplicate GBP payment — Barclays ref TXN-GB-44129',
    description: 'Same GBP 12,500 payment appears twice in amount source with different value dates (23 May and 24 May). Likely a duplicate entry.',
    amountSideAmount: 12500,
    currency: 'GBP',
    counterparty: 'Barclays Bank PLC',
    assigneeId: 'u-05',
    assigneeName: 'Elena Santos',
    assigneeAvatar: 'ES',
    teamId: 'team-03',
    teamName: 'Gamma — Duplicates & Timing',
    slaDueAt: '2026-05-25T18:00:00Z',
    slaBreached: false,
    ageHours: 8,
    relatedTransactions: [
      { id: 'rt-06', runId: 'run-003', side: 'amount', transactionId: 'TXN-GB-44129',  amount: 12500, currency: 'GBP', valueDate: '2026-05-23', counterparty: 'Barclays Bank PLC', description: 'GBP payment settlement' },
      { id: 'rt-07', runId: 'run-003', side: 'amount', transactionId: 'TXN-GB-44130',  amount: 12500, currency: 'GBP', valueDate: '2026-05-24', counterparty: 'Barclays Bank PLC', description: 'GBP payment settlement (duplicate?)' },
    ],
    comments: makeComments('EXC-2026-0004', [
      { author: 'u-05', authorName: 'Elena Santos', content: 'Checking with Barclays operations to confirm if second entry is indeed a duplicate or a forward-dated instruction.', vis: 'internal', at: '2026-05-23T10:00:00Z' },
    ]),
    timeline: makeTimeline('EXC-2026-0004', [
      { type: 'created',  actor: 'system', actorName: 'System',        desc: 'Duplicate entry detected in amount source',                   at: '2026-05-23T06:05:00Z' },
      { type: 'assigned', actor: 'system', actorName: 'System',        desc: 'Auto-assigned to Gamma team (load-balanced)',                 at: '2026-05-23T06:05:00Z' },
      { type: 'assigned', actor: 'u-06',   actorName: 'Frank Osei',    desc: 'Distributed to Elena Santos via load-balanced assignment',    at: '2026-05-23T06:06:00Z' },
    ]),
    createdAt: '2026-05-23T06:05:00Z',
    updatedAt: '2026-05-23T10:00:00Z',
    createdBy: 'system',
  },
  {
    id: 'EXC-2026-0005',
    runId: 'run-001',
    runName: 'Daily USD Nostro — 2026-05-22',
    category: 'timing',
    priority: 'low',
    status: 'resolved',
    title: 'Value date mismatch — HSBC USD 5,200 (T+1 booking)',
    description: 'Reference ledger booked transaction on T+0 but SWIFT MT940 shows T+1 value date. Classic timing difference.',
    referenceAmount: 5200,
    amountSideAmount: 5200,
    variance: 0,
    currency: 'USD',
    counterparty: 'HSBC Holdings',
    assigneeId: 'u-03',
    assigneeName: 'Carol Mbeki',
    assigneeAvatar: 'CM',
    teamId: 'team-03',
    teamName: 'Gamma — Duplicates & Timing',
    slaDueAt: '2026-05-24T18:00:00Z',
    slaBreached: false,
    ageHours: 36,
    relatedTransactions: [
      { id: 'rt-08', runId: 'run-001', side: 'reference', transactionId: 'TXN-REF-88430', amount: 5200, currency: 'USD', valueDate: '2026-05-22', counterparty: 'HSBC Holdings', matchConfidence: 0.95 },
      { id: 'rt-09', runId: 'run-001', side: 'amount', transactionId: 'TXN-AMT-99320', amount: 5200, currency: 'USD', valueDate: '2026-05-23', counterparty: 'HSBC Holdings', matchConfidence: 0.95 },
    ],
    comments: makeComments('EXC-2026-0005', [
      { author: 'u-03', authorName: 'Carol Mbeki', content: 'Standard T+1 timing difference. Confirmed with HSBC. Resolved as timing difference per policy.', vis: 'internal', at: '2026-05-23T11:00:00Z' },
    ]),
    timeline: makeTimeline('EXC-2026-0005', [
      { type: 'created',        actor: 'system', actorName: 'System',      desc: 'Exception created from timing difference',               at: '2026-05-22T06:15:00Z' },
      { type: 'assigned',       actor: 'system', actorName: 'System',      desc: 'Assigned to Gamma team (timing specialisation)',         at: '2026-05-22T06:15:00Z' },
      { type: 'status_changed', actor: 'u-03',   actorName: 'Carol Mbeki', desc: 'Status set to In Review',                               at: '2026-05-23T10:50:00Z' },
      { type: 'resolved',       actor: 'u-03',   actorName: 'Carol Mbeki', desc: 'Resolved as timing difference. Policy code: TD-001',    at: '2026-05-23T11:00:00Z' },
    ]),
    resolution: {
      type: 'timing_difference',
      justification: 'Confirmed T+1 booking by HSBC. Standard settlement timing per agreement.',
      evidenceAttachments: [],
      resolvedBy: 'u-03',
      resolvedAt: '2026-05-23T11:00:00Z',
    },
    createdAt: '2026-05-22T06:15:00Z',
    updatedAt: '2026-05-23T11:00:00Z',
    createdBy: 'system',
  },
  {
    id: 'EXC-2026-0006',
    runId: 'run-004',
    runName: 'Weekly CHF Ledger — 2026-05-19',
    category: 'counterparty',
    priority: 'high',
    status: 'open',
    title: 'Counterparty mismatch — UBS vs Credit Suisse booking',
    description: 'CHF 320,000 transaction references UBS as counterparty in ledger but SWIFT message identifies Credit Suisse. Counterparty identity conflict.',
    referenceAmount: 320000,
    currency: 'CHF',
    counterparty: 'UBS Group AG',
    slaDueAt: '2026-05-26T18:00:00Z',
    slaBreached: false,
    ageHours: 10,
    relatedTransactions: [
      { id: 'rt-10', runId: 'run-004', side: 'reference', transactionId: 'TXN-CHF-55001', amount: 320000, currency: 'CHF', valueDate: '2026-05-19', counterparty: 'UBS Group AG', matchConfidence: 0.41 },
      { id: 'rt-11', runId: 'run-004', side: 'amount', transactionId: 'TXN-CHF-55002', amount: 320000, currency: 'CHF', valueDate: '2026-05-19', counterparty: 'Credit Suisse', matchConfidence: 0.41 },
    ],
    comments: [],
    timeline: makeTimeline('EXC-2026-0006', [
      { type: 'created', actor: 'system', actorName: 'System', desc: 'Exception created from counterparty conflict', at: '2026-05-23T08:00:00Z' },
    ]),
    createdAt: '2026-05-23T08:00:00Z',
    updatedAt: '2026-05-23T08:00:00Z',
    createdBy: 'system',
  },
  {
    id: 'EXC-2026-0007',
    runId: 'run-003',
    runName: 'Daily GBP Nostro — 2026-05-23',
    category: 'amount_mismatch',
    priority: 'critical',
    status: 'assigned',
    title: 'GBP 1.2M settlement variance — Lloyds Banking Group',
    description: 'GBP 1,200,000 posted in reference ledger. Lloyds SWIFT MT940 shows GBP 1,196,500. Variance of GBP 3,500 — possible fees or rounding.',
    referenceAmount: 1200000,
    amountSideAmount: 1196500,
    variance: 3500,
    currency: 'GBP',
    counterparty: 'Lloyds Banking Group',
    assigneeId: 'u-04',
    assigneeName: 'David Kim',
    assigneeAvatar: 'DK',
    teamId: 'team-01',
    teamName: 'Alpha — Ledger Ops',
    slaDueAt: '2026-05-24T06:00:00Z',
    slaBreached: false,
    ageHours: 5,
    relatedTransactions: [
      { id: 'rt-12', runId: 'run-003', side: 'reference', transactionId: 'TXN-GBP-77001', amount: 1200000, currency: 'GBP', valueDate: '2026-05-23', counterparty: 'Lloyds Banking Group', matchConfidence: 0.72 },
      { id: 'rt-13', runId: 'run-003', side: 'amount', transactionId: 'TXN-GBP-77002', amount: 1196500, currency: 'GBP', valueDate: '2026-05-23', counterparty: 'Lloyds Banking Group', matchConfidence: 0.72 },
    ],
    comments: makeComments('EXC-2026-0007', [
      { author: 'u-04', authorName: 'David Kim', content: 'High priority. @Hassan Al-Farsi — can you check if there is a custody fee explanation for the GBP 3,500?', vis: 'internal', mentions: ['u-08'], at: '2026-05-23T09:30:00Z' },
    ]),
    timeline: makeTimeline('EXC-2026-0007', [
      { type: 'created',  actor: 'system', actorName: 'System',    desc: 'Exception auto-created from critical amount mismatch rule',  at: '2026-05-23T06:05:00Z' },
      { type: 'assigned', actor: 'system', actorName: 'System',    desc: 'Assigned to David Kim (Alpha Team Lead)',                   at: '2026-05-23T06:06:00Z' },
    ]),
    createdAt: '2026-05-23T06:05:00Z',
    updatedAt: '2026-05-23T09:30:00Z',
    createdBy: 'system',
  },
  // Additional exceptions to fill out the queue
  ...(['open', 'assigned', 'in_review', 'open', 'assigned', 'open', 'resolved', 'open', 'assigned', 'in_review', 'open', 'rejected'] as ExceptionStatus[]).map((status, i) => {
    const categories: ExceptionCategory[] = ['amount_mismatch', 'missing_entry', 'duplicate', 'timing', 'fx_rate', 'counterparty'];
    const priorities: ExceptionPriority[] = ['high', 'medium', 'low', 'critical', 'medium', 'high', 'low', 'medium', 'high', 'critical', 'medium', 'low'];
    const currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AUD'];
    const counterparties = ['Citigroup', 'BNP Paribas', 'Goldman Sachs', 'Morgan Stanley', 'Standard Chartered', 'ING Group'];
    const assignees = [null, mockTeamMembers[1], mockTeamMembers[2], null, mockTeamMembers[5], null, mockTeamMembers[0], null, mockTeamMembers[6], mockTeamMembers[7], null, null];
    const assignee = assignees[i];
    const cat = categories[i % categories.length];
    const pri = priorities[i];
    const cur = currencies[i % currencies.length];
    const cpty = counterparties[i % counterparties.length];
    const variance = Math.round(Math.random() * 50000 + 500);
    const id = `EXC-2026-${String(8 + i).padStart(4, '0')}`;
    return {
      id,
      runId: `run-00${(i % 4) + 1}`,
      runName: `Auto-generated Run ${i + 1}`,
      category: cat,
      priority: pri,
      status,
      title: `${cat.replace('_', ' ')} — ${cpty} ${cur} ${(variance).toLocaleString()}`,
      description: `Auto-detected ${cat.replace('_', ' ')} in ${cpty} transaction. Variance: ${cur} ${variance.toLocaleString()}.`,
      referenceAmount: variance * 10,
      amountSideAmount: variance * 10 - variance,
      variance,
      currency: cur,
      counterparty: cpty,
      ...(assignee ? { assigneeId: assignee.id, assigneeName: assignee.name, assigneeAvatar: assignee.avatar, teamId: 'team-01', teamName: 'Alpha — Ledger Ops' } : {}),
      slaDueAt: new Date(Date.now() + (i % 3 === 0 ? -86400000 : 172800000)).toISOString(),
      slaBreached: i % 3 === 0,
      ageHours: 2 + i * 3,
      relatedTransactions: [],
      comments: [],
      timeline: makeTimeline(id, [
        { type: 'created', actor: 'system', actorName: 'System', desc: 'Exception created by reconciliation engine', at: new Date(Date.now() - i * 3600000).toISOString() },
      ]),
      createdAt: new Date(Date.now() - i * 3600000).toISOString(),
      updatedAt: new Date(Date.now() - i * 1800000).toISOString(),
      createdBy: 'system',
    } satisfies WorkflowException;
  }),
];

// ─── Derived summary stats ────────────────────────────────────────────────────

export function getExceptionStats() {
  const total     = mockExceptions.length;
  const open      = mockExceptions.filter(e => e.status === 'open').length;
  const assigned  = mockExceptions.filter(e => e.status === 'assigned').length;
  const inReview  = mockExceptions.filter(e => e.status === 'in_review').length;
  const overdue   = mockExceptions.filter(e => e.slaBreached).length;
  const resolved  = mockExceptions.filter(e => e.status === 'resolved').length;
  const escalated = mockExceptions.filter(e => e.status === 'escalated').length;
  const critical  = mockExceptions.filter(e => e.priority === 'critical').length;
  return { total, open, assigned, inReview, overdue, resolved, escalated, critical };
}

export function getTeamWorkload() {
  return mockTeams.map(t => ({
    teamId: t.id,
    teamName: t.name,
    color: t.color,
    capacity: t.capacityLimit,
    current: t.currentLoad,
    pct: Math.round((t.currentLoad / t.capacityLimit) * 100),
    members: t.members.map(m => ({
      name: m.name,
      assigned: m.assignedCount,
      resolved: m.resolvedCount,
    })),
  }));
}
