
-- ── nostro_accounts ───────────────────────────────────────────────────────────
INSERT INTO nostro_accounts (id,account_number,account_name,currency,counterparty_bank,bic,current_balance,pending_balance,overdraft_limit,health,pending_items_count,breaks_count,last_reconciled,last_statement_date,opening_balance,closing_balance,total_debits,total_credits,country) VALUES
('acc-001','2049820100','USD Correspondent Account','USD','Deutsche Bank AG',  'DEUTDEDB',  4821500.00, 4780000.00,1000000.00,'reconciled',       4, 0,'2026-05-23T06:47:00Z','2026-05-23T00:00:00Z',4680000.00,4821500.00, 2340000.00,2481500.00,'Germany'),
('acc-002','3812047200','EUR SWIFT Nostro',          'EUR','BNP Paribas SA',    'BNPAFRPP',  2134800.00, 2089000.00, 500000.00,'breaks_detected',  12, 3,'2026-05-23T08:45:00Z','2026-05-23T00:00:00Z',2200000.00,2134800.00, 1890000.00,1824800.00,'France'),
('acc-003','1922830050','GBP Treasury Account',      'GBP','Barclays Bank PLC', 'BARCGB22',   891200.00,  885000.00, 250000.00,'reconciled',        1, 0,'2026-05-22T14:22:00Z','2026-05-22T00:00:00Z', 878800.00, 891200.00,  440000.00, 452400.00,'United Kingdom'),
('acc-004','4401928300','JPY Correspondent',         'JPY','MUFG Bank Ltd',     'BOTKJPJT',490000000.00,487000000.00,100000000.00,'breaks_detected',34,8,'2026-05-22T09:00:00Z','2026-05-22T00:00:00Z',512000000.00,490000000.00,288000000.00,266000000.00,'Japan'),
('acc-005','5512038120','CHF FX Settlement',         'CHF','Credit Suisse AG',  'CRESCHZZ',   312400.00,  308000.00, 100000.00,'pending_review',    6, 2,'2026-05-21T11:30:00Z','2026-05-21T00:00:00Z', 356600.00, 312400.00,  398000.00, 353800.00,'Switzerland'),
('acc-006','6023819400','SGD APAC Hub',              'SGD','DBS Bank Ltd',      'DBSSSGSG',  1204500.00, 1198000.00, 300000.00,'reconciled',        2, 0,'2026-05-22T18:00:00Z','2026-05-22T00:00:00Z',1180000.00,1204500.00,  620000.00, 644500.00,'Singapore'),
('acc-007','7714029500','HKD Hong Kong Branch',      'HKD','HSBC Holdings PLC', 'HSBCHKHH', 8912000.00, 8740000.00,2000000.00,'breaks_detected',  18,12,'2026-05-23T07:00:00Z','2026-05-23T00:00:00Z',9240000.00,8912000.00,4800000.00,4472000.00,'Hong Kong');

