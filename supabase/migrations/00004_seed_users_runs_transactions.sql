
-- ── user_profiles ─────────────────────────────────────────────────────────────
INSERT INTO user_profiles (id,name,email,role,department,last_login,active) VALUES
('u1','Alice Chen',    'alice.chen@acme.com',    'admin',      'Finance Ops',     '2026-05-23T09:15:00Z', true),
('u2','Bob Martinez',  'bob.martinez@acme.com',  'analyst',    'Reconciliation',  '2026-05-23T08:42:00Z', true),
('u3','Carol Singh',   'carol.singh@acme.com',   'approver',   'Finance Ops',     '2026-05-22T17:30:00Z', true),
('u4','Dan Okafor',    'dan.okafor@acme.com',    'analyst',    'Nostro Ops',      '2026-05-23T07:58:00Z', true),
('u5','Eva Kowalski',  'eva.kowalski@acme.com',  'supervisor', 'Finance Ops',     '2026-05-22T16:12:00Z', true),
('u6','Frank Nguyen',  'frank.nguyen@acme.com',  'viewer',     'Audit',           '2026-05-21T14:22:00Z', true),
('u7','Grace Thompson','grace.t@acme.com',        'analyst',    'Reconciliation',  '2026-05-23T10:05:00Z', true),
('u8','Henry Liu',     'henry.liu@acme.com',      'analyst',    'Nostro Ops',      '2026-05-20T11:00:00Z', false);

-- ── recon_runs ────────────────────────────────────────────────────────────────
INSERT INTO recon_runs (id,name,status,type,match_rate,total_transactions,matched,unmatched,exceptions,suspense,variance,currency,source_a,source_b,strategy,progress,tags,created_by,created_at,completed_at) VALUES
('run-001','Daily USD Ledger vs Nostro',        'completed','standard',97.4,1842,1795,47,23,12,142500.00,  'USD','Core Banking Ledger',    'Nostro Account MT940',  'Amount + Reference + Date',100,ARRAY['daily','usd'],       'Alice Chen',   '2026-05-23T06:00:00Z','2026-05-23T06:47:12Z'),
('run-002','EUR SWIFT Reconciliation',          'running',  'standard',89.2, 743, 663,80,41, 8, 87200.00,  'EUR','ERP Finance Module',      'SWIFT MT940 Feed',      'Amount + Reference',         62,ARRAY['swift','eur'],      'Bob Martinez', '2026-05-23T08:30:00Z',NULL),
('run-003','GBP Treasury Positions',            'completed','standard',99.1, 412, 408, 4, 2, 1, 12400.00,  'GBP','Treasury Management Sys','Bloomberg Nostro Feed', 'ISIN + Amount + Date',      100,ARRAY['treasury','gbp'],   'Carol Singh',  '2026-05-22T14:00:00Z','2026-05-22T14:22:33Z'),
('run-004','JPY Correspondent Banking',         'failed',   'nostro',  71.3, 289, 206,83,52,18,380000.00,  'JPY','MUFG Nostro Account',    'Internal Payments',     'Reference + Date',           45,ARRAY['nostro','jpy'],     'Dan Okafor',   '2026-05-22T09:00:00Z',NULL),
('run-005','CHF FX Settlement',                 'paused',   'standard',85.6, 178, 152,26,14, 5, 44200.00,  'CHF','FX Trading System',      'Correspondent Bank',    'Trade ID + Amount',          68,ARRAY['fx','chf'],         'Eva Kowalski', '2026-05-21T11:30:00Z',NULL),
('run-006','Multi-Currency Batch — May 22',     'completed','batch',   94.8,3204,3037,167,89,31,521000.00, 'USD','Core Banking Ledger',    'Multiple Nostro Feeds', 'Amount + Reference + Date',100,ARRAY['batch','multi-ccy'], 'Alice Chen',   '2026-05-22T06:00:00Z','2026-05-22T08:14:55Z'),
('run-007','SGD APAC Settlements',              'pending',  'standard', 0.0,   0,   0, 0, 0, 0,      0.00, 'SGD','APAC Banking Hub',       'DBS Nostro',            'Settlement Ref + Amount',     0,ARRAY['apac','sgd'],       'Bob Martinez', '2026-05-23T10:00:00Z',NULL),
('run-008','USD Wire Transfers',                'completed','standard',98.2, 634, 623,11, 5, 2,  8900.00,  'USD','Wire Transfer System',   'Fed Funds Nostro',      'Fed Reference + Amount',    100,ARRAY['wire','usd'],       'Grace Thompson','2026-05-21T07:00:00Z','2026-05-21T07:31:44Z'),
('run-009','EUR EOM Closing',                   'completed','standard',96.7,2891,2795,96,48,22,197800.00,  'EUR','ERP Finance Module',      'ECB Nostro',            'Amount + Date + Counterparty',100,ARRAY['eom','eur'],      'Alice Chen',   '2026-04-30T18:00:00Z','2026-04-30T19:42:11Z'),
('run-010','HKD Hong Kong Branch',              'running',  'nostro',  77.4, 556, 430,126,67,29,612000.00, 'HKD','HK Branch Core Ledger',  'HSBC Nostro HK',        'Reference + Amount',         55,ARRAY['nostro','hkd'],     'Dan Okafor',   '2026-05-23T07:00:00Z',NULL);

