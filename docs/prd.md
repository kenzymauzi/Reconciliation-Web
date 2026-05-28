# Requirements Document

## 1. Application Overview

**Application Name**: ReconciliationEngine

**Description**: A comprehensive financial reconciliation platform designed for managing reconciliation runs, exception handling, workflow approvals, and Pre-SWIFT Nostro operations. The application supports multi-tenant architecture with role-based access control, real-time progress tracking, automated reconciliation workflows, advanced source configuration and profiling capabilities, and elaborate exception handling workflow with team-based assignment and lifecycle management.

---

## 2. Users and Usage Scenarios

**Target Users**:
- Finance Operations Teams: Execute and monitor reconciliation runs
- Exception Handlers: Review and resolve reconciliation exceptions
- Team Leads: Manage exception assignment and team workload distribution
- Workflow Approvers: Approve exception actions and workflow requests
- System Administrators: Manage users, roles, teams, system configurations, and data source profiles
- Nostro Operations Teams: Handle Pre-SWIFT validation and reconciliation
- Data Engineers: Configure and profile data sources for reconciliation

**Core Usage Scenarios**:
- Configure and profile data sources (SFTP, API, Database, S3, File Upload) for reconciliation
- Test source connections and monitor source health status
- Execute standard reconciliation runs with source profile selection and column mapping
- Schedule automated reconciliation runs with CRON expressions
- Monitor real-time reconciliation progress and review match results
- Manage exceptions through team-based assignment, lifecycle tracking, and resolution workflows
- Configure assignment rules engine for automatic exception distribution
- Collaborate on exception resolution with comments, mentions, and attachments
- Track exception SLA and escalate overdue items
- Perform Pre-SWIFT Nostro validation and reconciliation operations
- Monitor nostro accounts including transactions, balances, and SWIFT messages
- Configure system settings, connection profiles, and security policies

---

## 3. Page Structure and Functional Description

### Page Hierarchy

```
ReconciliationEngine
├── Entry & Authentication (no sidebar)
│   ├── / (redirect to login)
│   ├── /login
│   ├── /register
│   ├── /forgot-password
│   ├── /reset-password
│   └── /change-password
├── Standard Reconciliation (with sidebar)
│   ├── /dashboard
│   ├── /runs
│   ├── /new-run
│   ├── /runs/[id]
│   ├── /runs/[id]/pipeline
│   ├── /runs/[id]/transaction
│   ├── /exceptions
│   ├── /exceptions/dashboard
│   ├── /exceptions/[id]
│   ├── /suspense
│   ├── /exception-actions
│   ├── /exception-actions/request
│   ├── /workflows
│   ├── /workflows/create
│   ├── /approvals
│   ├── /financial-impact
│   ├── /analytics
│   └── /audit
├── Operations
│   ├── /operations/batch-runs
│   ├── /operations/team-performance
│   └── /operations/teams
├── Pre-SWIFT Nostro (/preswift/nostro/*)
│   ├── /preswift/nostro (control tower)
│   ├── /preswift/nostro/accounts
│   ├── /preswift/nostro/runs
│   ├── /preswift/nostro/runs/[id]
│   ├── /preswift/nostro/runs/[id]/pipeline
│   ├── /preswift/nostro/runs/[id]/transaction
│   ├── /preswift/nostro/analytics
│   ├── /preswift/nostro/reports
│   ├── /preswift/nostro/ingestion
│   ├── /preswift/nostro/validation
│   ├── /preswift/nostro/validation/history/[requestReference]
│   ├── /preswift/nostro/messages
│   ├── /preswift/nostro/reconciliation
│   ├── /preswift/nostro/ai-matching
│   ├── /preswift/nostro/suspense
│   ├── /preswift/nostro/alerts
│   ├── /preswift/nostro/workflows
│   ├── /preswift/nostro/integrations
│   ├── /preswift/nostro/search
│   ├── /preswift/nostro/audit
│   ├── /preswift/nostro/collaboration
│   ├── /preswift/nostro/settings (redirect)
│   └── /preswift/nostro/security (redirect)
├── Admin
│   ├── /admin/users
│   ├── /admin/roles
│   ├── /admin/role-matrix
│   └── /webhooks
├── Settings
│   ├── /settings (8-tab tenant settings)
│   ├── /settings/connection-profiles
│   ├── /settings/connection-profiles/source-health
│   ├── /settings/security
│   ├── /settings/assignment-rules
│   └── /settings/preswift-settings
└── Documentation
    ├── /docs
    ├── /docs/user-guide-pre-swift-nostro
    └── /preswift
```

### 3.1 Entry & Authentication Pages

#### 3.1.1 Root Page (/)
- Redirect unauthenticated users to /login
- Redirect authenticated users to /dashboard

#### 3.1.2 Login Page (/login)
- Display email and password input fields
- Provide sign-in button to authenticate user
- Show error messages for invalid credentials
- Include link to /forgot-password
- Include link to /register for new tenant registration

#### 3.1.3 Register Page (/register)
- Collect tenant registration information
- Create new tenant account upon submission
- Redirect to /login after successful registration

#### 3.1.4 Forgot Password Page (/forgot-password)
- Accept email address input
- Send password reset email with token
- Display confirmation message after submission