-- ── nostro_transactions ───────────────────────────────────────────────────────
INSERT INTO nostro_transactions (id,account_id,swift_ref,msg_type,value_date,booking_date,debit,credit,running_balance,currency,counterparty,description,status,reconciliation_ref) VALUES
('ntx-001','acc-001','DEUTDEDB2026052301','MT940','2026-05-23','2026-05-23',NULL,      142500.00,4821500.00,'USD','Deutsche Bank',  'Credit — Interbank Settlement',    'matched',   'REF-2026-00421'),
('ntx-002','acc-001','DEUTDEDB2026052302','MT940','2026-05-23','2026-05-23',87300.50,  NULL,     4734199.50,'USD','JP Morgan',      'Debit — Wire Transfer Out',        'matched',   'REF-2026-00422'),
('ntx-003','acc-001','DEUTDEDB2026052303','MT940','2026-05-23','2026-05-23',NULL,       18750.25,4752949.75,'USD','Citibank',       'Credit — Correspondent Receipt',   'unmatched', NULL),
('ntx-004','acc-002','BNPAFRPP2026052301','MT940','2026-05-23','2026-05-23',NULL,       76400.00,2134800.00,'EUR','BNP Paribas',   'Credit — SWIFT MT202',             'matched',   'EUR-2026-10041'),
('ntx-005','acc-002','SOGEFRPP2026052301','MT940','2026-05-23','2026-05-23',45200.00,  NULL,     2089600.00,'EUR','Societe Generale','Debit — SWIFT Payment',           'unmatched', NULL),
('ntx-006','acc-003','BARCGB222026052201','MT940','2026-05-22','2026-05-22',NULL,       12400.00, 891200.00,'GBP','Barclays',      'Credit — Treasury Position',       'matched',   'GBP-TRS-00891'),
('ntx-007','acc-004','BOTKJPJT2026052201','MT940','2026-05-22','2026-05-22',3800000.00,NULL,  490000000.00,'JPY','MUFG',           'Debit — Large Value Transfer',     'unmatched', NULL),
('ntx-008','acc-004','BOTKJPJT2026052202','MT940','2026-05-22','2026-05-22',NULL,     1200000.00,491200000.00,'JPY','Bank of Japan', 'Credit — BOJ Settlement',         'matched',   'JPY-BOJ-00221'),
('ntx-009','acc-007','HSBCHKHH2026052301','MT940','2026-05-23','2026-05-23',NULL,      612000.00,8912000.00,'HKD','HSBC HK',       'Credit — HK Branch Netting',       'unmatched', NULL),
('ntx-010','acc-007','HSBCHKHH2026052302','MT940','2026-05-23','2026-05-23',480000.00, NULL,    8432000.00,'HKD','Standard Chartered','Debit — HKD FX Settlement',     'matched',   'HKD-SC-00118');

-- ── nostro_alerts ─────────────────────────────────────────────────────────────
INSERT INTO nostro_alerts (id,account_id,title,message,severity,acknowledged,created_at) VALUES
('alt-001','acc-004','Critical: Large JPY Variance',      'JPY 3.8M debit in nostro not reflected in core ledger. Immediate investigation required.',   'critical',false,'2026-05-22T09:30:00Z'),
('alt-002','acc-002','Unmatched SWIFT Credits — EUR',     '3 unmatched EUR credits totalling EUR 45,200 in BNP Paribas nostro pending reconciliation.', 'warning', false,'2026-05-23T08:45:00Z'),
('alt-003','acc-007','HKD Nostro Breaks x12',             '12 HKD transactions in HSBC Nostro without corresponding ledger entries.',                   'critical',false,'2026-05-23T07:15:00Z'),
('alt-004','acc-001','Suspense Item Ageing > 30 Days',    'Suspense item REF-2026-00424 has exceeded 30-day threshold. Escalation required.',            'warning', true, '2026-04-23T06:00:00Z'),
('alt-005','acc-005','CHF Account Reconciliation Paused', 'CHF FX Settlement reconciliation paused. Last match rate: 85.6%.',                           'warning', false,'2026-05-21T11:30:00Z'),
('alt-006','acc-006','SGD Daily Recon Pending',           'SGD APAC Hub daily reconciliation scheduled but not yet initiated.',                          'info',    true, '2026-05-23T10:00:00Z');

-- ── chart_data — dashboard KPIs ───────────────────────────────────────────────
INSERT INTO chart_data (key, data) VALUES
('dashboard_kpis', '{
  "totalRuns": 10,
  "activeRuns": 2,
  "avgMatchRate": 91.8,
  "openExceptions": 6,
  "criticalExceptions": 2,
  "pendingApprovals": 2,
  "suspenseItems": 4,
  "totalVarianceUSD": 1904000,
  "slaComplianceRate": 94.2,
  "runsCompletedToday": 1,
  "exceptionsResolvedToday": 47,
  "processingVolumeUSD": 12840000
}'::jsonb),

('match_rate_trend', '[
  {"date":"2026-04-24","rate":91.2},{"date":"2026-04-25","rate":92.8},
  {"date":"2026-04-28","rate":90.4},{"date":"2026-04-29","rate":93.1},
  {"date":"2026-04-30","rate":96.7},{"date":"2026-05-01","rate":94.5},
  {"date":"2026-05-02","rate":93.8},{"date":"2026-05-05","rate":92.1},
  {"date":"2026-05-06","rate":94.9},{"date":"2026-05-07","rate":95.3},
  {"date":"2026-05-08","rate":91.7},{"date":"2026-05-09","rate":93.4},
  {"date":"2026-05-12","rate":94.2},{"date":"2026-05-13","rate":92.6},
  {"date":"2026-05-14","rate":95.8},{"date":"2026-05-15","rate":97.1},
  {"date":"2026-05-16","rate":93.9},{"date":"2026-05-19","rate":94.8},
  {"date":"2026-05-20","rate":91.3},{"date":"2026-05-21","rate":96.2},
  {"date":"2026-05-22","rate":94.8},{"date":"2026-05-23","rate":91.8}
]'::jsonb),

