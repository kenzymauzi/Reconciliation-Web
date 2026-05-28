// Core domain types for ReconciliationEngine

export type RunStatus = 'pending' | 'running' | 'completed' | 'failed' | 'paused';
export type RunType = 'standard' | 'nostro' | 'batch';
export type ExceptionSeverity = 'critical' | 'high' | 'medium' | 'low';
export type ExceptionStatus = 'open' | 'assigned' | 'in_progress' | 'in_review' | 'pending_approval' | 'resolved' | 'escalated' | 'rejected';
export type ActionType = 'write_off' | 'adjustment' | 'manual_match' | 'escalate' | 'reverse';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'delegated';
export type PipelineStage = 'ingestion' | 'validation' | 'matching' | 'finalization';
export type StageStatus = 'pending' | 'running' | 'completed' | 'failed';
export type UserRole = 'admin' | 'analyst' | 'approver' | 'viewer' | 'supervisor';
export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  department?: string;
  lastLogin?: string;
  active: boolean;
}

export interface ReconciliationRun {
  id: string;
  name: string;
  status: RunStatus;
  type: RunType;
  matchRate: number;
  totalTransactions: number;
  matched: number;
  unmatched: number;
  exceptions: number;
  suspense: number;
  variance: number;
  currency: string;
  createdAt: string;
  completedAt?: string;
  createdBy: string;
  sourceA: string;
  sourceB: string;
  strategy: string;
  progress?: number;
  tags?: string[];
}

export interface Transaction {
  id: string;
  runId: string;
  reference: string;
  amount: number;
  currency: string;
  valueDate: string;
  description: string;
  counterparty: string;
  source: 'ledger' | 'nostro' | 'swift';
  status: 'matched' | 'unmatched' | 'exception' | 'suspense';
  matchConfidence?: number;
  matchedTransactionId?: string;
  accountId?: string;
  bic?: string;
}

export interface Exception {
  id: string;
  runId: string;
  transactionId: string;
  title: string;
  description: string;
  severity: ExceptionSeverity;
  status: ExceptionStatus;
  assigneeId?: string;
  assigneeName?: string;
  amount: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  tags?: string[];
  aiSuggestion?: string;
  attachments?: number;
}

export interface ExceptionAction {
  id: string;
  exceptionId: string;
  runId: string;
  type: ActionType;
  status: ApprovalStatus;
  requestedBy: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  amount: number;
  currency: string;
  justification: string;
  notes?: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  triggerType: string;
  stages: number;
  approvers: string[];
  active: boolean;
  createdAt: string;
  usageCount: number;
  lastTriggered?: string;
}

export interface Approval {
  id: string;
  actionId: string;
  type: ActionType;
  requestedBy: string;
  requestedAt: string;
  amount: number;
  currency: string;
  status: ApprovalStatus;
  priority: ExceptionSeverity;
  exceptionId: string;
  runId: string;
  justification: string;
  dueDate: string;
}

export interface SuspenseItem {
  id: string;
  transactionId: string;
  runId: string;
  amount: number;
  currency: string;
  ageingDays: number;
  assigneeId?: string;
  assigneeName?: string;
  status: 'pending' | 'resolved' | 'escalated';
  category: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface ConnectionProfile {
  id: string;
  name: string;
  type: 'sftp' | 'ftp' | 'api' | 's3' | 'database' | 'swift' | 'email';
  host: string;
  port?: number;
  username?: string;
  active: boolean;
  lastTestedAt?: string | null;
  lastTestSuccess?: boolean | null;
  /** @deprecated use active instead */
  status?: 'active' | 'inactive' | 'error';
  lastSync?: string;
  createdAt?: string;
}

export interface BatchSchedule {
  id: string;
  name: string;
  cron: string;
  sourceA: string;
  sourceB: string;
  active: boolean;
  lastRun?: string;
  nextRun: string;
  status: 'active' | 'paused' | 'failed';
  frequency?: string;
  matchRate?: number;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  resourceId?: string;
  severity: AlertSeverity;
  details?: string;
  ip?: string;
  // Aliases used by Nostro audit page
  entityType?: string;
  entityId?: string;
  ipAddress?: string;
}

export interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  active: boolean;
  authType: 'none' | 'bearer' | 'hmac';
  lastTriggered?: string;
  successCount: number;
  failureCount: number;
}

export interface NostroAlert {
  id: string;
  title: string;
  description?: string;
  message?: string;
  severity: AlertSeverity;
  status?: 'open' | 'acknowledged' | 'resolved';
  acknowledged?: boolean;
  accountId?: string;
  createdAt: string;
  raisedAt?: string;
  resolvedAt?: string;
  affectedTransactions?: number;
  currency?: string;
  amount?: number;
  category?: string;
  nostroAccount?: string;
  escalated?: boolean;
}

export interface ValidationHistory {
  id: string;
  requestReference: string;
  account: string;
  amount: number;
  currency: string;
  valueDate: string;
  beneficiary: string;
  bic: string;
  status: 'passed' | 'failed' | 'warning';
  validatedAt: string;
  rules: ValidationRuleResult[];
}