#### 3.1.5 Reset Password Page (/reset-password)
- Validate reset token from email link
- Accept new password input
- Update user password upon submission
- Redirect to /login after successful reset

#### 3.1.6 Change Password Page (/change-password)
- Display current password and new password fields
- Enforce mandatory password change for flagged users
- Update password and redirect to /dashboard

### 3.2 Global Navigation and Layout

#### 3.2.1 Sidebar Navigation
- Display collapsible navigation groups:
  - Reconciliation: Dashboard, Runs, New Run
  - Exceptions: Exception Dashboard, Exceptions, Suspense, Exception Actions
  - Operations: Batch Runs, Team Performance, Teams
  - Finance: Financial Impact, Analytics
  - Pre-SWIFT Nostro: Control Tower, Nostro Accounts, Runs, Validation, Ingestion, etc.
  - Control: Workflows, Approvals
  - Admin: Users, Roles, Role Matrix, Webhooks
  - System: Settings, Audit, Docs
- Highlight active page in navigation
- Support collapse/expand for navigation groups

#### 3.2.2 Header
- Display page title and description
- Provide optional action slot for page-specific buttons
- Show user profile and logout option

#### 3.2.3 Authentication Guard
- Redirect unauthenticated users to /login
- Redirect users requiring password change to /change-password
- Allow access to protected pages only after authentication

### 3.3 Standard Reconciliation Pages

#### 3.3.1 Dashboard (/dashboard)
- Display 4 KPI stat cards: Total Runs, Match Rate, Exceptions, Suspense Items
- Show recent runs table with run status and timestamps
- Display match rate trend chart
- Display variance trend chart
- Show real-time toast notifications for run progress updates

#### 3.3.2 Reconciliation Runs List (/runs)
- Display filterable and paginated table of reconciliation runs
- Show run ID, status, source files, match rate, exception count, created date
- Provide filters for status, date range, source type
- Include action menu for downloading source files per run
- Support navigation to individual run detail page

#### 3.3.3 New Reconciliation Run (/new-run)

**Step 1: Select Sources**
- Display saved source profiles for Reference Source and Amount/Transaction Source selection
- Show quick-preview panel with last profile stats: row count, last fetched timestamp, schema summary
- Provide inline profile creation option without leaving wizard
- Display source type badge for each profile

**Step 2: Source Parameters**
- For Database sources: display inline SQL editor with read-only base query and editable WHERE clause injection field
- For SFTP/S3 sources: provide date-range file picker with pattern preview showing matching files
- For API sources: display override fields for pagination params and date filter params
- For File Upload sources: provide drag-drop upload area with instant column preview table

**Step 3: Column Mapping**
- Display side-by-side schema diff view showing Reference columns vs Amount columns
- Provide auto-suggest mapping based on column name similarity and data type
- Mark required fields: Transaction ID, Amount, Date, Currency
- Mark optional fields: Counterparty, Description, Reference
- Allow manual mapping adjustment via dropdown selectors

**Step 4: Run Configuration**
- Display run name field with auto-generated default value
- Provide description text area
- Show matching strategy selector: Exact / Fuzzy / Amount tolerance
- Display tolerance settings per field with percentage input

**Step 5: Review & Launch**
- Display summary of selected sources, column mappings, and run configuration
- Show confirmation dialog upon successful run submission
- Redirect to /runs/[id] after run creation

#### 3.3.4 Run Detail Page (/runs/[id])
- Display run action bar with options: Rerun, Export, Archive
- Show streaming chunks panel for real-time processing updates
- Display reconciliation strategy information
- Show 4 stat cards: Total Transactions, Matched, Exceptions, Suspense
- Display batch tables for reference source and amount source
- Provide tabs:
  - Summary: Overview of run results
  - Exceptions: List of unmatched transactions with link to exception detail
  - Financial Impact: Variance analysis and financial metrics
  - Transactions: Detailed transaction list with match status

#### 3.3.5 Run Pipeline Tracker (/runs/[id]/pipeline)
- Display pipeline stages: Ingestion, Validation, Matching, Finalization
- Show progress percentage and status for each stage
- Display error messages for failed stages
- Provide retry option for failed stages

#### 3.3.6 Transaction Detail (/runs/[id]/transaction)
- Display transaction detail card with all transaction fields
- Show match confidence score
- Display matched transaction pair if applicable
- Provide link to create exception action if unmatched

#### 3.3.7 Exception Dashboard (/exceptions/dashboard)
- Display KPI cards: Open Exceptions, Assigned, Overdue, SLA Breached
- Show filterable exception queue table with columns: ID, priority, category, age, assignee, status, SLA timer
- Display workload heatmap by team and user
- Provide filters for priority, category, status, assignee, team, date range
- Show quick action buttons: Assign Selected, Change Priority, Export

#### 3.3.8 Exceptions Page (/exceptions)
- Display tenant-wide exception inbox with filters
- Show priority indicator and category badge for each exception
- Display age/SLA timer with visual warning for overdue items
- Provide bulk selection checkboxes
- Provide bulk action toolbar: Assign to User, Assign to Team, Change Priority, Change Status, Export
- Support filtering by status, priority, category, assignee, team, date range
- Enforce role-based access control for exception visibility
- Display exception count per filter

