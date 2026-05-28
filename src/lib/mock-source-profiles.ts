import type {
  SourceProfile,
  ProfileSchema,
  ProfileColumn,
  ProfileRun,
  SchemaDrift,
  MappingTemplate,
} from '@/types/types';

// ─── Helpers ────────────────────────────────────────────────────────────────

const col = (
  name: string,
  dataType: ProfileColumn['dataType'],
  nullPct: number,
  uniquePct: number,
  min: string,
  max: string,
  samples: string[]
): ProfileColumn => ({ name, dataType, nullPct, uniquePct, minValue: min, maxValue: max, sampleValues: samples });

const makeSchema = (cols: ProfileColumn[], rowCount: number, hash: string, capturedAt: string): ProfileSchema => ({
  columns: cols,
  rowCount,
  schemaHash: hash,
  capturedAt,
});

const makeRun = (
  id: string,
  profiledAt: string,
  rowCount: number,
  duration: number,
  hash: string,
  status: 'success' | 'failed' = 'success',
  errorMessage?: string
): ProfileRun => ({ id, profiledAt, rowCount, duration, schemaHash: hash, status, errorMessage });

// ─── Schemas ─────────────────────────────────────────────────────────────────

const ledgerCols: ProfileColumn[] = [
  col('transaction_id', 'string', 0, 100, 'TXN-000001', 'TXN-058392', ['TXN-012344', 'TXN-023891']),
  col('value_date', 'date', 0, 18, '2024-01-01', '2024-12-31', ['2024-06-15', '2024-09-22']),
  col('amount', 'number', 0, 72, '-2500000.00', '15000000.00', ['125000.00', '-340000.00']),
  col('currency', 'string', 0, 0.2, 'AED', 'USD', ['USD', 'EUR', 'GBP']),
  col('counterparty', 'string', 3, 84, 'ACME INC', 'ZETA CORP', ['JP Morgan', 'HSBC']),
  col('description', 'string', 8, 96, '', '', ['Wire Transfer', 'FX Swap']),
  col('account_ref', 'string', 0, 100, 'ACC-0001', 'ACC-9999', ['ACC-0234', 'ACC-4821']),
];

const ledgerSchemaCurrent = makeSchema(ledgerCols, 58392, 'a4f8c2d1', '2025-05-22T09:15:00Z');
const ledgerSchemaOld = makeSchema(
  ledgerCols.filter(c => c.name !== 'account_ref'),
  55100,
  'b2e9a1c0',
  '2025-04-19T08:00:00Z'
);

const swiftCols: ProfileColumn[] = [
  col('msg_ref', 'string', 0, 100, 'MSG-100001', 'MSG-199999', ['MSG-144523', 'MSG-167890']),
  col('sender_bic', 'string', 0, 12, 'BARCGB22', 'WELLUS66', ['CHASUS33', 'DEUTDEDB']),
  col('receiver_bic', 'string', 0, 12, 'BARCGB22', 'WELLUS66', ['BNPAFRPP', 'CITIGB2L']),
  col('amount', 'number', 0, 80, '100.00', '50000000.00', ['1250000.00', '320000.00']),
  col('currency', 'string', 0, 0.3, 'AED', 'USD', ['USD', 'EUR']),
  col('value_date', 'date', 0, 14, '2024-01-01', '2024-12-31', ['2024-07-10', '2024-10-05']),
  col('instruction_id', 'string', 2, 99, '', '', ['INST-88231', 'INST-91043']),
];

const swiftSchema = makeSchema(swiftCols, 21045, 'c3b7f0e2', '2025-05-21T14:30:00Z');

const coreBankingCols: ProfileColumn[] = [
  col('ref_no', 'string', 0, 100, 'CB-20240001', 'CB-20249999', ['CB-20243421', 'CB-20247891']),
  col('posting_date', 'date', 0, 20, '2024-01-01', '2024-12-31', ['2024-05-18', '2024-11-03']),
  col('debit_amount', 'number', 15, 65, '0.00', '8000000.00', ['500000.00', '0.00']),
  col('credit_amount', 'number', 15, 65, '0.00', '8000000.00', ['0.00', '1250000.00']),
  col('ccy', 'string', 0, 0.2, 'AED', 'USD', ['USD', 'GBP', 'EUR']),
  col('narrative', 'string', 22, 88, '', '', ['Payment ref 2024', 'FX Deal closure']),
];