export interface ValidationRuleResult {
  ruleId: string;
  ruleName: string;
  status: 'passed' | 'failed' | 'warning';
  message?: string;
}

export interface TeamMember {
  id: string;
  userId?: string;
  name: string;
  email: string;
  role: UserRole | string;
  avatar?: string;
  department?: string;
  active?: boolean;
  openExceptions?: number;
  resolvedToday?: number;
  assignedCount?: number;
  resolvedCount?: number;
  avgResolutionHours: number;
  slaRisk?: 'low' | 'medium' | 'high';
  joinedTeamAt?: string;
  status?: 'online' | 'offline' | 'busy';
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string;
  tenantName: string;
  requirePasswordChange?: boolean;
}

// Supabase profile row (mirrors public.profiles table)
export interface Profile {
  id:         string;
  email:      string | null;
  phone:      string | null;
  username:   string | null;
  full_name:  string | null;
  role:       'user' | 'admin';
  created_at: string;
  updated_at: string;
}

// ─── Source Profile Types ───────────────────────────────────────────────────

export type SourceType = 'sftp' | 'ftp' | 'api' | 'database' | 's3' | 'file_upload';

export type SourceHealthStatus = 'healthy' | 'warning' | 'error' | 'untested';

export type ApiAuthType = 'none' | 'api_key' | 'bearer' | 'oauth2';

export type DatabaseDriver = 'postgresql' | 'mysql' | 'mssql' | 'oracle';

export interface SftpConfig {
  host: string;
  port: number;
  username: string;
  authMethod: 'password' | 'ssh_key';
  password?: string;
  sshKey?: string;
  remotePath: string;
  filePattern: string;
  encoding: string;
  delimiter: string;
}

export interface ApiConfig {
  baseUrl: string;
  authType: ApiAuthType;
  apiKeyHeader?: string;
  apiKeyValue?: string;
  bearerToken?: string;
  oauthClientId?: string;
  oauthClientSecret?: string;
  oauthTokenUrl?: string;
  headers: { key: string; value: string }[];
  paginationType: 'none' | 'page' | 'cursor' | 'offset';
  paginationPageParam?: string;
  paginationSizeParam?: string;
  responsePath: string;
  rateLimit: number;
}

export interface DatabaseConfig {
  useConnectionString: boolean;
  connectionString?: string;
  host?: string;
  port?: number;
  database?: string;
  username?: string;
  password?: string;
  driver: DatabaseDriver;
  query: string;
  queryParams: { key: string; value: string }[];
  timeoutSeconds: number;
}

export interface S3Config {
  bucket: string;
  region: string;
  prefix: string;
  filePattern: string;
  authMethod: 'credentials' | 'role_arn';
  accessKeyId?: string;
  secretAccessKey?: string;
  roleArn?: string;
  encoding: string;
  delimiter: string;
}

export interface FileUploadConfig {
  delimiter: string;
  encoding: string;
  headerRowIndex: number;
}

export type SourceConfig = SftpConfig | ApiConfig | DatabaseConfig | S3Config | FileUploadConfig;

export interface ProfileColumn {
  name: string;
  dataType: 'string' | 'number' | 'date' | 'boolean' | 'unknown';
  nullPct: number;
  uniquePct: number;
  minValue: string;
  maxValue: string;
  sampleValues: string[];
}

export interface ProfileSchema {
  columns: ProfileColumn[];
  rowCount: number;
  schemaHash: string;
  capturedAt: string;
}

export interface SchemaDriftColumn {
  name: string;
  change: 'added' | 'removed' | 'type_changed' | 'unchanged';
  oldType?: string;
  newType?: string;
}

export interface SchemaDrift {
  hasDrift: boolean;
  checkedAt: string;
  previous: ProfileSchema | null;
  current: ProfileSchema | null;
  changes: SchemaDriftColumn[];
}

export interface ProfileRun {
  id: string;
  profiledAt: string;
  rowCount: number;
  duration: number; // ms
  schemaHash: string;
  status: 'success' | 'failed';
  errorMessage?: string;
}

export interface MappingTemplate {
  id: string;
  name: string;
  referenceProfileId: string;
  amountProfileId: string;
  mappings: { targetField: string; referenceColumn: string; amountColumn: string }[];
  createdAt: string;
}

export interface SourceProfile {
  id: string;
  name: string;
  description: string;
  type: SourceType;
  tags: string[];
  owner: string;
  active: boolean;
  config: SourceConfig;
  lastTestedAt?: string;
  lastTestSuccess?: boolean;
  lastTestLatencyMs?: number;
  lastProfiledAt?: string;
  lastRowCount?: number;
  errorRate?: number;
  rowCountHistory?: number[]; // sparkline data (last 7 points)
  currentSchema?: ProfileSchema;
  drift?: SchemaDrift;
  profileHistory?: ProfileRun[];
  mappingTemplates?: MappingTemplate[];
  createdAt: string;
  updatedAt: string;
  healthStatus?: SourceHealthStatus;
}

