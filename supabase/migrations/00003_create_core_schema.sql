
CREATE TYPE run_status         AS ENUM ('pending','running','completed','failed','paused');
CREATE TYPE run_type           AS ENUM ('standard','nostro','batch');
CREATE TYPE exception_severity AS ENUM ('critical','high','medium','low');
CREATE TYPE exception_status   AS ENUM ('open','assigned','in_progress','in_review','pending_approval','resolved','escalated','rejected');
CREATE TYPE action_type        AS ENUM ('write_off','adjustment','manual_match','escalate','reverse');
CREATE TYPE approval_status_e  AS ENUM ('pending','approved','rejected','delegated');
CREATE TYPE alert_severity     AS ENUM ('critical','warning','info');
CREATE TYPE connection_type    AS ENUM ('sftp','ftp','api','s3','database','swift','email');
CREATE TYPE nostro_health      AS ENUM ('reconciled','breaks_detected','pending_review');
CREATE TYPE swift_msg_type     AS ENUM ('MT202','MT210','MT900','MT910','MT940','MT950');
CREATE TYPE tx_source          AS ENUM ('ledger','nostro','swift');
CREATE TYPE tx_status          AS ENUM ('matched','unmatched','exception','suspense');
CREATE TYPE nostro_tx_status   AS ENUM ('matched','unmatched','pending','queried');