#### 3.3.9 Exception Detail Drawer (/exceptions/[id])
- Display exception header with ID, priority, category, status, age, SLA timer
- Show related transaction details
- Display matching attempt history with timestamps and confidence scores
- Show full timeline of status changes, assignments, comments with timestamp and user
- Provide comments thread with @mention support
- Distinguish internal notes vs external notes
- Provide attachment upload for resolution evidence
- Display resolution form with fields: resolution type, justification, supporting documents
- Show assign/reassign button
- Show change priority button
- Show change status button
- Show escalate button

#### 3.3.10 Suspense Queue (/suspense)
- Display suspense stat cards: Total Items, Pending, Resolved, Aged
- Show suspense items table with transaction details
- Provide resolve dialog to mark items as resolved
- Provide assign dialog to assign items to users
- Support CSV export of suspense items

#### 3.3.11 Exception Actions List (/exception-actions)
- Display list of exception actions with status and approval state
- Provide create exception action dialog
- Show approval review dialog for pending approvals
- Support filtering by action type, status, requester

#### 3.3.12 Request Exception Action (/exception-actions/request)
- Display multi-step form for creating exception action request
- Show context summary card with related transaction details
- Provide action type selector: Write-off, Adjustment, Manual Match, etc.
- Collect justification and supporting documentation
- Submit request for workflow approval

#### 3.3.13 Financial Impact (/financial-impact)
- Display KPI cards: Total Variance, Write-offs, Adjustments, Pending Impact
- Show bar chart for variance by category
- Show area chart for cumulative financial impact over time
- Display per-run breakdown table with variance details

#### 3.3.14 Analytics (/analytics)
- Display comparison charts for multiple runs
- Show stat summary cards for selected time period
- Provide filters for date range and run selection
- Display trend analysis charts for match rate and exception rate
- Show exception aging report
- Display team performance metrics
- Show resolution rate trends

#### 3.3.15 Audit Log (/audit)
- Display filter bar for event type, user, date range, severity
- Show audit event table with timestamp, user, action, resource, severity
- Display severity icons for each event
- Support CSV export of audit logs

### 3.4 Operations Pages

#### 3.4.1 Batch Runs (/operations/batch-runs)

**Schedules Tab**
- Display list of scheduled batch runs with CRON expressions
- Show schedule name, source profiles, next run time, status
- Provide create schedule button to launch schedule creation wizard

**Schedule Creation Wizard**
- Step 1: Select Sources (same as /new-run Step 1)
- Step 2: Source Parameters (same as /new-run Step 2)
- Step 3: Column Mapping (same as /new-run Step 3)
- Step 4: Schedule Configuration
  - Display CRON expression builder UI with visual picker: every N hours / daily at time / weekly / monthly / custom
  - Provide source snapshot option: fetch live at run time vs use cached snapshot from last profile
  - Display schema drift alert toggle: warn if source schema changed since last run
  - Provide email/webhook notification configuration fields
- Step 5: Review & Save

**Run Queue Tab**
- Display pending batch runs awaiting execution
- Show queue position, scheduled time, estimated start time

**Activity Tab**
- Display historical batch run execution logs
- Show run ID, schedule name, start time, duration, status, result summary

**Designer Tab**
- Display visual workflow designer for batch run configuration

#### 3.4.2 Team Performance (/operations/team-performance)
- Display KPI cards: Total Assignees, Avg Resolution Time, Pending Items, Completed Items
- Show assignee performance table with metrics per user
- Display team performance comparison chart
- Show exception resolution rate by team
- Provide bulk reassign functionality to redistribute workload

#### 3.4.3 Team Management (/operations/teams)
- Display team list with team name, member count, capacity limit, current workload
- Provide create team dialog with fields: team name, description, capacity limit
- Show team detail view with member list
- Provide add/remove member actions
- Display team workload distribution chart
- Show team specialization tags

### 3.5 Workflow and Approval Pages

#### 3.5.1 Reconciliation Workflow Hub (/workflows)
- Provide tabs:
  - Overview: Summary of active workflows and pending tasks
  - Templates: Library of workflow templates
  - Analytics: Workflow performance metrics
  - Inbox: User-specific workflow tasks
  - Approvals: Pending approval requests
  - Supervisor: Supervisor view of team workflows

#### 3.5.2 Create Exception Workflow (/workflows/create)
- Display form to define workflow name, description, trigger conditions
- Configure workflow steps: Approval stages, notifications, escalations
- Define approval hierarchy and routing rules
- Save workflow template for reuse

#### 3.5.3 Approvals Page (/approvals)
- Display grid of approval cards with request details
- Show approval dialog with request context and action buttons
- Display workflow metrics: Pending, Approved, Rejected, Avg Approval Time
- Auto-refresh page every 30 seconds for real-time updates

### 3.6 Pre-SWIFT Nostro Pages

#### 3.6.1 Nostro Control Tower (/preswift/nostro)
- Display metric cards: Total Transactions, Validated, Pending, Exceptions
- Show risk indicators for high-priority issues
- Display trends chart for transaction volume over time
- Show currency exposure breakdown
- Display ageing buckets for pending transactions
- Provide action panel with quick links to key operations