// ─── Exception Workflow System ────────────────────────────────────────────────

export type ExceptionCategory =
  | 'amount_mismatch'
  | 'missing_entry'
  | 'duplicate'
  | 'timing'
  | 'fx_rate'
  | 'counterparty';

export type ExceptionPriority = 'critical' | 'high' | 'medium' | 'low';

export type NoteVisibility = 'internal' | 'external';

export interface ExceptionAttachment {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
  url: string;
}

export interface ExceptionComment {
  id: string;
  exceptionId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  visibility: NoteVisibility;
  mentions: string[]; // user IDs mentioned
  attachments: ExceptionAttachment[];
  createdAt: string;
  editedAt?: string;
}

export interface ExceptionTimelineEvent {
  id: string;
  exceptionId: string;
  type:
    | 'created'
    | 'assigned'
    | 'reassigned'
    | 'status_changed'
    | 'priority_changed'
    | 'comment_added'
    | 'escalated'
    | 'resolved'
    | 'rejected'
    | 'attachment_added';
  actorId: string;
  actorName: string;
  description: string;
  metadata?: Record<string, string>;
  createdAt: string;
}

export interface RelatedTransaction {
  id: string;
  runId: string;
  side: 'reference' | 'amount';
  transactionId: string;
  amount: number;
  currency: string;
  valueDate: string;
  counterparty?: string;
  description?: string;
  matchConfidence?: number;
}

export interface ExceptionResolution {
  type: 'write_off' | 'adjustment' | 'manual_match' | 'duplicate_removal' | 'timing_difference' | 'data_error';
  justification: string;
  evidenceAttachments: ExceptionAttachment[];
  resolvedBy: string;
  resolvedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface WorkflowException {
  id: string;
  runId: string;
  runName: string;
  category: ExceptionCategory;
  priority: ExceptionPriority;
  status: ExceptionStatus;
  title: string;
  description: string;

  // Financial details
  referenceAmount?: number;
  amountSideAmount?: number;
  variance?: number;
  currency: string;
  counterparty?: string;

  // Assignment
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatar?: string;
  teamId?: string;
  teamName?: string;

  // SLA
  slaDueAt: string;
  slaBreached: boolean;
  ageHours: number;

  // Related data
  relatedTransactions: RelatedTransaction[];
  comments: ExceptionComment[];
  timeline: ExceptionTimelineEvent[];
  resolution?: ExceptionResolution;

  // Meta
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

// ─── Nostro Accounts ──────────────────────────────────────────────────────────

export type NostroAccountHealth = 'reconciled' | 'breaks_detected' | 'pending_review';
export type SwiftMsgType = 'MT202' | 'MT210' | 'MT900' | 'MT910' | 'MT940' | 'MT950';

export interface NostroAccount {
  id: string;
  accountNumber: string;
  accountName: string;
  currency: string;
  counterpartyBank: string;
  bic: string;
  currentBalance: number;
  pendingBalance: number;       // balance including pending items
  overdraftLimit: number;
  health: NostroAccountHealth;
  pendingItemsCount: number;
  breaksCount: number;
  lastReconciled: string;
  lastStatementDate: string;
  openingBalance: number;
  closingBalance: number;
  totalDebits: number;
  totalCredits: number;
  country: string;
}

export interface NostroTransaction {
  id: string;
  accountId: string;
  swiftRef: string;
  msgType: SwiftMsgType;
  valueDate: string;
  bookingDate: string;
  debit: number | null;
  credit: number | null;
  runningBalance: number;
  currency: string;
  counterparty: string;
  description: string;
  status: 'matched' | 'unmatched' | 'pending' | 'queried';
  reconciliationRef?: string;
}

// ─── Team Management ──────────────────────────────────────────────────────────

export interface ExceptionTeam {
  id: string;
  name: string;
  description: string;
  specializations: ExceptionCategory[];
  capacityLimit: number; // max concurrent assignments
  members: TeamMember[];
  currentLoad: number; // sum of assigned exceptions
  createdAt: string;
  updatedAt: string;
  color: string; // for UI display
}

// ─── Assignment Rules Engine ──────────────────────────────────────────────────

export type AssignmentMethod = 'specific_user' | 'specific_team' | 'round_robin' | 'load_balanced';

export interface AssignmentCondition {
  field: 'category' | 'priority' | 'currency' | 'amount_min' | 'amount_max' | 'counterparty' | 'run_id';
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'in';
  value: string;
}

export interface AssignmentRule {
  id: string;
  name: string;
  description: string;
  active: boolean;
  priority: number; // lower = evaluated first
  conditions: AssignmentCondition[];
  conditionLogic: 'AND' | 'OR';
  assignmentMethod: AssignmentMethod;
  targetUserId?: string;
  targetUserName?: string;
  targetTeamId?: string;
  targetTeamName?: string;
  appliedCount: number; // how many exceptions matched
  createdAt: string;
  updatedAt: string;
}
