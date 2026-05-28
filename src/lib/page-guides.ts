/**
 * Page-level first-time user guide content.
 * Each key maps to a PageShell `guideKey` prop.
 */

export interface PageGuideConfig {
  /** Short title shown in the banner heading */
  heading: string;
  /** One-sentence summary of what the page does */
  summary: string;
  /** 3–5 actionable tips / navigation hints */
  tips: string[];
  /** Optional "go here next" hint */
  nextLabel?: string;
  nextPath?: string;
}

const guides: Record<string, PageGuideConfig> = {

  // ── Core ────────────────────────────────────────────────────────────────────

  dashboard: {
    heading: 'Welcome to your Dashboard',
    summary: 'Your real-time command centre — see match rates, open exceptions, and run health at a glance.',
    tips: [
      'The four KPI cards at the top show today\'s run count, average match rate, open exceptions, and suspense items.',
      'The chart area below tracks match-rate trends and exception volumes over the last 30 days.',
      'Use the sidebar on the left to navigate to any section — hover over icons when the sidebar is collapsed.',
      'Click "New Run" in the sidebar or top-right to start a reconciliation immediately.',
    ],
    nextLabel: 'Start a reconciliation run',
    nextPath: '/runs/new',
  },

  // ── Runs ────────────────────────────────────────────────────────────────────

  runs: {
    heading: 'Reconciliation Runs',
    summary: 'View, monitor, and manage every reconciliation run — past and present.',
    tips: [
      'Each row shows a run\'s status, match rate, exception count, and source profiles used.',
      'Click a run name to open the Run Detail page with line-by-line transaction results.',
      'Use the status filter (top-right) to narrow to Running, Completed, or Failed runs.',
      'Click "New Run" to configure and launch a fresh reconciliation.',
    ],
    nextLabel: 'Launch a new run',
    nextPath: '/runs/new',
  },

  new_run: {
    heading: 'New Reconciliation Run — 5-Step Wizard',
    summary: 'Configure two data sources, map columns, set matching strategy, and launch a run.',
    tips: [
      'Step 1 — Pick a Reference (ledger) source and an Amount (bank/statement) source from your registered profiles.',
      'Step 2 — Set date ranges or SQL filters to scope the data pulled from each source.',
      'Step 3 — Map columns: link transaction ID, amount, date, and currency fields from both sides.',
      'Step 4 — Choose a matching strategy: Exact, Fuzzy, or Tolerance-based.',
      'Step 5 — Review the full summary, then click Launch Run to submit.',
    ],
    nextLabel: 'View all runs',
    nextPath: '/runs',
  },

  run_detail: {
    heading: 'Run Detail',
    summary: 'Drill into every matched, unmatched, and exception transaction in this run.',
    tips: [
      'Tabs at the top split results into Matched, Unmatched, and Exceptions.',
      'Click any transaction row to see its full detail and source data side-by-side.',
      'Use the search bar to find a specific reference, amount, or counterparty.',
      'Raise an exception action directly from an unmatched item using the "Action" button.',
    ],
  },

  pipeline: {
    heading: 'Pipeline Tracker',
    summary: 'Follow a reconciliation run step-by-step through ingestion, matching, and completion.',
    tips: [
      'Each node in the pipeline graph represents a processing stage.',
      'Green = completed, amber = in-progress, red = failed — hover a node for timing details.',
      'Failed stages show error messages inline — use this to diagnose data-quality issues.',
      'Use the breadcrumb at the top to return to the Run Detail page.',
    ],
  },

  batch_runs: {
    heading: 'Batch Runs & Schedules',
    summary: 'Schedule recurring reconciliation jobs and monitor their execution queue.',
    tips: [
      'The Overview tab shows KPIs, the run queue, and execution charts for all scheduled jobs.',
      'The Schedules tab lists all configured schedules — toggle active/paused with the switch on each row.',
      'Click "New Schedule" to create a CRON-based recurring run for any two source profiles.',
      'The History tab lets you search and filter all past scheduled executions.',
    ],
    nextLabel: 'Create a schedule',
    nextPath: '/batch-runs',
  },

  // ── Exceptions ──────────────────────────────────────────────────────────────

  exception_dashboard: {
    heading: 'Exception Dashboard',
    summary: 'High-level view of all open exceptions — ageing, financial exposure, and assignment status.',
    tips: [
      'The KPI row shows total open exceptions, high-priority items, total exposure, and SLA breach risk.',
      'The ageing chart shows how long exceptions have been open — items > 5 days need urgent attention.',
      'Use the Priority and Status filters to focus on what needs action today.',
      'Click any exception row to open the detail view and raise a resolution action.',
    ],
    nextLabel: 'View all exceptions',
    nextPath: '/exceptions',
  },

  exceptions: {
    heading: 'Exception Workflow',
    summary: 'Manage every unmatched item — assign, investigate, escalate, or resolve.',
    tips: [
      'Each exception card shows the amount, currency, ageing, and current assignee.',
      'Use the top filters to sort by status (Open / In Review / Escalated / Resolved).',
      'Click an exception to see its full transaction detail and history timeline.',
      'Use "Bulk Action" (checkbox + action bar) to reassign or escalate multiple items at once.',
    ],
  },

  exception_detail: {
    heading: 'Exception Detail',
    summary: 'Full context on a single unmatched item — source data, history, and resolution actions.',
    tips: [
      'The left panel shows the reference (ledger) side; the right panel shows the amount (bank) side.',
      'The Timeline section below tracks every status change, comment, and action taken.',
      'Click "Raise Action" to submit a write-off, manual match, adjustment, or escalation request.',
      'Once an action is approved through the workflow, the exception will auto-close.',
    ],
  },

  exception_actions: {
    heading: 'Exception Actions',
    summary: 'Track all submitted resolution actions — write-offs, adjustments, manual matches, and escalations.',
    tips: [
      'Each row shows who raised the action, the amount involved, and current approval status.',
      'Filter by action type (Write-off, Adjustment, Manual Match, Escalate) using the top dropdowns.',
      'Pending actions awaiting your approval are highlighted — click to review and approve or reject.',
      'Completed actions are read-only and form part of the regulatory audit trail.',
    ],
  },

  approvals: {
    heading: 'Approvals Inbox',
    summary: 'Review and action all pending exception resolutions requiring your sign-off.',
    tips: [
      'Items assigned to you are listed first — each shows the exception amount, type, and requester.',
      'Click "Approve" or "Reject" directly in the list, or click the row for full detail before deciding.',
      'Multi-stage workflows (e.g. 2-step approval) show which stage you are in.',
      'All decisions are timestamped and stored in the Audit Log automatically.',
    ],
  },

  // ── Workflows ───────────────────────────────────────────────────────────────

  workflows: {
    heading: 'Workflow Hub',
    summary: 'Define, manage, and monitor the approval workflows triggered by exception actions.',
    tips: [
      'A workflow is a template that defines who approves which types of exceptions and in how many stages.',
      'The table lists all workflow templates — green badge = active, grey = inactive.',
      'Click "Create Workflow" to build a new template with custom stages and approvers.',
      'The execution feed at the bottom shows all in-progress workflow instances across the platform.',
    ],
    nextLabel: 'Create a workflow',
    nextPath: '/workflows/create',
  },

  create_workflow: {
    heading: 'Create a Workflow Template',
    summary: 'Define an approval chain for exception resolution — name it, set stages, assign approvers.',
    tips: [
      'Step 1 — Give your workflow a name and choose a trigger type (e.g. write-off, escalation).',
      'Step 2 — Add approval stages: each stage has one or more approvers who must sign off.',
      'Step 3 — Configure SLA timers and escalation paths for each stage.',
      'Once saved, this template becomes available when raising an exception action.',
    ],
    nextLabel: 'View all workflows',
    nextPath: '/workflows',
  },

  // ── Analytics / Finance ─────────────────────────────────────────────────────

  analytics: {
    heading: 'Analytics',
    summary: 'Historical performance charts — match rates, exception trends, team throughput, and SLA compliance.',
    tips: [
      'Use the date-range picker (top-right) to change the reporting window.',
      'The Match Rate chart shows daily/weekly performance — dips indicate data quality issues.',
      'Scroll down for exception-by-currency breakdowns and team resolution-time comparisons.',
      'Export any chart using the download icon at the top-right of each card.',
    ],
  },

  financial_impact: {
    heading: 'Financial Impact',
    summary: 'Measure the monetary risk of open exceptions — exposure by currency, ageing, and counterparty.',
    tips: [
      'The exposure bar at the top shows total unreconciled value across all open exceptions.',
      'The currency heat-map highlights which currencies carry the most unresolved risk.',
      'Ageing buckets (0–1d, 1–5d, 5–30d, 30d+) help prioritise where capital is at risk longest.',
      'Click any bar or segment to filter the exceptions table below to that subset.',
    ],
  },

  team_performance: {
    heading: 'Team Performance',
    summary: 'See how each analyst is performing — resolution speed, exception load, and SLA compliance.',
    tips: [
      'The leaderboard ranks analysts by resolved exceptions in the selected period.',
      'Average resolution time (hours) is shown per person — compare against the team median.',
      'SLA compliance % shows what proportion of exceptions each analyst closed within SLA.',
      'Use the period selector to view daily, weekly, or monthly breakdowns.',
    ],
  },

  // ── Suspense ────────────────────────────────────────────────────────────────

  suspense: {
    heading: 'Suspense Account',
    summary: 'Manage transactions temporarily parked in suspense pending investigation or approval.',
    tips: [
      'Suspense items appear when a transaction cannot be immediately matched or classified.',
      'Each item shows the amount, value date, currency, and reason for suspense.',
      'Use "Clear" to resolve an item once the underlying issue is fixed.',
      'Aged suspense items (> 30 days) are flagged red — these require urgent attention.',
    ],
  },

  // ── Nostro Section ──────────────────────────────────────────────────────────

  nostro_control_tower: {
    heading: 'Nostro Control Tower',
    summary: 'Your Nostro operations HQ — live account positions, break counts, and SLA status across all correspondents.',
    tips: [
      'The account cards show current position, unreconciled breaks, and last statement date per correspondent.',
      'Red/amber SLA badges mean a reconciliation cycle is approaching or past its deadline.',
      'Use the currency filter to focus on a specific currency group (USD, EUR, GBP, etc.).',
      'Click any account card to drill into its reconciliation detail and individual breaks.',
    ],
    nextLabel: 'View Nostro accounts',
    nextPath: '/preswift/nostro/accounts',
  },

  nostro_accounts: {
    heading: 'Nostro Accounts Monitor',
    summary: 'Full list of your correspondent Nostro accounts — positions, reconciliation status, and SLA.',
    tips: [
      'Each row shows the correspondent bank, account number, currency, current balance, and breaks count.',
      'The Status column shows Reconciled, In Progress, or Breaks — click a row to open detail.',
      'Use the Search field to find an account by bank name, SWIFT BIC, or account number.',
      'Click "Sync" on an account to trigger a fresh statement pull from the correspondent.',
    ],
  },

  nostro_reconciliation: {
    heading: 'Nostro Reconciliation',
    summary: 'Line-by-line matching of Nostro book entries against SWIFT MT940/MT950 statements.',
    tips: [
      'The split view shows your internal book (left) and the correspondent statement (right).',
      'Colour coding: green = matched, amber = near-match pending review, red = unmatched break.',
      'Click any unmatched pair to compare fields and choose a resolution (match, write-off, suspense).',
      'Use the date range picker to switch between statement cycles.',
    ],
  },

  nostro_ai_matching: {
    heading: 'AI Matching Engine',
    summary: 'Let the AI engine suggest and auto-apply matches for complex or fuzzy Nostro breaks.',
    tips: [
      'The AI analyses historical patterns to propose matches with a confidence score (0–100%).',
      'Suggestions above the confidence threshold are highlighted in blue for your review.',
      'Click "Accept" to apply a suggested match, or "Override" to manually pair different items.',
      'Adjust the confidence threshold slider to make the engine stricter or more permissive.',
    ],
  },

  nostro_alerts: {
    heading: 'Nostro Alerts',
    summary: 'Real-time alerts for SLA breaches, large breaks, schema drift, and connectivity issues.',
    tips: [
      'Critical alerts are shown in red at the top — these require same-day action.',
      'Each alert shows the affected account, alert type, triggered time, and suggested action.',
      'Click "Acknowledge" to take ownership of an alert; it moves to the In-Progress column.',
      'Configure alert thresholds per account in Settings → Source Profiles.',
    ],
  },

  nostro_messages: {
    heading: 'SWIFT Messages',
    summary: 'Browse, search, and inspect all inbound/outbound SWIFT MT messages for your Nostro accounts.',
    tips: [
      'Use the message type filter (MT940, MT950, MT942, MT101) to narrow the list.',
      'Click a message row to see the full raw SWIFT text alongside its parsed field breakdown.',
      'The Status column shows whether the message has been matched, rejected, or is pending.',
      'Use the date/BIC filters to locate a specific statement or payment message.',
    ],
  },

  nostro_validation: {
    heading: 'Nostro Validation',
    summary: 'Run automated data-quality and integrity checks across all Nostro feeds before reconciliation.',
    tips: [
      'Validation rules check for missing fields, currency mismatches, duplicate references, and date gaps.',
      'Each rule shows pass/fail status and the number of affected records.',
      'Click a failing rule to see the exact records that violated it.',
      'Fix data issues in Source Profiles or contact your data provider before launching a run.',
    ],
  },

  nostro_ingestion: {
    heading: 'Data Ingestion',
    summary: 'Monitor the status of all incoming data feeds — SFTP drops, API pulls, and file uploads.',
    tips: [
      'Each feed card shows the last successful ingestion time, record count, and health status.',
      'A red indicator means the last ingestion failed — click for the error log.',
      'Click "Trigger" on any feed to force an immediate data pull outside the scheduled window.',
      'Set up new feeds in Settings → Source Profiles → New Profile.',
    ],
  },

  nostro_analytics: {
    heading: 'Nostro Analytics',
    summary: 'Historical Nostro reconciliation performance — break trends, ageing, and currency exposure.',
    tips: [
      'The break-rate chart shows daily open breaks per correspondent over the selected window.',
      'Scroll down to see ageing distribution and which accounts have the longest-outstanding items.',
      'Filter by currency to isolate performance in specific cross-currency corridors.',
      'Export data using the download icon on each chart card.',
    ],
  },

  nostro_reports: {
    heading: 'Nostro Reports',
    summary: 'Generate and export regulatory and management reports for your Nostro reconciliation.',
    tips: [
      'Choose a report template from the list on the left (Daily Statement, Break Summary, etc.).',
      'Set the date range and accounts to include, then click "Generate".',
      'Reports are available as PDF or Excel — use the format toggle before generating.',
      'Scheduled reports can be configured to auto-email to stakeholders — see Settings.',
    ],
  },

  nostro_suspense: {
    heading: 'Nostro Suspense',
    summary: 'Items parked in Nostro suspense pending correspondent confirmation or internal investigation.',
    tips: [
      'Items appear here when a SWIFT message cannot be automatically matched to a book entry.',
      'Ageing is tracked in calendar days — items > 10 days are highlighted amber.',
      'Click "Investigate" to add notes, escalate, or link to an existing exception.',
      'Once resolved, use "Clear from Suspense" to close the item and update the book position.',
    ],
  },

  nostro_search: {
    heading: 'Global Search',
    summary: 'Search across all Nostro transactions, messages, accounts, and reconciliation records.',
    tips: [
      'Enter a reference number, amount, BIC, IBAN, or any keyword to search the full dataset.',
      'Use filters (Type, Date, Currency, Account) to narrow results after the initial search.',
      'Click any result to jump directly to its detail page — transaction, message, or exception.',
      'Search results are ranked by relevance — most recent matching items appear first.',
    ],
  },

  nostro_collaboration: {
    heading: 'Collaboration',
    summary: 'Team communication hub — comments, task assignments, and shared notes on reconciliation items.',
    tips: [
      'Each thread is linked to a specific account, exception, or break — context is always visible.',
      'Use @mention (type @username) to notify a specific team member about an item.',
      'Threads tagged "Action Required" appear in the assignee\'s Approvals inbox.',
      'All collaboration is stored in the Audit Log for regulatory traceability.',
    ],
  },

  nostro_audit: {
    heading: 'Nostro Audit Log',
    summary: 'Full tamper-proof history of every action taken in the Nostro module.',
    tips: [
      'Every match, unmatch, approval, rejection, and config change is recorded here.',
      'Filter by user, action type, or date range to investigate a specific event.',
      'Click a log entry to see the before/after state of the affected record.',
      'Export audit logs as CSV for external audit or compliance review.',
    ],
  },

  nostro_runs: {
    heading: 'Nostro Runs',
    summary: 'View all reconciliation runs scoped to Nostro accounts.',
    tips: [
      'Each run row shows the correspondent account, cycle date, match rate, and break count.',
      'Click a run to drill into the full line-by-line matching results.',
      'Failed runs show an error badge — hover for a summary of what went wrong.',
      'Use "Re-run" on a completed run to re-execute it with the latest data.',
    ],
  },

  nostro_integrations: {
    heading: 'Nostro Integrations',
    summary: 'Manage all external connections — correspondents, SWIFT connectivity, and data source APIs.',
    tips: [
      'Each integration card shows connection status, last sync time, and health indicator.',
      'Click "Configure" on an integration to update credentials, endpoints, or schedule settings.',
      'Use "Test Connection" to verify a feed is reachable before running a reconciliation.',
      'Add new integrations using the "+ Add Integration" button — supported types: SFTP, API, S3.',
    ],
  },

  // ── Settings ────────────────────────────────────────────────────────────────

  settings: {
    heading: 'Settings',
    summary: 'Configure your platform preferences — notifications, display, timezone, and integrations.',
    tips: [
      'The General tab controls timezone, date format, and language preferences.',
      'Notifications tab lets you configure email/webhook alerts for run completion, SLA breach, etc.',
      'API Keys tab shows your personal API token for external integrations.',
      'Changes auto-save — no need to click a Save button on most settings.',
    ],
  },

  source_profiles: {
    heading: 'Source Profiles',
    summary: 'Manage all registered data sources — the inputs used in every reconciliation run.',
    tips: [
      'Each profile represents one data source: a database, SFTP path, REST API, S3 bucket, or file upload.',
      'Click a profile to view its schema, last profiling run, and column health.',
      'Click "+ New Profile" to register a new source — you\'ll be prompted for connection details.',
      'Source profiles marked with a yellow badge have detected schema drift since the last run.',
    ],
    nextLabel: 'Start a run using your profiles',
    nextPath: '/runs/new',
  },

  source_health: {
    heading: 'Source Health Dashboard',
    summary: 'Monitor the data quality and connectivity health of all registered source profiles.',
    tips: [
      'The health score (0–100) per source combines freshness, schema stability, and row-count consistency.',
      'Red sources are not ingesting data — check the connection or contact the data provider.',
      'Hover the trend sparkline to see health over the last 14 days.',
      'Click a source row to open its profile and view the detailed profiling report.',
    ],
  },

  security: {
    heading: 'Security Dashboard',
    summary: 'Review login activity, session management, and access-control audit events.',
    tips: [
      'Recent login events are shown with IP address, device, and timestamp.',
      'Suspicious login attempts are flagged in red — contact your admin if you see unfamiliar activity.',
      'Active sessions are listed below — click "Revoke" to terminate a session remotely.',
      'MFA settings and password policy are managed by your organisation admin.',
    ],
  },

  assignment_rules: {
    heading: 'Assignment Rules Engine',
    summary: 'Automate how exceptions are routed to analysts based on currency, amount, and counterparty.',
    tips: [
      'Each rule defines a condition (e.g. amount > 100k USD) and an assignee or queue.',
      'Rules are evaluated top-to-bottom — drag rows to reorder priority.',
      'Click "+ Add Rule" to create a new routing condition.',
      'The "Fallback" rule at the bottom catches anything not matched by earlier rules.',
    ],
  },

  // ── Admin ────────────────────────────────────────────────────────────────────

  users: {
    heading: 'User Management',
    summary: 'Add, deactivate, and manage all platform users and their roles.',
    tips: [
      'Click a user row to edit their profile, role assignment, and account status.',
      'Use "Invite User" to send an email invitation to a new team member.',
      'The Role column controls what each user can see and do — see Role Management for definitions.',
      'Deactivating a user immediately revokes their access without deleting historical data.',
    ],
    nextLabel: 'Configure roles',
    nextPath: '/admin/roles',
  },

  roles: {
    heading: 'Role Management',
    summary: 'Define custom roles with granular permission sets for every area of the platform.',
    tips: [
      'Built-in roles (Admin, Analyst, Viewer) cannot be deleted but can be duplicated and customised.',
      'Click a role to see which permissions it grants across each module.',
      'Use "Clone Role" to create a variation of an existing role as a starting point.',
      'Assign roles to users in the User Management page.',
    ],
  },

  role_matrix: {
    heading: 'Role Permission Matrix',
    summary: 'A full cross-reference of all roles versus all permissions — see what each role can do.',
    tips: [
      'Rows = permissions, Columns = roles — a filled cell means that role has that permission.',
      'Click a cell to toggle a permission on/off for a specific role.',
      'Use the search bar to find a specific permission quickly.',
      'Changes are saved immediately and take effect on next page load for affected users.',
    ],
  },

  webhooks: {
    heading: 'Webhooks',
    summary: 'Configure outbound webhooks to push platform events to your external systems.',
    tips: [
      'Each webhook is triggered by specific events — run completion, exception raised, SLA breach, etc.',
      'Click "Add Webhook" to register a new endpoint URL and select its trigger events.',
      'Use "Test" to send a sample payload to your endpoint and verify it receives events correctly.',
      'Failed deliveries are retried automatically up to 3 times — check the delivery log for errors.',
    ],
  },

  // ── Operations ───────────────────────────────────────────────────────────────

  team_management: {
    heading: 'Team Management',
    summary: 'Manage analyst teams, capacity assignments, and escalation paths.',
    tips: [
      'Teams are groups of analysts — each team can be assigned to specific accounts or exception queues.',
      'Click a team to view its members, current workload, and on-call schedule.',
      'Use "Add Member" to bring a user into a team — they must already have a platform account.',
      'Escalation paths define who receives an exception if the primary assignee doesn\'t act within SLA.',
    ],
  },

  // ── Docs ─────────────────────────────────────────────────────────────────────

  docs: {
    heading: 'Documentation',
    summary: 'In-platform reference guides, API docs, and workflow tutorials.',
    tips: [
      'Use the left-hand category tree to navigate between sections.',
      'The search bar at the top searches all docs — try "how to create a workflow" or "MT940 format".',
      'Code samples are copyable — click the copy icon in the top-right of any code block.',
      'Can\'t find what you need? Use the feedback button at the bottom of each article.',
    ],
  },

  // ── Audit ─────────────────────────────────────────────────────────────────────

  audit: {
    heading: 'Audit Log',
    summary: 'Complete immutable record of every action taken across the platform.',
    tips: [
      'Filter by user, date range, module, or action type using the filter bar.',
      'Click any log entry to see full before/after state of the changed record.',
      'Use "Export CSV" to download logs for external compliance review or audit.',
      'Logs are retained for 7 years by default — contact your admin to adjust retention policy.',
    ],
  },

  validation_detail: {
    heading: 'Validation History Detail',
    summary: 'Full results of a specific validation run — which rules passed, which failed, and why.',
    tips: [
      'The summary at the top shows overall pass rate and total records checked.',
      'Failed rules are listed first — click any rule to see the specific rows that violated it.',
      'Use "Download Report" to get a full CSV of all validation results for this run.',
      'Fix data issues in your source system, then re-run validation before launching reconciliation.',
    ],
  },

};

export default guides;