#### 3.6.2 Nostro Accounts Monitor (/preswift/nostro/accounts)
- Display account balance summary KPI cards: Total Positions, Overdraft Alerts, Pending Settlements
- Show nostro account list table with columns: Account Number, Currency, Counterparty Bank, Current Balance, Account Health Status
- Display account health status indicator: Reconciled, Breaks Detected, Pending Items Count
- Provide filters for currency, counterparty bank, health status
- Show balance trend chart over time per selected account
- Display transaction ledger table for selected account with columns: Date, SWIFT Reference, Debit, Credit, Running Balance, Transaction Type
- Provide SWIFT transaction tracker section showing MT202, MT210, MT900, MT910 message types
- Support transaction search and filtering by date range, amount range, SWIFT reference, counterparty
- Provide drill-down action from account row to individual transaction detail
- Support CSV export of account list and transaction ledger

#### 3.6.3 Nostro Runs (/preswift/nostro/runs)
- Display reconciliation runs list with variant=\"nostro\"
- Show Nostro-specific filters and columns
- Support navigation to Nostro run detail page

#### 3.6.4 Nostro Run Detail (/preswift/nostro/runs/[id])
- Display run detail page with variant=\"nostro\"
- Show Nostro-specific reconciliation strategy and stats
- Provide tabs for Summary, Exceptions, Financial Impact, Transactions

#### 3.6.5 Nostro Pipeline Tracker (/preswift/nostro/runs/[id]/pipeline)
- Display pipeline stages specific to Nostro reconciliation
- Show progress and status for each stage

#### 3.6.6 Nostro Transaction Detail (/preswift/nostro/runs/[id]/transaction)
- Display transaction detail with Nostro-specific fields
- Show match confidence and exception action link

#### 3.6.7 Nostro Analytics (/preswift/nostro/analytics)
- Display analytics dashboard for Nostro operations
- Show trend charts and performance metrics

#### 3.6.8 Nostro Reports (/preswift/nostro/reports)
- Display reports overview with available report templates
- Show reports list with generation status and download links

#### 3.6.9 Nostro Ingestion (/preswift/nostro/ingestion)
- Display ingestion live feed with real-time file processing updates
- Show ingestion pipeline view with stage progress
- Display ingestion error panel with failed records
- Provide file upload panel for manual file ingestion
- Show ingestion metrics: Files Processed, Records Ingested, Errors

#### 3.6.10 Nostro Validation (/preswift/nostro/validation)
- Provide tabs:
  - Validate Panel: Manual validation interface
  - Validation Stats: Summary metrics for validation results
  - Validation Pipeline: Pipeline stage progress
  - Transaction Queue: Pending transactions awaiting validation
  - Validation Performance: Performance metrics per validation rule
  - Validation Rule Builder: Interface to create and edit validation rules
  - Validation History: Historical validation results

#### 3.6.11 Nostro Validation History Detail (/preswift/nostro/validation/history/[requestReference])
- Display detailed validation history for specific request reference
- Show validation results, rule evaluations, and timestamps

#### 3.6.12 Nostro Messages (/preswift/nostro/messages)
- Display message viewer for SWIFT messages
- Show message details, parsing results, and validation status

#### 3.6.13 Nostro Reconciliation (/preswift/nostro/reconciliation)
- Display reconciliation dashboard for Nostro operations
- Show reconciliation metrics and status overview

#### 3.6.14 Nostro AI Matching (/preswift/nostro/ai-matching)
- Display AI matching stats: Total Matches, Confidence Distribution, Manual Review Required
- Show AI matching list with match suggestions and confidence scores
- Provide accept/reject actions for AI-suggested matches

#### 3.6.15 Nostro Suspense (/preswift/nostro/suspense)
- Display suspense stats specific to Nostro operations
- Show suspense table with Nostro transaction details
- Display suspense ageing chart
- Show suspense workload distribution by assignee

#### 3.6.16 Nostro Alerts (/preswift/nostro/alerts)
- Display alerts stats: Total Alerts, Critical, Warning, Info
- Show alerts list with alert type, severity, timestamp, and resolution status

#### 3.6.17 Nostro Workflows (/preswift/nostro/workflows)
- Display reconciliation workflow hub for Nostro operations
- Show Nostro-specific workflow templates and tasks

#### 3.6.18 Nostro Integrations (/preswift/nostro/integrations)
- Display integration hub with connected systems
- Show integration status, last sync time, and error logs
- Provide configuration interface for integration settings

#### 3.6.19 Nostro Advanced Search (/preswift/nostro/search)
- Display advanced search dashboard with multi-criteria search
- Provide filters for transaction fields, date ranges, amounts, currencies
- Show search results table with export functionality

#### 3.6.20 Nostro Audit (/preswift/nostro/audit)
- Display audit dashboard for Nostro operations
- Show audit logs specific to Nostro transactions and operations

#### 3.6.21 Nostro Collaboration (/preswift/nostro/collaboration)
- Display collaboration dashboard with:
  - Activity Feed: Recent team activities and updates
  - Team Directory: List of team members with contact information
  - Task Board: Kanban-style task management board
  - Messaging Panel: Internal messaging interface