CREATE TABLE user_profiles (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  email       text NOT NULL,
  role        user_role NOT NULL DEFAULT 'analyst',
  avatar      text,
  department  text,
  last_login  timestamptz,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_users" ON user_profiles FOR SELECT USING (true);
CREATE POLICY "auth_write_users"  ON user_profiles FOR ALL TO authenticated USING (true);

CREATE TABLE recon_runs (
  id                  text PRIMARY KEY,
  name                text NOT NULL,
  status              run_status NOT NULL DEFAULT 'pending',
  type                run_type   NOT NULL DEFAULT 'standard',
  match_rate          numeric(5,2) NOT NULL DEFAULT 0,
  total_transactions  int NOT NULL DEFAULT 0,
  matched             int NOT NULL DEFAULT 0,
  unmatched           int NOT NULL DEFAULT 0,
  exceptions          int NOT NULL DEFAULT 0,
  suspense            int NOT NULL DEFAULT 0,
  variance            numeric(18,2) NOT NULL DEFAULT 0,
  currency            text NOT NULL DEFAULT 'USD',
  source_a            text NOT NULL,
  source_b            text NOT NULL,
  strategy            text NOT NULL,
  progress            int NOT NULL DEFAULT 0,
  tags                text[],
  created_by          text NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  completed_at        timestamptz
);
ALTER TABLE recon_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_runs" ON recon_runs FOR SELECT USING (true);
CREATE POLICY "auth_write_runs"  ON recon_runs FOR ALL TO authenticated USING (true);

CREATE TABLE transactions (
  id                      text PRIMARY KEY,
  run_id                  text REFERENCES recon_runs(id) ON DELETE CASCADE,
  reference               text NOT NULL,
  amount                  numeric(18,2) NOT NULL,
  currency                text NOT NULL DEFAULT 'USD',
  value_date              date NOT NULL,
  description             text,
  counterparty            text,
  source                  tx_source NOT NULL,
  status                  tx_status NOT NULL DEFAULT 'unmatched',
  match_confidence        numeric(5,2),
  matched_transaction_id  text,
  account_id              text,
  bic                     text,
  created_at              timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_transactions" ON transactions FOR SELECT USING (true);
CREATE POLICY "auth_write_transactions"  ON transactions FOR ALL TO authenticated USING (true);
CREATE INDEX idx_transactions_run_id ON transactions(run_id);
CREATE INDEX idx_transactions_status  ON transactions(status);

CREATE TABLE exceptions (
  id              text PRIMARY KEY,
  run_id          text REFERENCES recon_runs(id) ON DELETE CASCADE,
  transaction_id  text,
  title           text NOT NULL,
  description     text,
  severity        exception_severity NOT NULL DEFAULT 'medium',
  status          exception_status   NOT NULL DEFAULT 'open',
  assignee_id     text,
  assignee_name   text,
  amount          numeric(18,2) NOT NULL,
  currency        text NOT NULL DEFAULT 'USD',
  tags            text[],
  ai_suggestion   text,
  attachments     int NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  resolved_at     timestamptz
);
ALTER TABLE exceptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_exceptions" ON exceptions FOR SELECT USING (true);
CREATE POLICY "auth_write_exceptions"  ON exceptions FOR ALL TO authenticated USING (true);
CREATE INDEX idx_exceptions_run_id   ON exceptions(run_id);
CREATE INDEX idx_exceptions_status   ON exceptions(status);
CREATE INDEX idx_exceptions_severity ON exceptions(severity);

CREATE TABLE exception_actions (
  id             text PRIMARY KEY,
  exception_id   text REFERENCES exceptions(id) ON DELETE CASCADE,
  run_id         text,
  type           action_type        NOT NULL,
  status         approval_status_e  NOT NULL DEFAULT 'pending',
  requested_by   text NOT NULL,
  requested_at   timestamptz NOT NULL DEFAULT now(),
  reviewed_by    text,
  reviewed_at    timestamptz,
  amount         numeric(18,2) NOT NULL,
  currency       text NOT NULL DEFAULT 'USD',
  justification  text NOT NULL,
  notes          text
);
ALTER TABLE exception_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_actions" ON exception_actions FOR SELECT USING (true);
CREATE POLICY "auth_write_actions"  ON exception_actions FOR ALL TO authenticated USING (true);

CREATE TABLE approvals (
  id              text PRIMARY KEY,
  action_id       text REFERENCES exception_actions(id) ON DELETE CASCADE,
  type            action_type        NOT NULL,
  requested_by    text NOT NULL,
  requested_at    timestamptz NOT NULL DEFAULT now(),
  amount          numeric(18,2) NOT NULL,
  currency        text NOT NULL DEFAULT 'USD',
  status          approval_status_e  NOT NULL DEFAULT 'pending',
  priority        exception_severity NOT NULL DEFAULT 'medium',
  exception_id    text,
  run_id          text,
  justification   text NOT NULL,
  due_date        timestamptz
);
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_approvals" ON approvals FOR SELECT USING (true);
CREATE POLICY "auth_write_approvals"  ON approvals FOR ALL TO authenticated USING (true);

CREATE TABLE suspense_items (
  id              text PRIMARY KEY,
  transaction_id  text,
  run_id          text REFERENCES recon_runs(id) ON DELETE CASCADE,
  amount          numeric(18,2) NOT NULL,
  currency        text NOT NULL DEFAULT 'USD',
  ageing_days     int NOT NULL DEFAULT 0,
  assignee_id     text,
  assignee_name   text,
  status          text NOT NULL DEFAULT 'pending',
  category        text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  resolved_at     timestamptz
);
ALTER TABLE suspense_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_suspense" ON suspense_items FOR SELECT USING (true);
CREATE POLICY "auth_write_suspense"  ON suspense_items FOR ALL TO authenticated USING (true);

CREATE TABLE workflow_templates (
  id              text PRIMARY KEY,
  name            text NOT NULL,
  description     text,
  trigger_type    text NOT NULL,
  stages          int NOT NULL DEFAULT 1,
  approvers       text[],
  active          boolean NOT NULL DEFAULT true,
  usage_count     int NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  last_triggered  timestamptz
);
ALTER TABLE workflow_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_workflows" ON workflow_templates FOR SELECT USING (true);
CREATE POLICY "auth_write_workflows"  ON workflow_templates FOR ALL TO authenticated USING (true);

CREATE TABLE connection_profiles (
  id                   text PRIMARY KEY,
  name                 text NOT NULL,
  type                 connection_type NOT NULL,
  host                 text NOT NULL,
  port                 int,
  username             text,
  active               boolean NOT NULL DEFAULT true,
  last_tested_at       timestamptz,
  last_test_success    boolean,
  last_sync            timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE connection_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_connections" ON connection_profiles FOR SELECT USING (true);
CREATE POLICY "auth_write_connections"  ON connection_profiles FOR ALL TO authenticated USING (true);

CREATE TABLE batch_schedules (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  cron        text NOT NULL,
  source_a    text NOT NULL,
  source_b    text NOT NULL,
  active      boolean NOT NULL DEFAULT true,
  status      text NOT NULL DEFAULT 'active',
  frequency   text,
  match_rate  numeric(5,2),
  last_run    timestamptz,
  next_run    timestamptz NOT NULL
);
ALTER TABLE batch_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_schedules" ON batch_schedules FOR SELECT USING (true);
CREATE POLICY "auth_write_schedules"  ON batch_schedules FOR ALL TO authenticated USING (true);

CREATE TABLE audit_events (
  id           text PRIMARY KEY,
  timestamp    timestamptz NOT NULL DEFAULT now(),
  user_id      text NOT NULL,
  user_name    text NOT NULL,
  action       text NOT NULL,
  resource     text NOT NULL,
  resource_id  text,
  severity     alert_severity NOT NULL DEFAULT 'info',
  details      text,
  ip           text,
  entity_type  text,
  entity_id    text
);
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_audit" ON audit_events FOR SELECT USING (true);
CREATE POLICY "auth_write_audit"  ON audit_events FOR ALL TO authenticated USING (true);
CREATE INDEX idx_audit_timestamp ON audit_events(timestamp DESC);

CREATE TABLE webhooks (
  id               text PRIMARY KEY,
  name             text NOT NULL,
  url              text NOT NULL,
  events           text[],
  active           boolean NOT NULL DEFAULT true,
  auth_type        text NOT NULL DEFAULT 'none',
  last_triggered   timestamptz,
  success_count    int NOT NULL DEFAULT 0,
  failure_count    int NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_webhooks" ON webhooks FOR SELECT USING (true);
CREATE POLICY "auth_write_webhooks"  ON webhooks FOR ALL TO authenticated USING (true);

CREATE TABLE nostro_accounts (
  id                   text PRIMARY KEY,
  account_number       text NOT NULL,
  account_name         text NOT NULL,
  currency             text NOT NULL,
  counterparty_bank    text NOT NULL,
  bic                  text NOT NULL,
  current_balance      numeric(18,2) NOT NULL DEFAULT 0,
  pending_balance      numeric(18,2) NOT NULL DEFAULT 0,
  overdraft_limit      numeric(18,2) NOT NULL DEFAULT 0,
  health               nostro_health NOT NULL DEFAULT 'pending_review',
  pending_items_count  int NOT NULL DEFAULT 0,
  breaks_count         int NOT NULL DEFAULT 0,
  last_reconciled      timestamptz,
  last_statement_date  timestamptz,
  opening_balance      numeric(18,2) NOT NULL DEFAULT 0,
  closing_balance      numeric(18,2) NOT NULL DEFAULT 0,
  total_debits         numeric(18,2) NOT NULL DEFAULT 0,
  total_credits        numeric(18,2) NOT NULL DEFAULT 0,
  country              text NOT NULL
);
ALTER TABLE nostro_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_nostro_accounts" ON nostro_accounts FOR SELECT USING (true);
CREATE POLICY "auth_write_nostro_accounts"  ON nostro_accounts FOR ALL TO authenticated USING (true);

CREATE TABLE nostro_transactions (
  id                  text PRIMARY KEY,
  account_id          text REFERENCES nostro_accounts(id) ON DELETE CASCADE,
  swift_ref           text NOT NULL,
  msg_type            swift_msg_type NOT NULL DEFAULT 'MT940',
  value_date          date NOT NULL,
  booking_date        date NOT NULL,
  debit               numeric(18,2),
  credit              numeric(18,2),
  running_balance     numeric(18,2) NOT NULL DEFAULT 0,
  currency            text NOT NULL,
  counterparty        text NOT NULL,
  description         text,
  status              nostro_tx_status NOT NULL DEFAULT 'pending',
  reconciliation_ref  text,
  created_at          timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE nostro_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_nostro_tx" ON nostro_transactions FOR SELECT USING (true);
CREATE POLICY "auth_write_nostro_tx"  ON nostro_transactions FOR ALL TO authenticated USING (true);
CREATE INDEX idx_nostro_tx_account ON nostro_transactions(account_id);

CREATE TABLE nostro_alerts (
  id           text PRIMARY KEY,
  account_id   text REFERENCES nostro_accounts(id) ON DELETE CASCADE,
  title        text NOT NULL,
  message      text NOT NULL,
  severity     alert_severity NOT NULL DEFAULT 'info',
  acknowledged boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE nostro_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_alerts" ON nostro_alerts FOR SELECT USING (true);
CREATE POLICY "auth_write_alerts"  ON nostro_alerts FOR ALL TO authenticated USING (true);

CREATE TABLE team_members (
  id                    text PRIMARY KEY,
  name                  text NOT NULL,
  role                  text NOT NULL,
  email                 text NOT NULL,
  avatar                text,
  department            text,
  open_exceptions       int NOT NULL DEFAULT 0,
  resolved_today        int NOT NULL DEFAULT 0,
  avg_resolution_hours  numeric(6,2) NOT NULL DEFAULT 0,
  active                boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_team" ON team_members FOR SELECT USING (true);
CREATE POLICY "auth_write_team"  ON team_members FOR ALL TO authenticated USING (true);

CREATE TABLE chart_data (
  key         text PRIMARY KEY,
  data        jsonb NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE chart_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_chart_data" ON chart_data FOR SELECT USING (true);
CREATE POLICY "auth_write_chart_data"  ON chart_data FOR ALL TO authenticated USING (true);