-- ── transactions ──────────────────────────────────────────────────────────────
INSERT INTO transactions (id,run_id,reference,amount,currency,value_date,description,counterparty,source,status,match_confidence,account_id,bic) VALUES
('tx-001','run-001','REF-2026-00421',  142500.00,'USD','2026-05-23','USD Ledger Entry',   'Deutsche Bank',   'ledger','matched',    99.1,'acc-001','DEUTDEDB'),
('tx-002','run-001','REF-2026-00422',   87300.50,'USD','2026-05-23','USD Nostro Credit',  'Deutsche Bank',   'nostro','matched',    99.1,'acc-001','DEUTDEDB'),
('tx-003','run-001','REF-2026-00423',   34200.00,'USD','2026-05-23','Wire Transfer In',   'JP Morgan',       'ledger','exception',  NULL,NULL,     'CHASUSU5'),
('tx-004','run-001','REF-2026-00424',   18750.25,'USD','2026-05-22','Suspense Item',      'Citibank',        'nostro','suspense',   NULL,NULL,     'CITIUSU5'),
('tx-005','run-002','EUR-2026-10041',   76400.00,'EUR','2026-05-23','SWIFT Payment',      'BNP Paribas',     'swift', 'matched',    97.3,NULL,     'BNPAFRPP'),
('tx-006','run-002','EUR-2026-10042',   45200.00,'EUR','2026-05-23','SWIFT MT202',        'Societe Generale','swift', 'unmatched',  NULL,NULL,     'SOGEFRPP'),
('tx-007','run-003','GBP-TRS-00891',   12400.00,'GBP','2026-05-22','Treasury Position',  'Barclays',        'ledger','matched',    100, NULL,     'BARCGB22'),
('tx-008','run-004','JPY-NCB-00129', 3800000.00,'JPY','2026-05-22','Correspondent Debit','MUFG',            'nostro','exception',  NULL,NULL,     'BOTKJPJT'),
('tx-009','run-006','BCH-2026-05501',  412000.00,'USD','2026-05-22','Batch Settlement',   'Multiple',        'ledger','matched',    95.2,NULL,     NULL),
('tx-010','run-008','WR-FED-00331',     42500.00,'USD','2026-05-21','Fed Wire',           'Federal Reserve', 'ledger','matched',    100, NULL,     'FRNYUS33');