#### 3.6.22 Nostro Settings Redirect (/preswift/nostro/settings)
- Redirect to /settings/preswift-settings

#### 3.6.23 Nostro Security Redirect (/preswift/nostro/security)
- Redirect to /settings/security

### 3.7 Admin Pages

#### 3.7.1 User Management (/admin/users)
- Display user table with name, email, role, status, last login
- Provide invite user dialog to send invitation emails
- Show role badges for each user
- Support user activation/deactivation
- Provide edit user dialog to update user details and roles

#### 3.7.2 Role Management (/admin/roles)
- Display role table with role name, description, permission count
- Provide create role dialog to define new roles
- Provide edit role dialog to modify role permissions
- Show permission switches for each role

#### 3.7.3 Role Permission Matrix (/admin/role-matrix)
- Display checkbox matrix with roles as rows and permissions as columns
- Allow bulk permission assignment via checkboxes
- Provide save button to persist permission changes

#### 3.7.4 Webhook Management (/webhooks)
- Display webhook configuration table with URL, events, status
- Provide create/edit webhook dialog
- Show webhook delivery logs with request/response details
- Provide test/trigger functionality to manually invoke webhooks

### 3.8 Settings Pages

#### 3.8.1 Tenant Settings (/settings)
- Provide 8-tab interface for tenant configuration:
  - General: Tenant name, timezone, currency
  - Connection Profiles: Remote source configurations
  - Security: Security policies and settings
  - Assignment Rules: Exception assignment rules engine configuration
  - Pre-SWIFT Settings: Nostro-specific configurations
  - Notifications: Email and webhook notification settings
  - Reconciliation: Default reconciliation strategies and thresholds
  - Workflows: Workflow approval settings
  - Integrations: Third-party integration configurations

#### 3.8.2 Connection Profiles (/settings/connection-profiles)

**Profile List View**
- Display table of source profiles with columns: name, type, tags, owner, status, created date, updated date
- Show active toggle for each profile
- Provide create profile button to launch profile creation dialog
- Provide edit and delete actions per profile
- Support filtering by type, tags, owner, status

**Profile Creation/Edit Dialog**
- Display profile name and description fields
- Provide source type selector: SFTP/FTP, REST API, Database, AWS S3, File Upload
- Show type-specific configuration fields:

**SFTP/FTP Configuration**
- Host, port, username, password/SSH key fields
- Remote path, file pattern (glob), encoding, delimiter fields

**REST API Configuration**
- Base URL field
- Authentication selector: None / API Key / Bearer / OAuth2
- Headers key-value editor
- Pagination config fields
- Response path (JSONPath) field
- Rate limit settings fields

**Database Configuration**
- Connection string field or host/port/database/username/password fields
- Driver selector: PostgreSQL, MySQL, MSSQL, Oracle
- Custom SQL query editor with syntax highlighting
- Query parameters editor
- Timeout field

**AWS S3 Configuration**
- Bucket, region, prefix fields
- File pattern field
- IAM credentials or role ARN fields

**File Upload Configuration**
- Delimiter config field
- Encoding field
- Header row index field

- Display tags input field
- Provide save and cancel buttons

**Source Profiling Panel (per profile)**
- Display run sample fetch button to preview first 50 rows
- Show auto-detected schema table with columns: column name, data type, null percentage, unique percentage, min value, max value
- Display schema snapshot timestamp
- Show schema drift comparison view: current schema vs last profiled snapshot with added/removed/changed columns highlighted
- Display profile history timeline showing last 10 runs with row count, schema hash, duration

**Connection Test**
- Provide test connection button
- Display latency badge and connection status
- Show error detail if test fails

**Field Mapping Templates**
- Display saved mapping templates list for current profile
- Provide create template button to save reusable column mapping presets
- Show template name, source pair, mapping count
- Provide apply template action to reuse mapping in new run

#### 3.8.3 Source Health Dashboard (/settings/connection-profiles/source-health)
- Display grid of source cards showing:
  - Source name and type badge
  - Status indicator: green (healthy) / amber (warning) / red (error)
  - Last test time
  - Last profile time
  - Row count trend sparkline
  - Error rate percentage
- Provide bulk test all sources button
- Display schema drift alerts feed showing sources with schema changes
- Show alert timestamp, source name, drift summary

#### 3.8.4 Security Dashboard (/settings/security)
- Display security metrics: Active Sessions, Failed Login Attempts, Password Expiry Warnings
- Show security policy settings: Password complexity, session timeout, MFA enforcement
- Provide audit log access for security events

#### 3.8.5 Assignment Rules Engine (/settings/assignment-rules)
- Display list of assignment rules with rule name, trigger conditions, assignment target, priority
- Provide create rule dialog with fields:
  - Rule name and description
  - Trigger conditions: exception type, amount threshold, currency, counterparty
  - Assignment target: specific user, team, round-robin, load-balanced
  - Priority level
  - Active toggle
- Show rule execution order with drag-to-reorder functionality
- Display rule test panel to simulate rule matching
- Provide edit and delete actions per rule