const coreBankingSchema = makeSchema(coreBankingCols, 34821, 'd1a9e5f3', '2025-05-20T11:00:00Z');

const paymentApiCols: ProfileColumn[] = [
  col('id', 'string', 0, 100, 'pay_001', 'pay_999', ['pay_123', 'pay_456']),
  col('created_at', 'date', 0, 99, '2024-01-01T00:00:00Z', '2024-12-31T23:59:59Z', ['2024-06-01T08:23:00Z']),
  col('amount', 'number', 0, 78, '1.00', '999999.00', ['1250.00', '75000.00']),
  col('currency', 'string', 0, 0.4, 'AED', 'USD', ['USD', 'EUR']),
  col('status', 'string', 0, 0.1, 'failed', 'succeeded', ['succeeded', 'pending']),
  col('customer_id', 'string', 0, 95, 'cust_001', 'cust_999', ['cust_482', 'cust_771']),
];

const paymentApiSchema = makeSchema(paymentApiCols, 12340, 'e0c8b4a2', '2025-05-22T07:45:00Z');

const s3Cols: ProfileColumn[] = [
  col('trade_id', 'string', 0, 100, 'TRD-0001', 'TRD-9999', ['TRD-4421', 'TRD-8872']),
  col('trade_date', 'date', 0, 30, '2024-01-02', '2024-12-30', ['2024-03-14', '2024-09-09']),
  col('notional', 'number', 0, 88, '50000.00', '100000000.00', ['2500000.00', '15000000.00']),
  col('currency_pair', 'string', 0, 0.5, 'AED/USD', 'USD/JPY', ['USD/EUR', 'GBP/USD']),
  col('counterparty_id', 'string', 0, 60, 'CP-001', 'CP-200', ['CP-042', 'CP-178']),
  col('product', 'string', 0, 0.1, 'FX Forward', 'IR Swap', ['FX Forward', 'CDS']),
];

const s3Schema = makeSchema(s3Cols, 8820, 'f2d0c6b8', '2025-05-19T16:20:00Z');

// ─── Profile Run History ─────────────────────────────────────────────────────

const ledgerHistory: ProfileRun[] = [
  makeRun('pr-l-10', '2025-05-22T09:15:00Z', 58392, 4200, 'a4f8c2d1'),
  makeRun('pr-l-09', '2025-05-15T08:30:00Z', 57810, 4150, 'b2e9a1c0'),
  makeRun('pr-l-08', '2025-05-08T08:10:00Z', 57200, 4310, 'b2e9a1c0'),
  makeRun('pr-l-07', '2025-05-01T07:55:00Z', 56490, 4080, 'b2e9a1c0'),
  makeRun('pr-l-06', '2025-04-24T08:05:00Z', 55980, 4220, 'b2e9a1c0'),
  makeRun('pr-l-05', '2025-04-17T08:00:00Z', 55100, 4180, 'b2e9a1c0'),
  makeRun('pr-l-04', '2025-04-10T08:30:00Z', 54320, 4190, 'b2e9a1c0'),
  makeRun('pr-l-03', '2025-04-03T09:00:00Z', 53800, 4230, 'b2e9a1c0'),
  makeRun('pr-l-02', '2025-03-27T08:45:00Z', 53100, 4170, 'b2e9a1c0'),
  makeRun('pr-l-01', '2025-03-20T07:50:00Z', 52400, 4050, 'b2e9a1c0'),
];

const swiftHistory: ProfileRun[] = [
  makeRun('pr-s-05', '2025-05-21T14:30:00Z', 21045, 2900, 'c3b7f0e2'),
  makeRun('pr-s-04', '2025-05-14T13:00:00Z', 20810, 2750, 'c3b7f0e2'),
  makeRun('pr-s-03', '2025-05-07T12:45:00Z', 20500, 2820, 'c3b7f0e2'),
  makeRun('pr-s-02', '2025-04-30T13:10:00Z', 20100, 2700, 'c3b7f0e2'),
  makeRun('pr-s-01', '2025-04-23T12:30:00Z', 19800, 2880, 'c3b7f0e2'),
];