-- ── exceptions ────────────────────────────────────────────────────────────────
INSERT INTO exceptions (id,run_id,transaction_id,title,description,severity,status,assignee_id,assignee_name,amount,currency,tags,ai_suggestion,attachments,created_at,updated_at,resolved_at) VALUES
('exc-001','run-001','tx-003','Amount Mismatch — Deutsche Bank Wire','Ledger records $142,500 but Nostro shows $142,350 — $150 discrepancy','high',  'open',        'u2','Bob Martinez',  142500.00,'USD',ARRAY['amount-mismatch','wire'],   'Likely a bank charge deduction. Cross-check with fee schedule.',2,'2026-05-23T06:47:00Z','2026-05-23T09:12:00Z',NULL),
('exc-002','run-001','tx-004','Missing Nostro Entry — REF-00424',   'Transaction present in ledger but not found in Nostro statement',         'critical','assigned',    'u4','Dan Okafor',    18750.25,'USD',ARRAY['missing-entry'],             'Possible delayed posting. Check value date +1.',                1,'2026-05-23T06:48:00Z','2026-05-23T08:00:00Z',NULL),
('exc-003','run-002','tx-006','Unmatched SWIFT — EUR-2026-10042',   'MT940 entry has no corresponding ledger posting',                         'high',  'in_progress', 'u2','Bob Martinez',   45200.00,'EUR',ARRAY['swift','unmatched'],         'Verify BIC SOGEFRPP has active nostro relationship.',          0,'2026-05-23T08:45:00Z','2026-05-23T08:45:00Z',NULL),
('exc-004','run-004','tx-008','Large JPY Variance — MUFG Nostro',   'JPY 3.8M debit in nostro not reflected in core ledger',                   'critical','escalated',   'u5','Eva Kowalski', 380000.00,'JPY',ARRAY['nostro','large-variance'],   'Immediate investigation required. Possible systems outage.',   3,'2026-05-22T09:30:00Z','2026-05-22T11:00:00Z',NULL),
('exc-005','run-006','tx-009','Date Discrepancy — Batch Run',        'Value date mismatch by 1 business day across 14 transactions',            'medium','in_review',   'u3','Carol Singh',    28400.00,'USD',ARRAY['date-mismatch','batch'],     'Calendar holiday may have caused T+1 shift.',                  0,'2026-05-22T08:30:00Z','2026-05-22T14:00:00Z',NULL),
('exc-006','run-001',NULL,    'Suspense Ageing > 30 Days',          'Four suspense items have exceeded 30-day threshold',                      'medium','open',        NULL,NULL,            52000.00,'USD',ARRAY['suspense','ageing'],         'Escalate to management if not resolved by EOD.',               0,'2026-05-23T07:00:00Z','2026-05-23T07:00:00Z',NULL),
('exc-007','run-009',NULL,    'EUR EOM Rounding Variance',          'Cumulative rounding differences totalling EUR 23.40',                     'low',   'resolved',    'u7','Grace Thompson',    23.40,'EUR',ARRAY['rounding','eom'],           'Rounding policy adjustment recommended.',                      0,'2026-04-30T20:00:00Z','2026-05-01T09:00:00Z','2026-05-01T09:00:00Z'),
('exc-008','run-010',NULL,    'HKD Unmatched Credits x 12',         '12 HKD credits in HSBC Nostro without ledger entries',                    'high',  'assigned',    'u4','Dan Okafor',    612000.00,'HKD',ARRAY['unmatched','credit','hkd'], 'Check HK branch intercompany netting agreements.',             1,'2026-05-23T07:15:00Z','2026-05-23T07:15:00Z',NULL);