#### 3.8.6 Pre-SWIFT Settings (/settings/preswift-settings)
- Display settings tabs for Nostro operations configuration
- Configure validation rules, ingestion settings, reconciliation parameters

### 3.9 Documentation Pages

#### 3.9.1 Documentation Home (/docs)
- Display documentation index with links to user guides and API documentation

#### 3.9.2 Pre-SWIFT Nostro User Guide (/docs/user-guide-pre-swift-nostro)
- Display comprehensive user guide for Pre-SWIFT Nostro operations

#### 3.9.3 Pre-SWIFT Validate Panel (/preswift)
- Display standalone validation panel for quick transaction validation

---

## 4. Business Rules and Logic

### 4.1 Authentication and Authorization
- Users must authenticate via email and password to access the application
- Unauthenticated users are redirected to /login
- Users flagged for mandatory password change are redirected to /change-password
- Role-based access control restricts page and feature access based on user roles
- Session timeout after 30 minutes of inactivity

### 4.2 Source Profile Management
- Each source profile must have unique name within tenant
- Source profiles can be tagged for organization and filtering
- Active profiles are available for selection in run wizards
- Inactive profiles are hidden from selection but retained for historical reference
- Profile deletion is restricted if profile is used in active or scheduled runs

### 4.3 Source Profiling and Schema Drift Detection
- Sample fetch retrieves first 50 rows from source for preview
- Auto-detection analyzes column names, data types, null percentage, unique percentage, min/max values
- Schema snapshot is saved with timestamp and schema hash
- Schema drift comparison highlights added, removed, or changed columns since last profile
- Profile history retains last 10 profiling runs with metadata

### 4.4 Connection Testing
- Connection test validates source connectivity and credentials
- Test measures latency and returns success/failure status
- Failed tests display error detail for troubleshooting
- Test results are logged for audit purposes

### 4.5 Field Mapping Templates
- Mapping templates save reusable column mappings for source pairs
- Templates include source profile references and column mapping definitions
- Templates can be applied during run creation to auto-populate mappings
- Templates are tenant-specific and not shared across tenants

### 4.6 Reconciliation Run Workflow
- Reconciliation runs progress through pipeline stages: Ingestion → Validation → Matching → Finalization
- Real-time progress updates are broadcast to connected clients
- Run status transitions: Pending → Running → Completed/Failed
- Match confidence scores determine automatic matching vs. manual review
- Unmatched transactions generate exceptions requiring resolution

### 4.7 Scheduled Run Execution
- Scheduled runs execute based on CRON expression configuration
- Source data can be fetched live at run time or use cached snapshot from last profile
- Schema drift alerts warn if source schema changed since last run before execution
- Email/webhook notifications are sent upon run completion or failure
- Scheduled runs are queued and executed in order

### 4.8 Exception Lifecycle Management
- Exceptions progress through lifecycle states: Open → Assigned → In Review → Pending Approval → Resolved / Escalated / Rejected
- Each exception has priority (critical/high/medium/low), category (amount mismatch, missing entry, duplicate, timing, FX rate, counterparty), age timer, SLA timer
- Exceptions are auto-created from failed/unmatched transactions in reconciliation runs
- Every status change, assignment, comment is logged with timestamp and user for audit trail

### 4.9 Exception Assignment Rules Engine
- Assignment rules are evaluated in priority order when exception is created
- Rules match based on exception type, amount threshold, currency, counterparty
- Assignment targets: specific user, team (round-robin), team (load-balanced), manual
- Round-robin assignment distributes exceptions sequentially among team members
- Load-balanced assignment considers current workload and capacity limits
- Manual assignment requires user action to assign exception
- Rules can be activated/deactivated without deletion

### 4.10 Team Management
- Teams have name, description, member list, capacity limit, specialization tags
- Team capacity limit restricts number of concurrent assigned exceptions per team
- Team workload is calculated as sum of assigned exceptions across all members
- Members can belong to multiple teams
- Team specialization tags are used for rule-based assignment matching

### 4.11 Exception Escalation
- Exceptions are auto-escalated when SLA timer expires
- Escalation path is configured per exception category
- Manager notification is sent upon escalation
- Escalated exceptions have elevated priority
- Escalation history is recorded in audit trail

### 4.12 Exception Collaboration
- Comments support @mention to notify specific users
- Internal notes are visible only to team members
- External notes are visible to all stakeholders
- Attachments can be uploaded as resolution evidence
- Comment thread is displayed in chronological order

### 4.13 Bulk Exception Operations
- Multiple exceptions can be selected via checkboxes
- Bulk actions: assign to user, assign to team, change priority, change status, export
- Bulk operations are logged as single audit event with affected exception IDs

### 4.14 Workflow Approval Logic
- Exception action requests enter approval workflow based on action type and amount threshold
- Approval requests are routed to designated approvers based on workflow configuration
- Approvers can approve, reject, or request additional information
- Rejected requests return to requester for revision
- Approved actions are executed and audit logged

### 4.15 Pre-SWIFT Nostro Validation
- Incoming SWIFT messages are ingested and parsed
- Validation rules are applied to each transaction
- Validation failures generate alerts and route transactions to manual review queue
- Validated transactions proceed to reconciliation
- Validation history is maintained for audit purposes

