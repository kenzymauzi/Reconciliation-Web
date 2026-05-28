/**
 * adminService — users, webhooks, connection_profiles, batch_schedules, team_members
 */
import { supabase } from '@/services/supabase-client';
import type {
  User, Webhook, ConnectionProfile, BatchSchedule, TeamMember,
} from '@/types/types';

// ── user_profiles ─────────────────────────────────────────────────────────────
function mapUser(r: Record<string, unknown>): User {
  return {
    id:         r.id          as string,
    name:       r.name        as string,
    email:      r.email       as string,
    role:       r.role        as User['role'],
    avatar:     (r.avatar     as string) ?? undefined,
    department: (r.department as string) ?? undefined,
    lastLogin:  (r.last_login as string) ?? undefined,
    active:     r.active      as boolean,
  };
}

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .order('name')
    .limit(100);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapUser);
}

export async function updateUserRole(id: string, role: User['role']): Promise<void> {
  const { error } = await supabase
    .from('user_profiles')
    .update({ role })
    .eq('id', id);
  if (error) throw error;
}

export async function toggleUserActive(id: string, active: boolean): Promise<void> {
  const { error } = await supabase
    .from('user_profiles')
    .update({ active })
    .eq('id', id);
  if (error) throw error;
}

// ── webhooks ──────────────────────────────────────────────────────────────────
function mapWebhook(r: Record<string, unknown>): Webhook {
  return {
    id:            r.id             as string,
    name:          r.name           as string,
    url:           r.url            as string,
    events:        (r.events        as string[]) ?? [],
    active:        r.active         as boolean,
    authType:      r.auth_type      as Webhook['authType'],
    lastTriggered: (r.last_triggered as string) ?? undefined,
    successCount:  Number(r.success_count ?? 0),
    failureCount:  Number(r.failure_count ?? 0),
  };
}

export async function getWebhooks(): Promise<Webhook[]> {
  const { data, error } = await supabase
    .from('webhooks')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapWebhook);
}

export async function toggleWebhook(id: string, active: boolean): Promise<void> {
  const { error } = await supabase
    .from('webhooks')
    .update({ active })
    .eq('id', id);
  if (error) throw error;
}

// ── connection_profiles ───────────────────────────────────────────────────────
function mapConnection(r: Record<string, unknown>): ConnectionProfile {
  return {
    id:              r.id                 as string,
    name:            r.name               as string,
    type:            r.type               as ConnectionProfile['type'],
    host:            r.host               as string,
    port:            r.port != null ? Number(r.port) : undefined,
    username:        (r.username          as string) ?? undefined,
    active:          r.active             as boolean,
    lastTestedAt:    (r.last_tested_at    as string) ?? null,
    lastTestSuccess: (r.last_test_success as boolean) ?? null,
    lastSync:        (r.last_sync         as string) ?? undefined,
    createdAt:       r.created_at         as string,
  };
}

export async function getConnectionProfiles(): Promise<ConnectionProfile[]> {
  const { data, error } = await supabase
    .from('connection_profiles')
    .select('*')
    .order('name')
    .limit(50);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapConnection);
}

// ── batch_schedules ───────────────────────────────────────────────────────────
function mapSchedule(r: Record<string, unknown>): BatchSchedule {
  return {
    id:        r.id         as string,
    name:      r.name       as string,
    cron:      r.cron       as string,
    sourceA:   r.source_a   as string,
    sourceB:   r.source_b   as string,
    active:    r.active     as boolean,
    status:    r.status     as BatchSchedule['status'],
    frequency: (r.frequency as string) ?? undefined,
    matchRate: r.match_rate != null ? Number(r.match_rate) : undefined,
    lastRun:   (r.last_run  as string) ?? undefined,
    nextRun:   r.next_run   as string,
  };
}

export async function getBatchSchedules(): Promise<BatchSchedule[]> {
  const { data, error } = await supabase
    .from('batch_schedules')
    .select('*')
    .order('next_run')
    .limit(50);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapSchedule);
}

export async function toggleSchedule(id: string, active: boolean): Promise<void> {
  const status = active ? 'active' : 'paused';
  const { error } = await supabase
    .from('batch_schedules')
    .update({ active, status })
    .eq('id', id);
  if (error) throw error;
}

// ── team_members ──────────────────────────────────────────────────────────────
function mapTeamMember(r: Record<string, unknown>): TeamMember {
  return {
    id:                  r.id                    as string,
    name:                r.name                  as string,
    role:                r.role                  as string,
    email:               r.email                 as string,
    avatar:              (r.avatar               as string) ?? undefined,
    department:          (r.department           as string) ?? undefined,
    openExceptions:      Number(r.open_exceptions),
    resolvedToday:       Number(r.resolved_today),
    avgResolutionHours:  Number(r.avg_resolution_hours),
    active:              r.active                as boolean,
  };
}

export async function getTeamMembers(): Promise<TeamMember[]> {
  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .order('name')
    .limit(50);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mapTeamMember);
}