-- ── exception_actions ─────────────────────────────────────────────────────────
INSERT INTO exception_actions (id,exception_id,run_id,type,status,requested_by,requested_at,reviewed_by,reviewed_at,amount,currency,justification,notes) VALUES
('act-001','exc-001','run-001','adjustment','approved', 'Bob Martinez',  '2026-05-23T09:00:00Z','Carol Singh','2026-05-23T09:30:00Z',150.00,  'USD','Bank charge deduction confirmed per fee schedule','Approved — standard bank fee'),
('act-002','exc-002','run-001','manual_match','pending','Dan Okafor',    '2026-05-23T08:30:00Z',NULL,          NULL,                  18750.25,'USD','Entry found in T+1 batch — requesting manual match', NULL),
('act-003','exc-004','run-004','escalate',   'approved','Eva Kowalski',  '2026-05-22T11:30:00Z','Alice Chen', '2026-05-22T12:00:00Z',380000.00,'JPY','Critical variance — escalating to senior management', 'Under investigation'),
('act-004','exc-005','run-006','adjustment', 'pending', 'Carol Singh',   '2026-05-22T15:00:00Z',NULL,          NULL,                  28400.00,'USD','Date shift due to May 21 public holiday',           NULL),
('act-005','exc-007','run-009','write_off',  'approved','Grace Thompson','2026-05-01T08:00:00Z','Alice Chen', '2026-05-01T09:00:00Z',23.40,   'EUR','EOM rounding within policy tolerance',             'Policy ref: FIN-POL-007');

-- ── approvals ─────────────────────────────────────────────────────────────────
INSERT INTO approvals (id,action_id,type,requested_by,requested_at,amount,currency,status,priority,exception_id,run_id,justification,due_date) VALUES
('apr-001','act-002','manual_match','Dan Okafor',    '2026-05-23T08:30:00Z',18750.25,'USD','pending',  'high',    'exc-002','run-001','Entry found in T+1 batch — requesting manual match','2026-05-24T17:00:00Z'),
('apr-002','act-004','adjustment', 'Carol Singh',   '2026-05-22T15:00:00Z',28400.00,'USD','pending',  'medium',  'exc-005','run-006','Date shift due to May 21 public holiday',          '2026-05-25T17:00:00Z'),
('apr-003','act-001','adjustment', 'Bob Martinez',  '2026-05-23T09:00:00Z',   150.00,'USD','approved', 'low',     'exc-001','run-001','Bank charge deduction confirmed per fee schedule',  '2026-05-23T17:00:00Z'),
('apr-004','act-003','escalate',   'Eva Kowalski',  '2026-05-22T11:30:00Z',380000.00,'JPY','approved', 'critical','exc-004','run-004','Critical variance — escalating to senior management','2026-05-22T14:00:00Z'),
('apr-005','act-005','write_off',  'Grace Thompson','2026-05-01T08:00:00Z',    23.40,'EUR','approved', 'low',     'exc-007','run-009','EOM rounding within policy tolerance',              '2026-05-01T17:00:00Z');

-- ── suspense_items ────────────────────────────────────────────────────────────
INSERT INTO suspense_items (id,transaction_id,run_id,amount,currency,ageing_days,assignee_id,assignee_name,status,category,created_at,resolved_at) VALUES
('sus-001','tx-004','run-001',18750.25,'USD',35,'u2','Bob Martinez','pending',  'Missing Reference','2026-04-18T06:00:00Z',NULL),
('sus-002',NULL,    'run-001',52000.00,'USD',31, NULL,NULL,          'pending',  'Unmatched Credit', '2026-04-22T06:00:00Z',NULL),
('sus-003',NULL,    'run-006',14200.00,'EUR',12,'u7','Grace Thompson','pending', 'Pending Confirmation','2026-05-11T06:00:00Z',NULL),
('sus-004',NULL,    'run-006', 8900.00,'GBP', 5,'u4','Dan Okafor',  'resolved', 'Timing Difference','2026-05-18T06:00:00Z','2026-05-23T10:00:00Z'),
('sus-005',NULL,    'run-009',33400.00,'EUR',23,'u3','Carol Singh', 'pending',  'Investigation',    '2026-04-30T18:00:00Z',NULL);