const coreBankingHistory: ProfileRun[] = [
  makeRun('pr-c-05', '2025-05-20T11:00:00Z', 34821, 5100, 'd1a9e5f3'),
  makeRun('pr-c-04', '2025-05-13T10:45:00Z', 34200, 5050, 'd1a9e5f3'),
  makeRun('pr-c-03', '2025-05-06T11:15:00Z', 33800, 4990, 'd1a9e5f3'),
  makeRun('pr-c-02', '2025-04-29T10:30:00Z', 33500, 5200, 'c9b8a7d6', 'failed', 'Connection timeout after 30s'),
  makeRun('pr-c-01', '2025-04-22T11:00:00Z', 33100, 5120, 'c9b8a7d6'),
];

const paymentApiHistory: ProfileRun[] = [
  makeRun('pr-p-04', '2025-05-22T07:45:00Z', 12340, 1800, 'e0c8b4a2'),
  makeRun('pr-p-03', '2025-05-15T07:30:00Z', 12010, 1750, 'e0c8b4a2'),
  makeRun('pr-p-02', '2025-05-08T07:45:00Z', 11800, 1830, 'e0c8b4a2'),
  makeRun('pr-p-01', '2025-05-01T07:20:00Z', 11500, 1790, 'e0c8b4a2'),
];

// ─── Schema Drift ─────────────────────────────────────────────────────────────

const ledgerDrift: SchemaDrift = {
  hasDrift: true,
  checkedAt: '2025-05-22T09:15:00Z',
  previous: ledgerSchemaOld,
  current: ledgerSchemaCurrent,
  changes: [
    { name: 'account_ref', change: 'added', newType: 'string' },
    { name: 'transaction_id', change: 'unchanged' },
    { name: 'value_date', change: 'unchanged' },
    { name: 'amount', change: 'unchanged' },
    { name: 'currency', change: 'unchanged' },
    { name: 'counterparty', change: 'unchanged' },
    { name: 'description', change: 'unchanged' },
  ],
};

const noDrift: SchemaDrift = {
  hasDrift: false,
  checkedAt: '2025-05-21T14:30:00Z',
  previous: swiftSchema,
  current: swiftSchema,
  changes: swiftCols.map(c => ({ name: c.name, change: 'unchanged' as const })),
};

const coreBankingDrift: SchemaDrift = {
  hasDrift: true,
  checkedAt: '2025-05-20T11:00:00Z',
  previous: makeSchema(
    [...coreBankingCols, col('branch_code', 'string', 0, 30, 'BR-001', 'BR-099', ['BR-014'])],
    33100,
    'c9b8a7d6',
    '2025-04-22T11:00:00Z'
  ),
  current: coreBankingSchema,
  changes: [
    { name: 'branch_code', change: 'removed' },
    { name: 'narrative', change: 'type_changed', oldType: 'unknown', newType: 'string' },
    { name: 'ref_no', change: 'unchanged' },
    { name: 'posting_date', change: 'unchanged' },
    { name: 'debit_amount', change: 'unchanged' },
    { name: 'credit_amount', change: 'unchanged' },
    { name: 'ccy', change: 'unchanged' },
  ],
};

// ─── Mapping Templates ────────────────────────────────────────────────────────

const mappingTemplates: MappingTemplate[] = [
  {
    id: 'mt-01',
    name: 'Ledger ↔ SWIFT Standard',
    referenceProfileId: 'sp-01',
    amountProfileId: 'sp-02',
    mappings: [
      { targetField: 'transaction_id', referenceColumn: 'transaction_id', amountColumn: 'msg_ref' },
      { targetField: 'amount', referenceColumn: 'amount', amountColumn: 'amount' },
      { targetField: 'value_date', referenceColumn: 'value_date', amountColumn: 'value_date' },
      { targetField: 'currency', referenceColumn: 'currency', amountColumn: 'currency' },
    ],
    createdAt: '2025-04-01T10:00:00Z',
  },
  {
    id: 'mt-02',
    name: 'Core Banking ↔ Payment API',
    referenceProfileId: 'sp-03',
    amountProfileId: 'sp-04',
    mappings: [
      { targetField: 'transaction_id', referenceColumn: 'ref_no', amountColumn: 'id' },
      { targetField: 'amount', referenceColumn: 'debit_amount', amountColumn: 'amount' },
      { targetField: 'value_date', referenceColumn: 'posting_date', amountColumn: 'created_at' },
      { targetField: 'currency', referenceColumn: 'ccy', amountColumn: 'currency' },
    ],
    createdAt: '2025-04-15T14:30:00Z',
  },
];

