
INSERT INTO workflow_templates (id,name,description,trigger_type,stages,approvers,active,usage_count,created_at,last_triggered) VALUES
('wf-001','Write-Off Approval',         'Two-stage approval for write-off requests up to $10K',            'exception_action', 2, ARRAY['Carol Singh','Alice Chen'],  true,  47,'2026-01-15T00:00:00Z','2026-05-23T09:00:00Z'),
('wf-002','Manual Match Review',        'Single-stage review for manual match requests',                   'exception_action', 1, ARRAY['Carol Singh'],               true,  83,'2026-01-15T00:00:00Z','2026-05-23T08:30:00Z'),
('wf-003','Large Variance Escalation',  'Immediate escalation workflow for variances > $100K',             'threshold_breach', 3, ARRAY['Eva Kowalski','Alice Chen','Board'], true, 12,'2026-02-01T00:00:00Z','2026-05-22T11:30:00Z'),
('wf-004','SLA Extension Request',      'Process for requesting SLA deadline extensions',                  'sla_breach',       2, ARRAY['Eva Kowalski'],              true,  29,'2026-02-10T00:00:00Z','2026-05-21T14:00:00Z'),
('wf-005','Auto-Close Low Risk',        'Automatic closure of low-risk exceptions after 48h inactivity',  'scheduled',        1, ARRAY[]::text[],                    true, 156,'2026-01-20T00:00:00Z','2026-05-23T06:00:00Z'),
('wf-006','Regulatory Report Approval', 'Compliance sign-off for regulatory submissions',                  'report_generated', 4, ARRAY['Alice Chen','Frank Nguyen','Carol Singh','Eva Kowalski'], false, 8,'2026-03-01T00:00:00Z',NULL);

INSERT INTO connection_profiles (id,name,type,host,port,username,active,last_tested_at,last_test_success,last_sync,created_at) VALUES
('con-001','Core Banking SFTP',    'sftp',    'sftp.corebank.internal',     22,  'recon_svc',  true, '2026-05-23T05:55:00Z',true, '2026-05-23T06:00:00Z','2026-01-10T00:00:00Z'),
('con-002','SWIFT Alliance',       'swift',   'swift.gateway.internal',     NULL, NULL,        true, '2026-05-23T06:00:00Z',true, '2026-05-23T06:05:00Z','2026-01-10T00:00:00Z'),
('con-003','ERP Finance API',      'api',     'https://erp.acme.com/api/v2',NULL,'api_key',   true, '2026-05-22T18:00:00Z',true, '2026-05-23T05:30:00Z','2026-01-15T00:00:00Z'),
('con-004','Bloomberg Feed S3',    's3',      'recon-bloomberg-feeds',       NULL,NULL,        true, '2026-05-23T04:00:00Z',true, '2026-05-23T04:30:00Z','2026-02-01T00:00:00Z'),
('con-005','Treasury TMS DB',      'database','tms-prod.acme.internal',      5432,'recon_ro', true, '2026-05-22T12:00:00Z',false,'2026-05-22T11:00:00Z','2026-02-15T00:00:00Z'),
('con-006','Nostro Email Alerts',  'email',   'smtp.acme.com',               587,'recon_mail', true,  NULL,NULL,NULL,'2026-03-01T00:00:00Z'),
('con-007','APAC SFTP Gateway',    'sftp',    'sftp.apac.acme.com',          22, 'apac_svc',  false,'2026-05-10T00:00:00Z',false,'2026-05-10T00:00:00Z','2026-03-15T00:00:00Z');

INSERT INTO batch_schedules (id,name,cron,source_a,source_b,active,status,frequency,match_rate,last_run,next_run) VALUES
('sch-001','Daily USD Recon',       '0 6 * * 1-5',   'Core Banking Ledger',   'Nostro Account MT940',  true, 'active','Daily (Weekdays)', 97.4,'2026-05-23T06:00:00Z','2026-05-26T06:00:00Z'),
('sch-002','EUR SWIFT Daily',       '30 8 * * 1-5',  'ERP Finance Module',    'SWIFT MT940 Feed',      true, 'active','Daily (Weekdays)', 89.2,'2026-05-23T08:30:00Z','2026-05-26T08:30:00Z'),
('sch-003','Weekly Multi-Currency', '0 6 * * 1',     'Core Banking Ledger',   'Multiple Nostro Feeds', true, 'active','Weekly (Monday)', 94.8,'2026-05-19T06:00:00Z','2026-05-26T06:00:00Z'),
('sch-004','GBP Treasury Positions','0 14 * * 1-5',  'Treasury Management',   'Bloomberg Nostro Feed', true, 'active','Daily (Weekdays)', 99.1,'2026-05-22T14:00:00Z','2026-05-23T14:00:00Z'),
('sch-005','CHF FX Settlement',     '30 11 * * *',   'FX Trading System',     'Correspondent Bank',    false,'paused', 'Daily',            85.6,'2026-05-21T11:30:00Z','2026-05-24T11:30:00Z'),
('sch-006','Month-End EUR Closing', '0 18 28-31 * *','ERP Finance Module',    'ECB Nostro',            true, 'active','Monthly EOM',      96.7,'2026-04-30T18:00:00Z','2026-05-31T18:00:00Z'),
('sch-007','HKD Hong Kong Daily',   '0 7 * * 1-5',   'HK Branch Core Ledger', 'HSBC Nostro HK',        true, 'active','Daily (Weekdays)', 77.4,'2026-05-23T07:00:00Z','2026-05-26T07:00:00Z');