('variance_trend', '[
  {"date":"2026-04-24","variance":840000},{"date":"2026-04-25","variance":620000},
  {"date":"2026-04-28","variance":1100000},{"date":"2026-04-29","variance":780000},
  {"date":"2026-04-30","variance":197800},{"date":"2026-05-01","variance":540000},
  {"date":"2026-05-02","variance":430000},{"date":"2026-05-05","variance":920000},
  {"date":"2026-05-06","variance":680000},{"date":"2026-05-07","variance":510000},
  {"date":"2026-05-08","variance":1240000},{"date":"2026-05-09","variance":890000},
  {"date":"2026-05-12","variance":720000},{"date":"2026-05-13","variance":650000},
  {"date":"2026-05-14","variance":480000},{"date":"2026-05-15","variance":310000},
  {"date":"2026-05-16","variance":870000},{"date":"2026-05-19","variance":521000},
  {"date":"2026-05-20","variance":1040000},{"date":"2026-05-21","variance":44200},
  {"date":"2026-05-22","variance":521000},{"date":"2026-05-23","variance":1904000}
]'::jsonb),

('exception_trend', '[
  {"date":"2026-04-24","open":18,"resolved":12},{"date":"2026-04-25","open":22,"resolved":8},
  {"date":"2026-04-28","open":31,"resolved":14},{"date":"2026-04-29","open":27,"resolved":19},
  {"date":"2026-04-30","open":48,"resolved":24},{"date":"2026-05-01","open":34,"resolved":31},
  {"date":"2026-05-02","open":29,"resolved":22},{"date":"2026-05-05","open":38,"resolved":17},
  {"date":"2026-05-06","open":44,"resolved":28},{"date":"2026-05-07","open":36,"resolved":32},
  {"date":"2026-05-08","open":52,"resolved":19},{"date":"2026-05-09","open":41,"resolved":35},
  {"date":"2026-05-12","open":33,"resolved":26},{"date":"2026-05-13","open":28,"resolved":24},
  {"date":"2026-05-14","open":31,"resolved":28},{"date":"2026-05-15","open":24,"resolved":33},
  {"date":"2026-05-16","open":37,"resolved":21},{"date":"2026-05-19","open":42,"resolved":38},
  {"date":"2026-05-20","open":29,"resolved":16},{"date":"2026-05-21","open":19,"resolved":14},
  {"date":"2026-05-22","open":55,"resolved":47},{"date":"2026-05-23","open":47,"resolved":47}
]'::jsonb),

('currency_exposure', '[
  {"currency":"USD","exposure":4821500,"percentage":38.2},
  {"currency":"EUR","exposure":2134800,"percentage":16.9},
  {"currency":"JPY","exposure":4900000,"percentage":38.8},
  {"currency":"HKD","exposure":891200,"percentage":7.1},
  {"currency":"GBP","exposure":312400,"percentage":2.5},
  {"currency":"CHF","exposure":312400,"percentage":2.5},
  {"currency":"SGD","exposure":1204500,"percentage":9.5}
]'::jsonb),

('sla_compliance_by_type', '[
  {"type":"standard","withinSLA":142,"breached":8,"rate":94.7},
  {"type":"nostro",  "withinSLA": 67,"breached":9,"rate":88.2},
  {"type":"batch",   "withinSLA": 34,"breached":2,"rate":94.4}
]'::jsonb),

('run_type_performance', '[
  {"type":"standard","avgMatchRate":95.2,"avgDuration":28,"totalRuns":6},
  {"type":"nostro",  "avgMatchRate":74.4,"avgDuration":52,"totalRuns":3},
  {"type":"batch",   "avgMatchRate":94.8,"avgDuration":134,"totalRuns":1}
]'::jsonb),