// ─── Source Profiles ──────────────────────────────────────────────────────────

export const mockSourceProfiles: SourceProfile[] = [
  {
    id: 'sp-01',
    name: 'GL Ledger — Production SFTP',
    description: 'Daily general ledger extract via SFTP from treasury system. Delivers CSV at 06:00 UTC.',
    type: 'sftp',
    tags: ['ledger', 'treasury', 'daily'],
    owner: 'Alice Chen',
    active: true,
    config: {
      host: 'sftp.treasury.acme.com',
      port: 22,
      username: 'recon_svc',
      authMethod: 'ssh_key',
      remotePath: '/exports/gl_ledger/',
      filePattern: 'gl_ledger_*.csv',
      encoding: 'UTF-8',
      delimiter: ',',
    },
    lastTestedAt: '2025-05-22T06:05:00Z',
    lastTestSuccess: true,
    lastTestLatencyMs: 142,
    lastProfiledAt: '2025-05-22T09:15:00Z',
    lastRowCount: 58392,
    errorRate: 0.1,
    rowCountHistory: [52400, 53100, 53800, 54320, 55100, 57810, 58392],
    currentSchema: ledgerSchemaCurrent,
    drift: ledgerDrift,
    profileHistory: ledgerHistory,
    mappingTemplates: [mappingTemplates[0]],
    createdAt: '2024-11-01T10:00:00Z',
    updatedAt: '2025-05-22T06:05:00Z',
    healthStatus: 'warning',
  },
  {
    id: 'sp-02',
    name: 'SWIFT MT940 Statements',
    description: 'Inbound SWIFT MT940 parsed messages from Nostro correspondent banks.',
    type: 'sftp',
    tags: ['swift', 'nostro', 'mt940'],
    owner: 'Bob Martinez',
    active: true,
    config: {
      host: 'sftp.nostro-hub.acme.com',
      port: 22,
      username: 'swift_ingest',
      authMethod: 'ssh_key',
      remotePath: '/swift/parsed/',
      filePattern: 'mt940_*.csv',
      encoding: 'UTF-8',
      delimiter: '|',
    },
    lastTestedAt: '2025-05-22T05:58:00Z',
    lastTestSuccess: true,
    lastTestLatencyMs: 88,
    lastProfiledAt: '2025-05-21T14:30:00Z',
    lastRowCount: 21045,
    errorRate: 0.0,
    rowCountHistory: [19800, 20100, 20500, 20810, 21045, 21045, 21045],
    currentSchema: swiftSchema,
    drift: noDrift,
    profileHistory: swiftHistory,
    mappingTemplates: [mappingTemplates[0]],
    createdAt: '2024-11-15T12:00:00Z',
    updatedAt: '2025-05-22T05:58:00Z',
    healthStatus: 'healthy',
  },
  {
    id: 'sp-03',
    name: 'Core Banking — PostgreSQL',
    description: 'Direct query to core banking PostgreSQL read-replica. Fetches settled transactions by value date.',
    type: 'database',
    tags: ['core-banking', 'postgresql', 'direct'],
    owner: 'Alice Chen',
    active: true,
    config: {
      useConnectionString: false,
      host: 'pg-replica.cbs.acme.internal',
      port: 5432,
      database: 'corebanking_prod',
      username: 'recon_readonly',
      driver: 'postgresql',
      query: `SELECT\n  ref_no,\n  posting_date,\n  debit_amount,\n  credit_amount,\n  ccy,\n  narrative\nFROM settled_transactions\nWHERE posting_date BETWEEN :start_date AND :end_date\n  AND ccy IN ('USD','EUR','GBP')\nORDER BY posting_date, ref_no`,
      queryParams: [
        { key: 'start_date', value: '2025-05-01' },
        { key: 'end_date', value: '2025-05-31' },
      ],
      timeoutSeconds: 30,
    },
    lastTestedAt: '2025-05-22T05:50:00Z',
    lastTestSuccess: true,
    lastTestLatencyMs: 310,
    lastProfiledAt: '2025-05-20T11:00:00Z',
    lastRowCount: 34821,
    errorRate: 0.8,
    rowCountHistory: [33100, 33500, 33800, 34200, 34821, 34821, 34821],
    currentSchema: coreBankingSchema,
    drift: coreBankingDrift,
    profileHistory: coreBankingHistory,
    mappingTemplates: [mappingTemplates[1]],
    createdAt: '2025-01-10T09:00:00Z',
    updatedAt: '2025-05-20T11:05:00Z',
    healthStatus: 'warning',
  },
  {
    id: 'sp-04',
    name: 'Payment Gateway — REST API',
    description: 'Live payment transactions from Stripe-compatible gateway. Paginates via cursor, ISO-8601 date filters.',
    type: 'api',
    tags: ['payments', 'api', 'real-time'],
    owner: 'Carol Singh',
    active: true,
    config: {
      baseUrl: 'https://api.payments.acme.com/v2',
      authType: 'bearer',
      bearerToken: '••••••••••••••••',
      headers: [{ key: 'X-Tenant-ID', value: 'acme-prod' }],
      paginationType: 'cursor',
      paginationPageParam: 'starting_after',
      paginationSizeParam: 'limit',
      responsePath: '$.data[*]',
      rateLimit: 100,
    },
    lastTestedAt: '2025-05-22T07:40:00Z',
    lastTestSuccess: true,
    lastTestLatencyMs: 215,
    lastProfiledAt: '2025-05-22T07:45:00Z',
    lastRowCount: 12340,
    errorRate: 0.2,
    rowCountHistory: [11500, 11800, 12010, 12010, 12340, 12340, 12340],
    currentSchema: paymentApiSchema,
    drift: { hasDrift: false, checkedAt: '2025-05-22T07:45:00Z', previous: paymentApiSchema, current: paymentApiSchema, changes: paymentApiCols.map(c => ({ name: c.name, change: 'unchanged' as const })) },
    profileHistory: paymentApiHistory,
    mappingTemplates: [mappingTemplates[1]],
    createdAt: '2025-02-01T14:00:00Z',
    updatedAt: '2025-05-22T07:45:00Z',
    healthStatus: 'healthy',
  },
  {
    id: 'sp-05',
    name: 'Trade Repository — S3',
    description: 'Daily trade file exports from AWS S3. Parquet → CSV conversion pipeline drops files at 07:00 UTC.',
    type: 's3',
    tags: ['trades', 's3', 'daily'],
    owner: 'Bob Martinez',
    active: true,
    config: {
      bucket: 'acme-recon-trade-exports',
      region: 'us-east-1',
      prefix: 'daily-trades/',
      filePattern: 'trades_*.csv',
      authMethod: 'role_arn',
      roleArn: 'arn:aws:iam::123456789012:role/ReconS3ReadRole',
      encoding: 'UTF-8',
      delimiter: ',',
    },
    lastTestedAt: '2025-05-22T07:15:00Z',
    lastTestSuccess: true,
    lastTestLatencyMs: 540,
    lastProfiledAt: '2025-05-19T16:20:00Z',
    lastRowCount: 8820,
    errorRate: 0.0,
    rowCountHistory: [8200, 8400, 8550, 8700, 8820, 8820, 8820],
    currentSchema: s3Schema,
    drift: { hasDrift: false, checkedAt: '2025-05-19T16:20:00Z', previous: s3Schema, current: s3Schema, changes: s3Cols.map(c => ({ name: c.name, change: 'unchanged' as const })) },
    profileHistory: [
      makeRun('pr-s3-03', '2025-05-19T16:20:00Z', 8820, 3100, 'f2d0c6b8'),
      makeRun('pr-s3-02', '2025-05-12T15:45:00Z', 8700, 3050, 'f2d0c6b8'),
      makeRun('pr-s3-01', '2025-05-05T16:00:00Z', 8550, 3200, 'f2d0c6b8'),
    ],
    mappingTemplates: [],
    createdAt: '2025-02-20T10:00:00Z',
    updatedAt: '2025-05-19T16:20:00Z',
    healthStatus: 'healthy',
  },
  {
    id: 'sp-06',
    name: 'Manual Upload — Adhoc Files',
    description: 'Manual CSV/XLSX upload for one-off reconciliation runs and audit requests.',
    type: 'file_upload',
    tags: ['manual', 'adhoc', 'audit'],
    owner: 'Carol Singh',
    active: true,
    config: {
      delimiter: ',',
      encoding: 'UTF-8',
      headerRowIndex: 0,
    },
    lastTestedAt: undefined,
    lastTestSuccess: undefined,
    lastProfiledAt: '2025-05-10T14:00:00Z',
    lastRowCount: 2145,
    errorRate: 0.5,
    rowCountHistory: [1800, 1900, 2100, 2145, 2145, 2145, 2145],
    currentSchema: makeSchema(
      [
        col('ref', 'string', 0, 100, 'REF-001', 'REF-999', ['REF-234', 'REF-567']),
        col('amount', 'number', 0, 78, '100.00', '50000.00', ['1200.00', '33000.00']),
        col('date', 'date', 0, 30, '2025-01-01', '2025-05-31', ['2025-03-14']),
        col('currency', 'string', 0, 0.3, 'EUR', 'USD', ['USD', 'EUR']),
      ],
      2145,
      'g3e1d9c7',
      '2025-05-10T14:00:00Z'
    ),
    drift: { hasDrift: false, checkedAt: '2025-05-10T14:00:00Z', previous: null, current: null, changes: [] },
    profileHistory: [makeRun('pr-fu-01', '2025-05-10T14:00:00Z', 2145, 800, 'g3e1d9c7')],
    mappingTemplates: [],
    createdAt: '2025-03-05T09:00:00Z',
    updatedAt: '2025-05-10T14:00:00Z',
    healthStatus: 'healthy',
  },
  {
    id: 'sp-07',
    name: 'Oracle ERP — AR Module',
    description: 'Accounts Receivable transactions from Oracle E-Business Suite. Requires VPN-accessible host.',
    type: 'database',
    tags: ['erp', 'oracle', 'ar'],
    owner: 'Alice Chen',
    active: false,
    config: {
      useConnectionString: true,
      connectionString: 'oracle://recon_ro:••••••@oracle-erp.acme.internal:1521/ERPROD',
      driver: 'oracle',
      query: `SELECT\n  trx_number,\n  trx_date,\n  amount_due_original,\n  invoice_currency_code\nFROM ra_customer_trx_all\nWHERE trx_date >= :start_date`,
      queryParams: [{ key: 'start_date', value: '2025-01-01' }],
      timeoutSeconds: 60,
    },
    lastTestedAt: '2025-05-01T10:00:00Z',
    lastTestSuccess: false,
    lastTestLatencyMs: 30000,
    lastProfiledAt: undefined,
    lastRowCount: undefined,
    errorRate: 100,
    rowCountHistory: [0, 0, 0, 0, 0, 0, 0],
    currentSchema: undefined,
    drift: undefined,
    profileHistory: [],
    mappingTemplates: [],
    createdAt: '2025-04-01T08:00:00Z',
    updatedAt: '2025-05-01T10:00:00Z',
    healthStatus: 'error',
  },
];

export const mockMappingTemplates: MappingTemplate[] = mappingTemplates;

// ─── Schema drift alert feed (for health dashboard) ──────────────────────────

export interface SchemaDriftAlert {
  id: string;
  profileId: string;
  profileName: string;
  detectedAt: string;
  summary: string;
  changes: { name: string; change: string }[];
}

export const mockDriftAlerts: SchemaDriftAlert[] = [
  {
    id: 'da-01',
    profileId: 'sp-01',
    profileName: 'GL Ledger — Production SFTP',
    detectedAt: '2025-05-22T09:15:00Z',
    summary: '1 column added (account_ref)',
    changes: [{ name: 'account_ref', change: 'added' }],
  },
  {
    id: 'da-02',
    profileId: 'sp-03',
    profileName: 'Core Banking — PostgreSQL',
    detectedAt: '2025-05-20T11:00:00Z',
    summary: '1 column removed (branch_code), 1 type changed (narrative)',
    changes: [
      { name: 'branch_code', change: 'removed' },
      { name: 'narrative', change: 'type_changed' },
    ],
  },
];
