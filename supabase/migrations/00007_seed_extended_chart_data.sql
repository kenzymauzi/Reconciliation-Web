
-- approval charts
INSERT INTO chart_data (key, data) VALUES
('approval_decision_time_by_type','[
  {"type":"Write-Off","avgDays":2.1,"count":5},
  {"type":"Manual Match","avgDays":0.8,"count":2},
  {"type":"Adjustment","avgDays":1.4,"count":3},
  {"type":"Escalation","avgDays":0.2,"count":1}
]'::jsonb),
('approval_outcome_trend','[
  {"date":"May 17","approved":4,"rejected":1,"delegated":0},
  {"date":"May 18","approved":7,"rejected":2,"delegated":1},
  {"date":"May 19","approved":3,"rejected":0,"delegated":0},
  {"date":"May 20","approved":8,"rejected":3,"delegated":1},
  {"date":"May 21","approved":5,"rejected":1,"delegated":0},
  {"date":"May 22","approved":6,"rejected":2,"delegated":0},
  {"date":"May 23","approved":2,"rejected":0,"delegated":0}
]'::jsonb),
('approval_value_by_type','[
  {"type":"Write-Off","value":142523,"currency":"USD"},
  {"type":"Manual Match","value":18750,"currency":"USD"},
  {"type":"Adjustment","value":28423,"currency":"USD"},
  {"type":"Escalation","value":380000,"currency":"JPY"}
]'::jsonb),
-- workflow charts
('workflow_execution_feed','[
  {"id":"wfe-001","workflowId":"wf-001","triggerEvent":"exception_action","status":"completed","startedAt":"2026-05-23T09:00:00Z","completedAt":"2026-05-23T09:30:00Z","triggeredBy":"Bob Martinez"},
  {"id":"wfe-002","workflowId":"wf-002","triggerEvent":"exception_action","status":"completed","startedAt":"2026-05-23T08:30:00Z","completedAt":"2026-05-23T08:45:00Z","triggeredBy":"Dan Okafor"},
  {"id":"wfe-003","workflowId":"wf-003","triggerEvent":"threshold_breach","status":"completed","startedAt":"2026-05-22T11:30:00Z","completedAt":"2026-05-22T12:00:00Z","triggeredBy":"Eva Kowalski"},
  {"id":"wfe-004","workflowId":"wf-005","triggerEvent":"scheduled","status":"completed","startedAt":"2026-05-23T06:00:00Z","completedAt":"2026-05-23T06:05:00Z","triggeredBy":"System"}
]'::jsonb),
('workflow_resolution_trend','[
  {"date":"May 17","resolved":8,"pending":12,"escalated":2},
  {"date":"May 18","resolved":14,"pending":9,"escalated":1},
  {"date":"May 19","resolved":11,"pending":7,"escalated":3},
  {"date":"May 20","resolved":19,"pending":15,"escalated":2},
  {"date":"May 21","resolved":7,"pending":5,"escalated":0},
  {"date":"May 22","resolved":16,"pending":11,"escalated":4},
  {"date":"May 23","resolved":5,"pending":8,"escalated":1}
]'::jsonb),
('workflow_approval_volume','[
  {"week":"Apr W4","approved":18,"rejected":3},
  {"week":"May W1","approved":24,"rejected":5},
  {"week":"May W2","approved":21,"rejected":4},
  {"week":"May W3","approved":31,"rejected":6},
  {"week":"May W4","approved":14,"rejected":2}
]'::jsonb),
('workflow_stage_timing','[
  {"stage":"Submission","avgHours":0.1},
  {"stage":"Initial Review","avgHours":1.8},
  {"stage":"Manager Approval","avgHours":3.4},
  {"stage":"Final Signoff","avgHours":2.1},
  {"stage":"Completion","avgHours":0.2}
]'::jsonb),
('workflow_inbox_items','[
  {"id":"wi-001","type":"approval","workflowId":"wf-002","title":"Manual match for REF-2026-00424","amount":18750.25,"currency":"USD","dueIn":"2h","priority":"high","requestedBy":"Dan Okafor"},
  {"id":"wi-002","type":"approval","workflowId":"wf-001","title":"Adjustment — batch date shift","amount":28400,"currency":"USD","dueIn":"1d","priority":"medium","requestedBy":"Carol Singh"},
  {"id":"wi-003","type":"review","workflowId":"wf-004","title":"SLA extension — HKD run","amount":0,"currency":"HKD","dueIn":"4h","priority":"high","requestedBy":"Dan Okafor"}
]'::jsonb),
-- analytics charts
('exception_lifecycle_30d','[
  {"date":"Apr 24","created":18,"resolved":12,"escalated":2},
  {"date":"Apr 28","created":31,"resolved":14,"escalated":3},
  {"date":"May 02","created":29,"resolved":22,"escalated":1},
  {"date":"May 07","created":36,"resolved":32,"escalated":2},
  {"date":"May 12","created":33,"resolved":26,"escalated":4},
  {"date":"May 17","created":42,"resolved":38,"escalated":3},
  {"date":"May 22","created":55,"resolved":47,"escalated":5}
]'::jsonb),
('run_duration_scatter','[
  {"name":"Daily USD","duration":47,"matchRate":97.4,"type":"standard"},
  {"name":"EUR SWIFT","duration":62,"matchRate":89.2,"type":"standard"},
  {"name":"GBP Treasury","duration":22,"matchRate":99.1,"type":"standard"},
  {"name":"JPY Correspondent","duration":45,"matchRate":71.3,"type":"nostro"},
  {"name":"Multi-CCY Batch","duration":134,"matchRate":94.8,"type":"batch"},
  {"name":"USD Wire","duration":31,"matchRate":98.2,"type":"standard"},
  {"name":"EUR EOM","duration":102,"matchRate":96.7,"type":"standard"}
]'::jsonb),
('process_stage_timing','[
  {"stage":"Ingestion","avgMinutes":4.2,"p95Minutes":8.1},
  {"stage":"Validation","avgMinutes":2.8,"p95Minutes":5.4},
  {"stage":"Matching","avgMinutes":18.5,"p95Minutes":34.2},
  {"stage":"Finalization","avgMinutes":6.3,"p95Minutes":12.7}
]'::jsonb),
-- financial impact
('run_financial_breakdown','[
  {"id":"run-001","name":"Daily USD Ledger vs Nostro","matchRate":97.4,"variance":142500,"currency":"USD","status":"completed"},
  {"id":"run-002","name":"EUR SWIFT Reconciliation","matchRate":89.2,"variance":87200,"currency":"EUR","status":"running"},
  {"id":"run-003","name":"GBP Treasury Positions","matchRate":99.1,"variance":12400,"currency":"GBP","status":"completed"},
  {"id":"run-004","name":"JPY Correspondent Banking","matchRate":71.3,"variance":380000,"currency":"JPY","status":"failed"},
  {"id":"run-006","name":"Multi-Currency Batch","matchRate":94.8,"variance":521000,"currency":"USD","status":"completed"},
  {"id":"run-009","name":"EUR EOM Closing","matchRate":96.7,"variance":197800,"currency":"EUR","status":"completed"}
]'::jsonb),
('daily_variance_with_exceptions','[
  {"date":"May 17","variance":142000,"exceptions":8},
  {"date":"May 18","variance":215000,"exceptions":14},
  {"date":"May 19","variance":67000,"exceptions":11},
  {"date":"May 20","variance":310000,"exceptions":19},
  {"date":"May 21","variance":44200,"exceptions":7},
  {"date":"May 22","variance":521000,"exceptions":31},
  {"date":"May 23","variance":1904000,"exceptions":47}
]'::jsonb),
('cumulative_impact_data','[
  {"date":"May 17","cumulative":142000},
  {"date":"May 18","cumulative":357000},
  {"date":"May 19","cumulative":424000},
  {"date":"May 20","cumulative":734000},
  {"date":"May 21","cumulative":778200},
  {"date":"May 22","cumulative":1299200},
  {"date":"May 23","cumulative":3203200}
]'::jsonb),
('top_exposure_exceptions','[
  {"id":"exc-004","title":"Large JPY Variance","amount":380000,"currency":"JPY","severity":"critical","run":"JPY Correspondent Banking"},
  {"id":"exc-006","title":"Suspense Ageing > 30 Days","amount":52000,"currency":"USD","severity":"medium","run":"Daily USD Ledger vs Nostro"},
  {"id":"exc-003","title":"Unmatched SWIFT","amount":45200,"currency":"EUR","severity":"high","run":"EUR SWIFT Reconciliation"},
  {"id":"exc-005","title":"Date Discrepancy Batch","amount":28400,"currency":"USD","severity":"medium","run":"Multi-Currency Batch"},
  {"id":"exc-001","title":"Amount Mismatch","amount":142500,"currency":"USD","severity":"high","run":"Daily USD Ledger vs Nostro"}
]'::jsonb),
('write_off_activity','[
  {"date":"May 19","amount":1200,"count":2},
  {"date":"May 20","amount":4500,"count":3},
  {"date":"May 21","amount":890,"count":1},
  {"date":"May 22","amount":23400,"count":1},
  {"date":"May 23","amount":150,"count":1}
]'::jsonb),
('variance_by_currency_pair','[
  {"pair":"USD/EUR","variance":142500,"direction":"unfavorable"},
  {"pair":"JPY/USD","variance":380000,"direction":"unfavorable"},
  {"pair":"EUR/GBP","variance":45200,"direction":"unfavorable"},
  {"pair":"CHF/USD","variance":44200,"direction":"favorable"},
  {"pair":"HKD/USD","variance":612000,"direction":"unfavorable"}
]'::jsonb),
-- nostro analytics charts
('analytics_kpi_history','[
  {"month":"Dec","matchRate":93.1,"exceptions":84,"variance":1240000,"runsCompleted":18},
  {"month":"Jan","matchRate":94.2,"exceptions":72,"variance":980000,"runsCompleted":22},
  {"month":"Feb","matchRate":92.8,"exceptions":91,"variance":1540000,"runsCompleted":19},
  {"month":"Mar","matchRate":95.4,"exceptions":63,"variance":820000,"runsCompleted":24},
  {"month":"Apr","matchRate":94.1,"exceptions":78,"variance":1120000,"runsCompleted":21},
  {"month":"May","matchRate":91.8,"exceptions":47,"variance":1904000,"runsCompleted":10}
]'::jsonb),
('analytics_currency_perf','[
  {"currency":"USD","matchRate":97.4,"exceptions":25,"variance":142500,"totalTx":1842,"sla":"met"},
  {"currency":"EUR","matchRate":89.2,"exceptions":41,"variance":87200,"totalTx":743,"sla":"breached"},
  {"currency":"GBP","matchRate":99.1,"exceptions":2,"variance":12400,"totalTx":412,"sla":"met"},
  {"currency":"JPY","matchRate":71.3,"exceptions":52,"variance":380000,"totalTx":289,"sla":"breached"},
  {"currency":"CHF","matchRate":85.6,"exceptions":14,"variance":44200,"totalTx":178,"sla":"at-risk"},
  {"currency":"SGD","matchRate":100,"exceptions":0,"variance":0,"totalTx":0,"sla":"met"},
  {"currency":"HKD","matchRate":77.4,"exceptions":67,"variance":612000,"totalTx":556,"sla":"breached"}
]'::jsonb),
('analytics_counterparty_detail','[
  {"counterparty":"Deutsche Bank","totalTx":1842,"matchRate":97.4,"exceptions":23,"exposure":4821500,"currency":"USD","relationship":"Tier 1"},
  {"counterparty":"BNP Paribas","totalTx":743,"matchRate":89.2,"exceptions":41,"exposure":2134800,"currency":"EUR","relationship":"Tier 1"},
  {"counterparty":"Barclays","totalTx":412,"matchRate":99.1,"exceptions":2,"exposure":891200,"currency":"GBP","relationship":"Tier 2"},
  {"counterparty":"MUFG","totalTx":289,"matchRate":71.3,"exceptions":52,"exposure":4900000,"currency":"JPY","relationship":"Tier 1"},
  {"counterparty":"HSBC HK","totalTx":556,"matchRate":77.4,"exceptions":67,"exposure":8912000,"currency":"HKD","relationship":"Tier 1"}
]'::jsonb),
('analytics_sla_history_8w','[
  {"week":"Apr W1","met":88,"breached":3,"atRisk":5},
  {"week":"Apr W2","met":91,"breached":2,"atRisk":4},
  {"week":"Apr W3","met":86,"breached":4,"atRisk":6},
  {"week":"Apr W4","met":93,"breached":2,"atRisk":3},
  {"week":"May W1","met":89,"breached":3,"atRisk":5},
  {"week":"May W2","met":94,"breached":1,"atRisk":3},
  {"week":"May W3","met":92,"breached":2,"atRisk":4},
  {"week":"May W4","met":88,"breached":4,"atRisk":6}
]'::jsonb),
-- nostro control tower
('nostro_sla_trend_8w','[
  {"week":"Apr W1","met":82,"breached":8},
  {"week":"Apr W2","met":85,"breached":6},
  {"week":"Apr W3","met":79,"breached":10},
  {"week":"Apr W4","met":88,"breached":5},
  {"week":"May W1","met":83,"breached":7},
  {"week":"May W2","met":91,"breached":4},
  {"week":"May W3","met":87,"breached":6},
  {"week":"May W4","met":80,"breached":9}
]'::jsonb),
('nostro_breaks_by_account','[
  {"account":"HKD Hong Kong Branch","breaks":12,"currency":"HKD"},
  {"account":"JPY Correspondent","breaks":8,"currency":"JPY"},
  {"account":"EUR SWIFT Nostro","breaks":3,"currency":"EUR"},
  {"account":"CHF FX Settlement","breaks":2,"currency":"CHF"},
  {"account":"USD Correspondent","breaks":0,"currency":"USD"},
  {"account":"GBP Treasury","breaks":0,"currency":"GBP"},
  {"account":"SGD APAC Hub","breaks":0,"currency":"SGD"}
]'::jsonb),
('nostro_intraday_swift','[
  {"hour":"06:00","messages":12},{"hour":"07:00","messages":28},{"hour":"08:00","messages":45},
  {"hour":"09:00","messages":62},{"hour":"10:00","messages":54},{"hour":"11:00","messages":41},
  {"hour":"12:00","messages":33},{"hour":"13:00","messages":38},{"hour":"14:00","messages":52},
  {"hour":"15:00","messages":47},{"hour":"16:00","messages":31},{"hour":"17:00","messages":19}
]'::jsonb),
-- team resolution history (used by TeamPerformancePage)
('team_resolution_history','[
  {"userId":"u2","days":[
    {"date":"May 17","resolved":9,"pending":5},{"date":"May 18","resolved":14,"pending":3},
    {"date":"May 19","resolved":8,"pending":6},{"date":"May 20","resolved":17,"pending":4},
    {"date":"May 21","resolved":6,"pending":2},{"date":"May 22","resolved":12,"pending":5},
    {"date":"May 23","resolved":5,"pending":3}
  ]},
  {"userId":"u4","days":[
    {"date":"May 17","resolved":5,"pending":8},{"date":"May 18","resolved":9,"pending":6},
    {"date":"May 19","resolved":7,"pending":7},{"date":"May 20","resolved":11,"pending":5},
    {"date":"May 21","resolved":4,"pending":3},{"date":"May 22","resolved":9,"pending":8},
    {"date":"May 23","resolved":3,"pending":5}
  ]},
  {"userId":"u7","days":[
    {"date":"May 17","resolved":11,"pending":3},{"date":"May 18","resolved":16,"pending":2},
    {"date":"May 19","resolved":9,"pending":4},{"date":"May 20","resolved":19,"pending":3},
    {"date":"May 21","resolved":8,"pending":1},{"date":"May 22","resolved":14,"pending":4},
    {"date":"May 23","resolved":6,"pending":2}
  ]}
]'::jsonb),
-- nostro audit extended (used by NostroAuditPage)
('nostro_audit_risk_areas','[
  {"area":"SWIFT Message Handling","score":72,"trend":"improving","issues":3},
  {"area":"Nostro Reconciliation","score":65,"trend":"declining","issues":8},
  {"area":"Exception Management","score":81,"trend":"stable","issues":2},
  {"area":"SLA Compliance","score":78,"trend":"improving","issues":4},
  {"area":"Data Integrity","score":88,"trend":"stable","issues":1},
  {"area":"Access Controls","score":95,"trend":"stable","issues":0}
]'::jsonb),
('nostro_audit_volume_7d','[
  {"date":"May 17","total":24,"critical":1,"warning":3,"info":20},
  {"date":"May 18","total":31,"critical":2,"warning":5,"info":24},
  {"date":"May 19","total":18,"critical":0,"warning":2,"info":16},
  {"date":"May 20","total":42,"critical":3,"warning":8,"info":31},
  {"date":"May 21","total":15,"critical":0,"warning":2,"info":13},
  {"date":"May 22","total":38,"critical":2,"warning":6,"info":30},
  {"date":"May 23","total":12,"critical":1,"warning":1,"info":10}
]'::jsonb),
('nostro_audit_top_users','[
  {"userId":"u2","name":"Bob Martinez","events":48,"criticalEvents":2},
  {"userId":"u4","name":"Dan Okafor","events":41,"criticalEvents":3},
  {"userId":"u1","name":"Alice Chen","events":38,"criticalEvents":1},
  {"userId":"u5","name":"Eva Kowalski","events":29,"criticalEvents":2},
  {"userId":"u7","name":"Grace Thompson","events":24,"criticalEvents":0}
]'::jsonb),
('nostro_audit_compliance_controls','[
  {"id":"cc-001","framework":"SOX","control":"Segregation of Duties","status":"pass","lastChecked":"2026-05-23","score":94},
  {"id":"cc-002","framework":"Basel III","control":"Counterparty Risk Monitoring","status":"warn","lastChecked":"2026-05-22","score":76},
  {"id":"cc-003","framework":"SWIFT","control":"Message Authentication","status":"pass","lastChecked":"2026-05-23","score":99},
  {"id":"cc-004","framework":"Internal","control":"Daily Reconciliation Completion","status":"warn","lastChecked":"2026-05-23","score":82},
  {"id":"cc-005","framework":"SOX","control":"Exception Approval Trail","status":"pass","lastChecked":"2026-05-22","score":91},
  {"id":"cc-006","framework":"Internal","control":"SLA Breach Escalation","status":"fail","lastChecked":"2026-05-21","score":58}
]'::jsonb);