### 4.16 Nostro Account Monitoring
- Nostro accounts are tracked per currency and counterparty bank
- Account balances are updated in real-time as transactions are processed
- Account health status is calculated based on reconciliation state and pending items count
- Overdraft alerts are triggered when account balance falls below threshold
- Balance trend chart displays historical balance movements over selected time period
- Transaction ledger maintains running balance calculation for each account
- SWIFT transaction tracker filters transactions by message type: MT202, MT210, MT900, MT910
- Transaction search supports filtering by date range, amount range, SWIFT reference, counterparty
- Drill-down from account to transaction provides detailed transaction view

### 4.17 Real-Time Updates
- Run progress updates are pushed to clients via real-time connection
- Approval page auto-refreshes every 30 seconds
- Toast notifications display for significant events: run completion, approval requests, alerts

### 4.18 Data Export
- Users can export suspense items, audit logs, reports, exceptions to CSV format
- Run source files can be downloaded via action menu
- Export operations are audit logged

---

## 5. Exceptions and Boundary Conditions

| Scenario | Handling |
|----------|----------|
| Invalid login credentials | Display error message, do not reveal whether email or password is incorrect |
| Password reset token expired | Display error message, prompt user to request new reset email |
| Mandatory password change not completed | Redirect to /change-password, block access to other pages |
| Insufficient permissions for page access | Display 403 Forbidden error, redirect to /dashboard |
| Source profile name conflict | Display validation error, require unique name |
| Source connection test failure | Display error detail, log failure for troubleshooting |
| Source profiling sample fetch failure | Display error message, log failure, allow retry |
| Schema drift detected before scheduled run | Send alert notification, allow user to proceed or cancel run |
| Invalid CRON expression in schedule | Display validation error, prevent schedule creation |
| Run creation with invalid column mapping | Display validation errors, prevent run submission |
| Run pipeline stage failure | Display error message, provide retry option |
| Exception action request without justification | Display validation error, require justification field |
| Approval request timeout | Escalate to supervisor, send notification |
| Webhook delivery failure | Log failure, retry up to 3 times with exponential backoff |
| File upload exceeds size limit | Display error message, reject upload |
| Concurrent user editing same record | Last write wins, display warning to user |
| Session timeout during operation | Redirect to /login, preserve operation state for resume after re-authentication |
| Real-time connection lost | Display reconnection indicator, attempt automatic reconnection |
| Invalid SWIFT message format | Log parsing error, route to manual review queue |
| Validation rule conflict | Display warning, allow user to resolve conflict |
| Suspense item ageing threshold exceeded | Generate alert, escalate to supervisor |
| Source profile deletion with active runs | Display error message, prevent deletion |
| Mapping template application with schema mismatch | Display warning, allow user to adjust mapping |
| Exception assignment to inactive user | Display error message, prevent assignment |
| Team capacity limit exceeded | Display warning, allow override or reject assignment |
| Assignment rule with no matching target | Log warning, fall back to manual assignment |
| Bulk operation on mixed exception states | Display confirmation dialog, proceed with valid items only |
| SLA breach during non-business hours | Queue escalation notification for next business day |
| @mention of non-existent user | Display validation error, prevent comment submission |
| Attachment upload exceeds size limit | Display error message, reject upload |
| Exception resolution without evidence | Display warning, allow proceed or require evidence based on policy |
| Duplicate exception creation from same transaction | Detect duplicate, link to existing exception instead of creating new |
| Nostro account balance calculation error | Log error, display warning, allow manual correction |
| SWIFT transaction parsing failure | Log error, route to manual review queue |
| Account health status calculation failure | Display warning, use last known status |
| Transaction ledger running balance mismatch | Trigger reconciliation alert, flag for review |
| Overdraft alert threshold breach | Send immediate notification, escalate to supervisor |
| Transaction search with invalid date range | Display validation error, require valid date range |
| Drill-down to non-existent transaction | Display error message, return to account view |
| CSV export with no data | Display warning, allow empty file download |

---

## 6. Acceptance Criteria

1. User registers new tenant account, receives confirmation, and logs in successfully
2. User creates SFTP source profile with connection details, tests connection, and views successful connection status
3. User runs sample fetch on source profile, views auto-detected schema with column stats, and saves profile
4. User creates new reconciliation run by selecting saved source profiles, mapping columns using auto-suggest, and submitting run
5. User monitors run progress in real-time, views completed run detail page with match results and exceptions
6. User creates scheduled run with CRON expression, configures schema drift alert, and views schedule in batch runs list
7. User views source health dashboard, identifies source with schema drift alert, and reviews drift comparison
8. User creates team with members and capacity limit, views team workload distribution
9. User configures assignment rule with trigger conditions and team assignment target, activates rule
10. User views exception dashboard with KPI cards and workload heatmap, filters exceptions by priority and category
11. User selects multiple exceptions, performs bulk assign to team action, confirms assignment
12. User opens exception detail drawer, views timeline and related transaction, adds comment with @mention, uploads attachment
13. User changes exception status to In Review, system logs status change with timestamp and user
14. User resolves exception with justification and evidence, exception status changes to Resolved
15. System auto-escalates overdue exception after SLA breach, sends manager notification
16. User views exception aging report and team performance metrics in analytics page
17. User reviews exception in exception inbox, creates exception action request with justification
18. Approver receives approval request notification, reviews request details, and approves action
19. User views financial impact dashboard showing updated variance metrics after exception resolution
20. User exports exception list to CSV, downloads file successfully
21. User navigates to Nostro Accounts Monitor page, views account list with balances per currency and counterparty bank
22. User selects nostro account, views balance trend chart and transaction ledger with running balance
23. User filters transactions by SWIFT message type MT900, views filtered transaction list
24. User searches transactions by date range and amount range, views search results
25. User drills down from account to individual transaction, views transaction detail
26. User views account health status indicator showing breaks detected, reviews pending items count
27. User receives overdraft alert notification when account balance falls below threshold
28. User exports nostro account list and transaction ledger to CSV, downloads files successfully