INSERT INTO audit_events (id,timestamp,user_id,user_name,action,resource,resource_id,severity,details,ip,entity_type,entity_id) VALUES
('aud-001','2026-05-23T09:30:00Z','u3','Carol Singh',   'APPROVE_ACTION',     'exception_action','act-001','info',    'Approved adjustment for bank charge',   '10.0.1.42','exception_action','act-001'),
('aud-002','2026-05-23T09:00:00Z','u2','Bob Martinez',  'REQUEST_ACTION',     'exception_action','act-002','info',    'Requested manual match for tx-004',     '10.0.1.55','exception_action','act-002'),
('aud-003','2026-05-23T08:47:00Z','u2','Bob Martinez',  'ASSIGN_EXCEPTION',   'exception',       'exc-003','info',    'Self-assigned unmatched SWIFT exception','10.0.1.55','exception',       'exc-003'),
('aud-004','2026-05-22T12:00:00Z','u1','Alice Chen',    'APPROVE_ESCALATION', 'exception_action','act-003','warning', 'Approved escalation for JPY variance',  '10.0.1.10','exception_action','act-003'),
('aud-005','2026-05-22T11:30:00Z','u5','Eva Kowalski',  'ESCALATE_EXCEPTION', 'exception',       'exc-004','critical','Escalated critical JPY variance',       '10.0.1.73','exception',       'exc-004'),
('aud-006','2026-05-23T06:00:00Z','u1','Alice Chen',    'START_RUN',          'recon_run',       'run-001','info',    'Initiated daily USD reconciliation run','10.0.1.10','recon_run',        'run-001'),
('aud-007','2026-05-23T06:47:00Z','u1','Alice Chen',    'COMPLETE_RUN',       'recon_run',       'run-001','info',    'Run completed — 97.4% match rate',      '10.0.1.10','recon_run',        'run-001'),
('aud-008','2026-05-23T08:30:00Z','u2','Bob Martinez',  'START_RUN',          'recon_run',       'run-002','info',    'Initiated EUR SWIFT reconciliation',    '10.0.1.55','recon_run',        'run-002'),
('aud-009','2026-05-22T09:30:00Z','u4','Dan Okafor',    'VIEW_EXCEPTION',     'exception',       'exc-004','info',    'Viewed critical JPY exception detail',  '10.0.1.88','exception',        'exc-004'),
('aud-010','2026-05-21T14:22:00Z','u6','Frank Nguyen',  'EXPORT_REPORT',      'report',          NULL,     'info',    'Exported audit log CSV — 30d',          '10.0.2.14','report',            NULL),
('aud-011','2026-05-23T10:05:00Z','u7','Grace Thompson','UPDATE_EXCEPTION',   'exception',       'exc-007','info',    'Updated EOM rounding exception status', '10.0.1.92','exception',        'exc-007'),
('aud-012','2026-05-23T07:58:00Z','u4','Dan Okafor',    'LOGIN',              'auth',            NULL,     'info',    'Successful login from 10.0.1.88',       '10.0.1.88','auth',              NULL);

INSERT INTO webhooks (id,name,url,events,active,auth_type,last_triggered,success_count,failure_count,created_at) VALUES
('wh-001','Slack Alerts',       'https://hooks.slack.com/services/T00/B00/XXX',ARRAY['exception.critical','run.failed'],              true, 'bearer','2026-05-22T11:30:00Z',142,3,'2026-01-20T00:00:00Z'),
('wh-002','PagerDuty',          'https://events.pagerduty.com/v2/enqueue',     ARRAY['exception.critical'],                           true, 'bearer','2026-05-22T11:30:00Z', 28,1,'2026-02-01T00:00:00Z'),
('wh-003','ServiceNow ITSM',    'https://acme.service-now.com/api/now/table/incident',ARRAY['run.failed','exception.escalated'],     true, 'bearer','2026-05-22T12:00:00Z', 67,5,'2026-02-15T00:00:00Z'),
('wh-004','Treasury Dashboard', 'https://treasury.acme.com/webhooks/recon',   ARRAY['run.completed','exception.resolved'],           true, 'hmac',  '2026-05-23T06:47:00Z',389,2,'2026-03-01T00:00:00Z'),
('wh-005','Audit Log Export',   'https://audit.acme.com/api/events',           ARRAY['run.completed','exception.created','exception.resolved','action.approved'],false,'hmac',NULL,0,0,'2026-04-01T00:00:00Z');

INSERT INTO team_members (id,name,role,email,department,open_exceptions,resolved_today,avg_resolution_hours,active) VALUES
('tm-001','Alice Chen',    'admin',      'alice.chen@acme.com',   'Finance Ops',    2,  5, 4.2,true),
('tm-002','Bob Martinez',  'analyst',    'bob.martinez@acme.com', 'Reconciliation', 8, 12, 3.8,true),
('tm-003','Carol Singh',   'approver',   'carol.singh@acme.com',  'Finance Ops',    3,  7, 6.1,true),
('tm-004','Dan Okafor',    'analyst',    'dan.okafor@acme.com',   'Nostro Ops',    11,  9, 5.5,true),
('tm-005','Eva Kowalski',  'supervisor', 'eva.kowalski@acme.com', 'Finance Ops',    5,  4, 8.3,true),
('tm-006','Frank Nguyen',  'viewer',     'frank.nguyen@acme.com', 'Audit',          0,  0, 0.0,true),
('tm-007','Grace Thompson','analyst',    'grace.t@acme.com',      'Reconciliation', 6, 14, 2.9,true),
('tm-008','Henry Liu',     'analyst',    'henry.liu@acme.com',    'Nostro Ops',     0,  0, 0.0,false);