('financial_impact_by_category', '[
  {"category":"Amount Mismatch",   "amount":142500,"count":3,"currency":"USD"},
  {"category":"Missing Entry",     "amount":18750, "count":2,"currency":"USD"},
  {"category":"Unmatched SWIFT",   "amount":45200, "count":1,"currency":"EUR"},
  {"category":"Large Variance",    "amount":380000,"count":1,"currency":"JPY"},
  {"category":"Date Discrepancy",  "amount":28400, "count":1,"currency":"USD"},
  {"category":"Suspense Ageing",   "amount":52000, "count":1,"currency":"USD"}
]'::jsonb),

('analytics_match_rate_trend', '[
  {"date":"2026-04-24","matchRate":91.2,"exceptions":18,"runs":2},
  {"date":"2026-04-25","matchRate":92.8,"exceptions":22,"runs":2},
  {"date":"2026-04-28","matchRate":90.4,"exceptions":31,"runs":3},
  {"date":"2026-04-29","matchRate":93.1,"exceptions":27,"runs":2},
  {"date":"2026-04-30","matchRate":96.7,"exceptions":48,"runs":4},
  {"date":"2026-05-01","matchRate":94.5,"exceptions":34,"runs":2},
  {"date":"2026-05-05","matchRate":92.1,"exceptions":38,"runs":3},
  {"date":"2026-05-06","matchRate":94.9,"exceptions":44,"runs":3},
  {"date":"2026-05-07","matchRate":95.3,"exceptions":36,"runs":2},
  {"date":"2026-05-12","matchRate":94.2,"exceptions":33,"runs":2},
  {"date":"2026-05-13","matchRate":92.6,"exceptions":28,"runs":2},
  {"date":"2026-05-14","matchRate":95.8,"exceptions":31,"runs":2},
  {"date":"2026-05-15","matchRate":97.1,"exceptions":24,"runs":2},
  {"date":"2026-05-19","matchRate":94.8,"exceptions":42,"runs":3},
  {"date":"2026-05-20","matchRate":91.3,"exceptions":29,"runs":2},
  {"date":"2026-05-21","matchRate":96.2,"exceptions":19,"runs":2},
  {"date":"2026-05-22","matchRate":94.8,"exceptions":55,"runs":4},
  {"date":"2026-05-23","matchRate":91.8,"exceptions":47,"runs":3}
]'::jsonb),

('exception_severity_distribution', '[
  {"severity":"critical","count":2,"percentage":25.0},
  {"severity":"high",    "count":3,"percentage":37.5},
  {"severity":"medium",  "count":2,"percentage":25.0},
  {"severity":"low",     "count":1,"percentage":12.5}
]'::jsonb),

('nostro_match_rate_trend', '[
  {"date":"2026-05-10","rate":81.2,"breaks":18},
  {"date":"2026-05-11","rate":79.8,"breaks":22},
  {"date":"2026-05-12","rate":82.4,"breaks":16},
  {"date":"2026-05-13","rate":78.9,"breaks":24},
  {"date":"2026-05-14","rate":83.1,"breaks":14},
  {"date":"2026-05-15","rate":85.7,"breaks":11},
  {"date":"2026-05-16","rate":80.3,"breaks":19},
  {"date":"2026-05-19","rate":82.9,"breaks":15},
  {"date":"2026-05-20","rate":77.4,"breaks":26},
  {"date":"2026-05-21","rate":86.2,"breaks":10},
  {"date":"2026-05-22","rate":77.4,"breaks":28},
  {"date":"2026-05-23","rate":79.1,"breaks":23}
]'::jsonb),

('approval_decision_time', '[
  {"type":"write_off",   "avgHours":4.2,"count":5},
  {"type":"adjustment",  "avgHours":2.8,"count":3},
  {"type":"manual_match","avgHours":1.4,"count":2},
  {"type":"escalate",    "avgHours":0.5,"count":1},
  {"type":"reverse",     "avgHours":6.1,"count":1}
]'::jsonb),

('workflow_trigger_breakdown', '[
  {"trigger":"exception_action","count":130,"percentage":47.8},
  {"trigger":"threshold_breach","count": 12,"percentage": 4.4},
  {"trigger":"sla_breach",      "count": 29,"percentage":10.7},
  {"trigger":"scheduled",       "count":156,"percentage":57.4},
  {"trigger":"report_generated","count":  8,"percentage": 2.9}
]'::jsonb);