---

## 7. Out of Scope for This Phase

- Real backend API integration (application uses mock/demo data)
- Advanced AI matching model training and tuning
- Multi-language localization beyond English
- Mobile native applications (iOS/Android)
- Offline mode support
- Advanced data visualization customization
- Third-party integration connectors beyond webhook configuration
- Automated reconciliation strategy optimization
- Machine learning-based anomaly detection
- Real-time collaboration features (chat, co-editing)
- Advanced reporting and dashboard customization
- Data retention and archival policies
- Disaster recovery and backup automation
- Performance optimization for large-scale data processing (>1M transactions)
- Custom workflow designer with drag-and-drop interface
- Real-time source data streaming and CDC (Change Data Capture)
- Advanced SQL query optimization and execution plan analysis
- Multi-region source replication and failover
- Source data encryption at rest and in transit
- Automated source credential rotation
- Source data lineage tracking and impact analysis
- Advanced exception prediction and prevention algorithms
- Integration with external ticketing systems
- Voice/video call support for exception collaboration
- Mobile push notifications for exception alerts
- Gamification features for team performance

---

## Phased Development Plan

### Phase 1: Foundation (Weeks 1-2)
- Authentication pages: login, register, forgot-password, reset-password, change-password
- Global layout: sidebar navigation, header, authentication guard
- Mock data setup and demo data generation
- Basic routing and page shells

### Phase 2: Source Configuration & Profiling (Weeks 3-4)
- Connection profiles page with CRUD operations
- Source type-specific configuration forms (SFTP, API, Database, S3, File Upload)
- Connection testing functionality
- Source profiling panel with sample fetch and schema detection
- Schema drift comparison view
- Profile history timeline
- Field mapping templates management
- Source health dashboard with status cards and alerts feed

### Phase 3: Core Reconciliation (Weeks 5-7)
- Dashboard with KPI cards and charts
- Reconciliation runs list and filters
- Enhanced new run wizard with source profile selection and inline creation
- Source parameters configuration per type
- Column mapping with auto-suggest and side-by-side diff
- Run detail page with tabs and transaction display
- Run pipeline tracker
- Transaction detail page

### Phase 4: Scheduled Runs & Batch Operations (Weeks 8-9)
- Batch runs page with schedules, queue, activity, designer tabs
- Schedule creation wizard with CRON builder
- Schema drift alert configuration
- Email/webhook notification setup
- Run queue management
- Activity logs and historical execution tracking

### Phase 5: Exception Handling Workflow (Weeks 10-13)
- Exception dashboard with KPI cards and workload heatmap
- Exception inbox with filters, bulk selection, and bulk actions
- Exception detail drawer with timeline, comments, attachments, resolution form
- Team management page with CRUD operations
- Assignment rules engine configuration page
- Exception lifecycle state transitions
- Auto-escalation logic and manager notifications
- Collaboration features: @mention, internal/external notes
- Exception aging report and team performance metrics

### Phase 6: Workflows and Approvals (Weeks 14-15)
- Exception actions list and request form
- Workflow hub with templates and inbox
- Approvals page with auto-refresh
- Financial impact dashboard
- Analytics page with comparison charts

### Phase 7: Pre-SWIFT Nostro (Weeks 16-18)
- Nostro control tower with metrics and charts
- Nostro accounts monitor page with account list, balance summary KPIs, transaction ledger, SWIFT tracker
- Nostro runs pages (reuse standard run components with variant prop)
- Nostro ingestion with live feed and file upload
- Nostro validation with multi-tab interface
- Nostro validation history detail
- Nostro messages viewer
- Nostro reconciliation dashboard
- Nostro AI matching interface
- Nostro suspense and alerts
- Nostro workflows and integrations
- Nostro advanced search
- Nostro audit and collaboration dashboards

### Phase 8: Admin and Settings (Weeks 19-20)
- User management with invite and role assignment
- Role management with permission configuration
- Role permission matrix
- Webhook management with delivery logs
- Tenant settings with 8-tab interface
- Security dashboard
- Pre-SWIFT settings configuration

### Phase 9: Operations and Documentation (Week 21)
- Team performance dashboard
- Audit log with filters and export
- Documentation pages
- Pre-SWIFT validate panel
- Final integration testing and bug fixes