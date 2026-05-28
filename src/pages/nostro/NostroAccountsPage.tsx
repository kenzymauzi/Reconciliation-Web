// @ts-nocheck
import { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  SmartPagination, FilterChips, VolumeBanner,
  type FilterChip,
} from '@/components/ui/smart-pagination';

import type { NostroAccount, NostroTransaction, SwiftMsgType } from '@/types/types';
import { cn } from '@/lib/utils';
import { useNostroAccounts, useNostroTransactions } from '@/hooks/useNostro';
import {
  Building2, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
  Clock, Search, Download, RefreshCw, MoreVertical, Eye,
  Globe, ArrowDownRight, ArrowUpRight, ShieldAlert, Database,
  Zap, Activity, CreditCard, Target, BarChart3, Bell,
  MessageSquare, ChevronDown, ChevronRight, UserCheck, Layers,
  FileText, UserCircle, CheckCheck, XCircle, Send, FileCode2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Constants & Config ───────────────────────────────────────────────────────

const CURRENCY_FLAGS: Record<string, string> = {
  USD: '🇺🇸', EUR: '🇪🇺', GBP: '🇬🇧', JPY: '🇯🇵', SGD: '🇸🇬', CHF: '🇨🇭',
};

const HEALTH_CFG: Record<NostroAccount['health'], { label: string; color: string; bg: string; dot: string; Icon: React.FC<{ className?: string }> }> = {
  reconciled:      { label: 'Reconciled',      color: 'text-emerald-400', bg: 'bg-emerald-400/10', dot: 'bg-emerald-400', Icon: CheckCircle2 },
  breaks_detected: { label: 'Breaks Detected', color: 'text-destructive', bg: 'bg-destructive/10', dot: 'bg-destructive', Icon: AlertTriangle },
  pending_review:  { label: 'Pending Review',  color: 'text-amber-400',   bg: 'bg-amber-400/10',   dot: 'bg-amber-400',  Icon: Clock },
};

const TX_STATUS_CFG: Record<NostroTransaction['status'], { label: string; color: string; bg: string }> = {
  matched:   { label: 'Matched',   color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  unmatched: { label: 'Unmatched', color: 'text-destructive', bg: 'bg-destructive/10' },
  pending:   { label: 'Pending',   color: 'text-amber-400',   bg: 'bg-amber-400/10'   },
  queried:   { label: 'Queried',   color: 'text-blue-400',    bg: 'bg-blue-400/10'    },
};

const MSG_TYPE_CFG: Record<SwiftMsgType, { label: string; color: string; bg: string; desc: string }> = {
  MT202: { label: 'MT202', color: 'text-primary',       bg: 'bg-primary/10',       desc: 'Financial Inst Transfer' },
  MT210: { label: 'MT210', color: 'text-emerald-400',   bg: 'bg-emerald-400/10',   desc: 'Notice to Receive'       },
  MT900: { label: 'MT900', color: 'text-destructive',   bg: 'bg-destructive/10',   desc: 'Debit Confirmation'      },
  MT910: { label: 'MT910', color: 'text-amber-400',     bg: 'bg-amber-400/10',     desc: 'Credit Confirmation'     },
  MT940: { label: 'MT940', color: 'text-muted-foreground', bg: 'bg-muted',         desc: 'Customer Statement'      },
  MT950: { label: 'MT950', color: 'text-purple-400',    bg: 'bg-purple-400/10',    desc: 'Statement Message'       },
};

const BREAK_SEV_CFG: Record<string, { color: string; bg: string; dot: string }> = {
  critical: { color: 'text-destructive', bg: 'bg-destructive/10', dot: 'bg-destructive' },
  high:     { color: 'text-orange-400',  bg: 'bg-orange-400/10',  dot: 'bg-orange-400'  },
  medium:   { color: 'text-amber-400',   bg: 'bg-amber-400/10',   dot: 'bg-amber-400'   },
  low:      { color: 'text-muted-foreground', bg: 'bg-muted',     dot: 'bg-muted-foreground' },
};

// Simulated totals (real app: API metadata)
const SIM_TOTAL_ACCOUNTS = 47;
const SIM_TOTAL_TX       = 4_820_000;
const SIM_OPEN_BREAKS    = 312;
const SIM_SLA_BREACHED   = 28;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtAmt(n: number, ccy?: string) {
  const pfx = ccy ? `${ccy} ` : '';
  if (Math.abs(n) >= 1_000_000_000) return `${pfx}${(n / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(n) >= 1_000_000)     return `${pfx}${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000)         return `${pfx}${(n / 1_000).toFixed(1)}K`;
  return `${pfx}${n.toLocaleString()}`;
}

function fmtV(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function handleAsyncExport(entity: string, count: number) {
  if (count > 10_000) {
    toast.info(`Exporting ${fmtV(count)} ${entity}`, {
      description: 'Large export queued. You will receive an email when ready.',
      duration: 6000,
    });
  } else {
    toast.success(`Exporting ${fmtV(count)} ${entity}…`);
  }
}

// ─── Simulated supplementary data ────────────────────────────────────────────

interface BreakItem {
  id: string; accountId: string; accountName: string; currency: string; bic: string;
  category: string; severity: string; variance: number; ageHours: number;
  status: string; assignee?: string; raisedAt: string; slaDueAt: string;
  slaBreached: boolean;
}


// Intraday balance data (simulated hourly)
const intradayData = Array.from({ length: 13 }, (_, i) => ({
  hour: `${8 + i}:00`,
  balance: 45_000_000 + Math.round((Math.sin(i * 0.8) * 8_000_000) + (Math.random() - 0.5) * 2_000_000),
  threshold: 10_000_000,
}));


// Break aging buckets
const breakAging = [
  { range: '< 1h',   critical: 2, high: 5, medium: 8,  low: 12 },
  { range: '1–4h',   critical: 4, high: 9, medium: 14, low: 20 },
  { range: '4–12h',  critical: 7, high: 12, medium: 18, low: 15 },
  { range: '12–24h', critical: 3, high: 8, medium: 11, low: 9  },
  { range: '> 24h',  critical: 6, high: 4, medium: 6,  low: 4  },
];

// Weekly reconciliation rate
const weeklyRecRate = [
  { day: 'Mon', rate: 97.2, breaks: 58 },
  { day: 'Tue', rate: 98.1, breaks: 42 },
  { day: 'Wed', rate: 96.8, breaks: 74 },
  { day: 'Thu', rate: 98.7, breaks: 31 },
  { day: 'Fri', rate: 97.4, breaks: 55 },
  { day: 'Sat', rate: 99.2, breaks: 14 },
  { day: 'Sun', rate: 99.5, breaks: 8  },
];


// ─── Sub-components ───────────────────────────────────────────────────────────

function HealthBadge({ health }: { health: NostroAccount['health'] }) {
  const cfg = HEALTH_CFG[health];
  const Icon = cfg.Icon;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>
      <Icon className="w-3 h-3" />{cfg.label}
    </span>
  );
}

function KpiCard({
  label, value, sub, colorClass, Icon, trend, alert,
}: {
  label: string; value: string | number; sub?: string;
  colorClass: string; Icon: React.FC<{ className?: string }>;
  trend?: 'up' | 'down'; alert?: boolean;
}) {
  return (
    <Card className={cn('h-full', alert && 'border-destructive/40')}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={cn('text-2xl font-bold tabular-nums mt-0.5', colorClass)}>
              {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
          </div>
          <div className={cn('w-9 h-9 rounded-full flex items-center justify-center shrink-0', alert ? 'bg-destructive/10' : 'bg-muted/40')}>
            <Icon className={cn('w-4 h-4', colorClass)} />
          </div>
        </div>
        {trend && (
          <div className={cn('flex items-center gap-1 mt-2 text-xs', trend === 'up' ? 'text-emerald-400' : 'text-destructive')}>
            {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{trend === 'up' ? '↑ improving vs yesterday' : '↓ declining vs yesterday'}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MsgTypeBadge({ msgType }: { msgType: SwiftMsgType }) {
  const cfg = MSG_TYPE_CFG[msgType];
  return <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded', cfg.bg, cfg.color)}>{cfg.label}</span>;
}

// Overdraft utilization bar
function OverdraftBar({ balance, limit }: { balance: number; limit: number }) {
  if (limit <= 0) return <span className="text-xs text-muted-foreground">—</span>;
  const used = Math.max(0, -balance);
  const pct  = Math.min(100, (used / limit) * 100);
  const color = pct > 90 ? 'bg-destructive' : pct > 60 ? 'bg-amber-400' : 'bg-emerald-400';
  return (
    <div className="w-full min-w-[80px]">
      <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
        <span>{pct.toFixed(0)}% used</span>
        <span>{fmtAmt(limit)}</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── Expandable Account Row ───────────────────────────────────────────────────

function AccountExpandedPanel({ account, onInvestigateBreaks, onExport }: { account: NostroAccount; onInvestigateBreaks: (accountId: string) => void; onExport: () => void }) {
  const txs = mockNostroTransactions.filter(t => t.accountId === account.id);
  const hist = mockAccountBalanceHistory[account.id] ?? [];
  const totalDebits  = txs.reduce((s, t) => s + (t.debit  ?? 0), 0);
  const totalCredits = txs.reduce((s, t) => s + (t.credit ?? 0), 0);
  const unmatched    = txs.filter(t => t.status === 'unmatched').length;
  const pending      = txs.filter(t => t.status === 'pending').length;
  const balChange    = account.closingBalance - account.openingBalance;

  return (
    <tr>
      <td colSpan={10} className="bg-muted/5 border-b border-border px-4 py-5">
        <div className="space-y-4">
          {/* Meta header */}
          <div className="flex flex-wrap items-center gap-3 justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xl">{CURRENCY_FLAGS[account.currency] ?? '🏦'}</span>
              <div>
                <p className="text-sm font-semibold text-foreground">{account.accountName}</p>
                <p className="text-xs text-muted-foreground font-mono">{account.accountNumber} · {account.bic} · {account.country}</p>
              </div>
              <HealthBadge health={account.health} />
              <Badge variant="outline" className="text-xs">{account.currency}</Badge>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success('Reconciliation triggered')}>
                <RefreshCw className="w-3 h-3 mr-1.5" />Reconcile Now
              </Button>
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onExport}>
                <Download className="w-3 h-3 mr-1.5" />Export
              </Button>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link to="/preswift/nostro/runs"><Eye className="w-3 h-3 mr-1.5" />View Runs</Link>
              </Button>
            </div>
          </div>

          {/* Mini KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { k: 'Opening Balance', v: fmtAmt(account.openingBalance, account.currency), c: 'text-foreground' },
              { k: 'Closing Balance', v: fmtAmt(account.closingBalance, account.currency), c: balChange >= 0 ? 'text-emerald-400' : 'text-destructive' },
              { k: 'Total Debits',    v: fmtAmt(totalDebits, account.currency),            c: 'text-destructive' },
              { k: 'Total Credits',   v: fmtAmt(totalCredits, account.currency),           c: 'text-emerald-400' },
              { k: 'Unmatched Tx',    v: unmatched.toLocaleString(),                       c: unmatched > 0 ? 'text-amber-400' : 'text-emerald-400' },
            ].map(({ k, v, c }) => (
              <div key={k} className="bg-background border border-border rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground">{k}</p>
                <p className={cn('text-sm font-bold tabular-nums mt-0.5', c)}>{v}</p>
              </div>
            ))}
          </div>

          {/* Balance sparkline + SWIFT breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">Balance History (14 days)</p>
              <div className="h-32 w-full min-w-0 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hist} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id={`aGrad${account.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="hsl(var(--border))" />
                    <YAxis tickFormatter={v => fmtAmt(v)} tick={{ fontSize: 9 }} stroke="hsl(var(--border))" width={44} />
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 10 }} formatter={(v: number) => [fmtAmt(v, account.currency), 'Balance']} />
                    <Area type="monotone" dataKey="balance" stroke="hsl(var(--primary))" fill={`url(#aGrad${account.id})`} strokeWidth={1.5} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">SWIFT Messages ({txs.length} total · {pending} pending · {unmatched} unmatched)</p>
              <div className="space-y-1.5">
                {(['MT202', 'MT210', 'MT900', 'MT910'] as SwiftMsgType[]).map(m => {
                  const cnt     = txs.filter(t => t.msgType === m).length;
                  const matched = txs.filter(t => t.msgType === m && t.status === 'matched').length;
                  const pct     = cnt > 0 ? Math.round((matched / cnt) * 100) : 0;
                  const cfg     = MSG_TYPE_CFG[m];
                  return (
                    <div key={m} className="flex items-center gap-2">
                      <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded w-12 text-center shrink-0', cfg.bg, cfg.color)}>{m}</span>
                      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary/60 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[10px] text-muted-foreground tabular-nums w-16 text-right shrink-0">{matched}/{cnt} ({pct}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Breaks summary if any */}
          {account.breaksCount > 0 && (
            <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span><span className="font-semibold">{account.breaksCount} break{account.breaksCount > 1 ? 's' : ''} detected</span> — {account.pendingItemsCount} pending items · Last reconciled {new Date(account.lastReconciled).toLocaleDateString()}</span>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs text-amber-400 border border-amber-400/30 hover:bg-amber-400/10" onClick={() => onInvestigateBreaks(account.id)}>
                Investigate
              </Button>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}


// ─── Transaction Detail Dialog ────────────────────────────────────────────────

type SwiftQueueItem = {
  id: string; swiftRef: string; msgType: SwiftMsgType; valueDate: string;
  debit?: number | null; credit?: number | null; counterparty: string; accountId: string;
  queueStatus: 'pending' | 'processing' | 'delivered' | 'failed';
  priority: 'urgent' | 'normal' | 'low'; retries: number;
};

function TransactionDetailDialog({
  tx, onClose,
}: { tx: NostroTransaction | null; onClose: () => void }) {
  if (!tx) return null;
  const acc    = mockNostroAccounts.find(a => a.id === tx.accountId);
  const stc    = TX_STATUS_CFG[tx.status];
  const msgCfg = MSG_TYPE_CFG[tx.msgType];
  return (
    <Dialog open={!!tx} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            Transaction Detail
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          {/* Status + type */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn('inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full', stc.bg, stc.color)}>{stc.label}</span>
            <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded', msgCfg.bg, msgCfg.color)}>{msgCfg.label}</span>
            <span className="text-xs text-muted-foreground">{msgCfg.desc}</span>
          </div>

          {/* Key fields grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'SWIFT Reference', value: tx.swiftRef,   mono: true },
              { label: 'Value Date',      value: tx.valueDate,  mono: false },
              { label: 'Account',         value: acc?.accountName ?? tx.accountId, mono: false },
              { label: 'Currency',        value: acc?.currency ?? '—', mono: false },
              { label: 'Counterparty',    value: tx.counterparty,      mono: false },
              { label: 'Message Type',    value: `${tx.msgType} — ${msgCfg.desc}`, mono: false },
            ].map(r => (
              <div key={r.label} className="bg-muted/20 rounded-md p-2.5 border border-border/50">
                <p className="text-[10px] text-muted-foreground">{r.label}</p>
                <p className={cn('text-sm font-medium mt-0.5 break-words', r.mono && 'font-mono text-xs')}>{r.value}</p>
              </div>
            ))}
          </div>

          {/* Amounts */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-destructive/10 rounded-md p-2.5 border border-destructive/20">
              <p className="text-[10px] text-muted-foreground">Debit</p>
              <p className="text-sm font-bold tabular-nums text-destructive mt-0.5">{tx.debit != null ? fmtAmt(tx.debit) : '—'}</p>
            </div>
            <div className="bg-emerald-400/10 rounded-md p-2.5 border border-emerald-400/20">
              <p className="text-[10px] text-muted-foreground">Credit</p>
              <p className="text-sm font-bold tabular-nums text-emerald-400 mt-0.5">{tx.credit != null ? fmtAmt(tx.credit) : '—'}</p>
            </div>
            <div className="bg-muted/20 rounded-md p-2.5 border border-border/50">
              <p className="text-[10px] text-muted-foreground">Running Balance</p>
              <p className="text-sm font-bold tabular-nums text-foreground mt-0.5">{fmtAmt(tx.runningBalance)}</p>
            </div>
          </div>

          {/* Narrative */}
          <div>
            <p className="text-xs font-semibold mb-1.5">Narrative (Field :86:)</p>
            <div className="bg-muted/30 rounded-md p-3 font-mono text-xs text-muted-foreground leading-relaxed">
              /OCMT/{acc?.currency ?? 'USD'}{tx.debit != null ? fmtAmt(tx.debit) : fmtAmt(tx.credit ?? 0)}/&nbsp;
              /CHGS/SHA/&nbsp;
              /BENM/{tx.counterparty.replace(/\s/g, '')}
            </div>
          </div>

          {/* Reconciliation status */}
          <div className="rounded-md border border-border/50 p-3">
            <p className="text-xs font-semibold mb-2">Reconciliation Status</p>
            <div className="flex items-center gap-3">
              {tx.status === 'matched' && <><CheckCheck className="w-4 h-4 text-emerald-400" /><span className="text-xs text-emerald-400 font-medium">Matched — confirmed against nostro statement</span></>}
              {tx.status === 'unmatched' && <><XCircle className="w-4 h-4 text-destructive" /><span className="text-xs text-destructive font-medium">Unmatched — no corresponding nostro entry found</span></>}
              {tx.status === 'pending'   && <><Clock className="w-4 h-4 text-amber-400" /><span className="text-xs text-amber-400 font-medium">Pending — awaiting nostro confirmation</span></>}
              {tx.status === 'queried'   && <><AlertTriangle className="w-4 h-4 text-blue-400" /><span className="text-xs text-blue-400 font-medium">Queried — flagged for manual review</span></>}
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" className="h-8" onClick={onClose}>Close</Button>
          <Button variant="ghost" size="sm" className="h-8" onClick={() => { handleAsyncExport(`transaction ${tx.swiftRef}`, 1); onClose(); }}>
            <Download className="w-3.5 h-3.5 mr-1.5" />Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── SWIFT Message Detail Dialog ──────────────────────────────────────────────

function SWIFTMessageDetailDialog({
  msg, onClose, onRetry,
}: { msg: SwiftQueueItem | null; onClose: () => void; onRetry: (id: string) => void }) {
  if (!msg) return null;
  const msgCfg = MSG_TYPE_CFG[msg.msgType];
  const qColors: Record<string, string> = { pending: 'text-amber-400', processing: 'text-blue-400', delivered: 'text-emerald-400', failed: 'text-destructive' };
  const pColors: Record<string, string> = { urgent: 'text-destructive', normal: 'text-foreground', low: 'text-muted-foreground' };

  // Mock parse tree for the message
  const mockFields: { tag: string; value: string; desc: string }[] = [
    { tag: ':20:',  value: msg.swiftRef,              desc: 'Transaction Reference' },
    { tag: ':23B:', value: 'CRED',                    desc: 'Bank Operation Code' },
    { tag: ':32A:', value: `${msg.valueDate.replace(/-/g,'').slice(2)} ${msg.counterparty.slice(0,3).toUpperCase()} ${msg.credit ?? msg.debit ?? 0}`, desc: 'Value Date/Currency/Amount' },
    { tag: ':57A:', value: msg.counterparty.replace(/\s/g,'').toUpperCase().slice(0,8), desc: 'Account With Institution' },
    { tag: ':59:',  value: `/DE89370400440532013000\n${msg.counterparty}`, desc: 'Beneficiary Customer' },
    { tag: ':70:',  value: msg.swiftRef,              desc: 'Remittance Information' },
    { tag: ':71A:', value: 'SHA',                     desc: 'Details of Charges' },
  ];

  return (
    <Dialog open={!!msg} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-muted-foreground" />
            SWIFT Message Detail
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          {/* Header badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn('text-xs font-semibold px-2 py-0.5 rounded', msgCfg.bg, msgCfg.color)}>{msgCfg.label}</span>
            <span className={cn('text-xs font-medium capitalize', qColors[msg.queueStatus])}>{msg.queueStatus}</span>
            <span className={cn('text-xs capitalize', pColors[msg.priority])}>Priority: {msg.priority}</span>
            {msg.retries > 0 && <Badge variant="destructive" className="text-xs">{msg.retries} retries</Badge>}
          </div>

          {/* Summary fields */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'SWIFT Reference',  value: msg.swiftRef,    mono: true  },
              { label: 'Value Date',       value: msg.valueDate,   mono: false },
              { label: 'Counterparty',     value: msg.counterparty,mono: false },
              { label: 'Queue Status',     value: msg.queueStatus, mono: false },
              { label: 'Debit Amount',     value: msg.debit  != null ? fmtAmt(msg.debit)  : '—', mono: false },
              { label: 'Credit Amount',    value: msg.credit != null ? fmtAmt(msg.credit) : '—', mono: false },
            ].map(r => (
              <div key={r.label} className="bg-muted/20 rounded-md p-2.5 border border-border/50">
                <p className="text-[10px] text-muted-foreground">{r.label}</p>
                <p className={cn('text-sm font-medium mt-0.5', r.mono && 'font-mono text-xs')}>{r.value}</p>
              </div>
            ))}
          </div>

          {/* Parse tree */}
          <div>
            <p className="text-xs font-semibold mb-1.5">Message Field Parse Tree</p>
            <div className="bg-muted/30 border border-border/50 rounded-md p-3 space-y-1.5 font-mono text-xs">
              {mockFields.map(f => (
                <div key={f.tag} className="flex gap-3">
                  <span className="text-primary shrink-0 w-10">{f.tag}</span>
                  <span className="text-foreground/80 flex-1 min-w-0 break-words">{f.value}</span>
                  <span className="text-muted-foreground/60 shrink-0 hidden md:block">{f.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Retry history if applicable */}
          {msg.retries > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1.5">Retry History</p>
              <div className="space-y-1.5">
                {Array.from({ length: msg.retries }, (_, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs text-muted-foreground">
                    <XCircle className="w-3 h-3 text-destructive shrink-0" />
                    <span>Attempt {i + 1} — {new Date(Date.now() - (msg.retries - i) * 300000).toLocaleTimeString()} — Connection timeout</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" className="h-8" onClick={onClose}>Close</Button>
          {msg.queueStatus === 'failed' && (
            <Button size="sm" className="h-8" onClick={() => { onRetry(msg.id); onClose(); }}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Re-queue Message
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Break Investigation Dialog ───────────────────────────────────────────────


function BreakInvestigationDialog({
  brk, onClose, onSave,
}: { brk: BreakItem | null; onClose: () => void; onSave: (id: string, status: string, assignee: string, notes: string) => void }) {
  const [notes,    setNotes]    = useState('');
  const [assignee, setAssignee] = useState(brk?.assignee ?? '');
  const [status,   setStatus]   = useState(brk?.status   ?? 'investigating');

  if (!brk) return null;
  const sevcfg = BREAK_SEV_CFG[brk.severity];

  return (
    <Dialog open={!!brk} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-muted-foreground" />
            Investigate Break — {brk.id}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          {/* Break summary */}
          <div className={cn('rounded-lg border p-3', sevcfg.bg)}>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={cn('inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full capitalize', sevcfg.bg, sevcfg.color)}>
                <span className={cn('w-1.5 h-1.5 rounded-full', sevcfg.dot)} />{brk.severity}
              </span>
              <Badge variant="outline" className="text-xs">{brk.category}</Badge>
              {brk.slaBreached && <Badge variant="destructive" className="text-xs">SLA Breached</Badge>}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {[
                { label: 'Account',  value: brk.accountName.split('—')[0]?.trim() },
                { label: 'BIC',      value: brk.bic },
                { label: 'Variance', value: `${brk.currency} ${fmtAmt(brk.variance)}` },
                { label: 'Age',      value: `${brk.ageHours}h` },
              ].map(r => (
                <div key={r.label}>
                  <p className="text-[10px] text-muted-foreground">{r.label}</p>
                  <p className="text-xs font-semibold mt-0.5">{r.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Audit trail */}
          <div>
            <p className="text-xs font-semibold mb-1.5">Audit Trail</p>
            <div className="space-y-1.5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
                <span>Break raised on {new Date(brk.raisedAt).toLocaleString()}</span>
              </div>
              {brk.assignee && (
                <div className="flex items-center gap-2">
                  <UserCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Assigned to <span className="font-medium text-foreground">{brk.assignee}</span></span>
                </div>
              )}
              {brk.status !== 'open' && (
                <div className="flex items-center gap-2">
                  <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Status set to <span className="capitalize font-medium text-foreground">{brk.status.replace('_', ' ')}</span></span>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Update form */}
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium mb-1">Status</p>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="investigating">Investigating</SelectItem>
                  <SelectItem value="escalated">Escalated</SelectItem>
                  <SelectItem value="pending_resolution">Pending Resolution</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <p className="text-xs font-medium mb-1">Assign To</p>
              <Select value={assignee} onValueChange={setAssignee}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select assignee…" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Alice Chen">Alice Chen</SelectItem>
                  <SelectItem value="Bob Martinez">Bob Martinez</SelectItem>
                  <SelectItem value="Carol Singh">Carol Singh</SelectItem>
                  <SelectItem value="David Osei">David Osei</SelectItem>
                  <SelectItem value="Emma Liu">Emma Liu</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <p className="text-xs font-medium mb-1">Investigation Notes</p>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Document findings, root cause, proposed resolution…"
                className="text-sm min-h-[80px] resize-none"
              />
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" className="h-8" onClick={onClose}>Cancel</Button>
          <Button size="sm" className="h-8" onClick={() => { onSave(brk.id, status, assignee, notes); onClose(); }}>
            <CheckCheck className="w-3.5 h-3.5 mr-1.5" />Save Investigation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Escalation Dialog ────────────────────────────────────────────────────────

function EscalationDialog({
  brk, onClose, onEscalate,
}: { brk: BreakItem | null; onClose: () => void; onEscalate: (id: string, reason: string, to: string) => void }) {
  const [reason,   setReason]   = useState('');
  const [escalateTo, setEscalateTo] = useState('');

  if (!brk) return null;

  return (
    <Dialog open={!!brk} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <Send className="w-4 h-4 text-destructive" />
            Escalate Break — {brk.id}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="rounded-md bg-destructive/5 border border-destructive/20 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-destructive mb-1">Escalation will notify senior management.</p>
            <p>Break: <span className="font-medium text-foreground">{brk.category}</span> · Variance: <span className="font-medium text-foreground">{brk.currency} {fmtAmt(brk.variance)}</span> · Age: {brk.ageHours}h</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1">Escalate To</p>
            <Select value={escalateTo} onValueChange={setEscalateTo}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select recipient…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="head_nostro">Head of Nostro Operations</SelectItem>
                <SelectItem value="head_risk">Head of Market Risk</SelectItem>
                <SelectItem value="cfo">CFO Office</SelectItem>
                <SelectItem value="compliance">Compliance Team</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <p className="text-xs font-medium mb-1">Escalation Reason</p>
            <Textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="State why immediate escalation is required…"
              className="text-sm min-h-[80px] resize-none"
            />
          </div>
        </div>
        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" className="h-8" onClick={onClose}>Cancel</Button>
          <Button size="sm" className="h-8 bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            onClick={() => { onEscalate(brk.id, reason, escalateTo); onClose(); }}
            disabled={!escalateTo || !reason.trim()}>
            <Send className="w-3.5 h-3.5 mr-1.5" />Send Escalation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function NostroAccountsPage() {
  const { data: mockNostroAccounts }    = useNostroAccounts();
  const { data: mockNostroTransactions } = useNostroTransactions();
  const mockAccountBalanceHistory: Record<string, {date:string;balance:number}[]> = {};
  const mockBreaks: BreakItem[] = mockNostroAccounts.flatMap((a, ai) =>
    Array.from({ length: a.breaksCount ?? 0 }, (_, bi) => ({
      id: `BRK-${a.id}-${bi + 1}`,
      accountId: a.id,
      accountName: a.accountName,
      currency: a.currency,
      bic: a.bic ?? '',
      category: ['Amount Mismatch', 'Missing Entry', 'Date Discrepancy', 'Counterparty Error', 'Duplicate'][bi % 5],
      severity: (['critical', 'high', 'medium', 'low'] as const)[(ai + bi) % 4],
      variance: Math.round(((ai + bi + 1) * 12345.67)),
      ageHours: (ai * 3 + bi * 7) % 120 + 1,
      status: (['open', 'investigating', 'escalated', 'pending_resolution'] as const)[(ai + bi) % 4],
      assignee: bi % 3 === 0 ? ['Alice Chen', 'Bob Martinez', 'Carol Singh'][bi % 3] : undefined,
      raisedAt: new Date(Date.now() - ((ai + bi) * 3600000 * 12)).toISOString(),
      slaDueAt: new Date(Date.now() + ((bi % 3 === 0 ? -1 : 1) * (ai + 1) * 3600000 * 6)).toISOString(),
      slaBreached: bi % 4 === 0,
    }))
  );
  const swiftQueue: SwiftQueueItem[] = mockNostroTransactions.slice(0, 12).map((t, i) => ({
    ...t,
    queueStatus: (['pending', 'processing', 'delivered', 'failed', 'delivered'] as const)[i % 5],
    priority: (['urgent', 'normal', 'low'] as const)[i % 3],
    retries: i % 5 === 3 ? 2 : 0,
  }));
  const balanceTrend14 = (mockAccountBalanceHistory['na-001'] ?? []).map((d, i) => ({
    date: d.date,
    usd: d.balance,
    eur: (mockAccountBalanceHistory['na-002'] ?? [])[i]?.balance ?? 0,
    gbp: (mockAccountBalanceHistory['na-003'] ?? [])[i]?.balance ?? 0,
  }));
  const [exportOpen, setExportOpen] = useState(false);

  const [activeTab, setActiveTab]   = useState('overview');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // ── Dialog state ──
  const [selectedTx,   setSelectedTx]   = useState<NostroTransaction | null>(null);
  const [selectedSwift, setSelectedSwift] = useState<SwiftQueueItem | null>(null);
  const [selectedBrk,  setSelectedBrk]  = useState<BreakItem | null>(null);
  const [escalateBrk,  setEscalateBrk]  = useState<BreakItem | null>(null);
  const [brkStatuses,  setBrkStatuses]  = useState<Record<string, { status: string; assignee: string }>>({});

  // ── Accounts tab state ──
  const [accSearch, setAccSearch]     = useState('');
  const [accHealth, setAccHealth]     = useState('all');
  const [accCcy, setAccCcy]           = useState('all');
  const [accBank, setAccBank]         = useState('all');
  const [accPage, setAccPage]         = useState(1);
  const [accPageSize, setAccPageSize] = useState(25);

  // ── Transactions tab state ──
  const [txSearch, setTxSearch]       = useState('');
  const [txAccount, setTxAccount]     = useState('all');
  const [txMsgType, setTxMsgType]     = useState('all');
  const [txStatus, setTxStatus]       = useState('all');
  const [txDateFrom, setTxDateFrom]   = useState('');
  const [txDateTo, setTxDateTo]       = useState('');
  const [txPage, setTxPage]           = useState(1);
  const [txPageSize, setTxPageSize]   = useState(50);

  // ── SWIFT Messages tab state ──
  const [swiftMsgType, setSwiftMsgType] = useState('all');
  const [swiftQStatus, setSwiftQStatus] = useState('all');
  const [swiftPage, setSwiftPage]       = useState(1);

  // ── Breaks tab state ──
  const [brkSearch, setBrkSearch]     = useState('');
  const [brkSeverity, setBrkSeverity] = useState('all');
  const [brkStatus, setBrkStatus]     = useState('all');
  const [brkAccId, setBrkAccId]       = useState('all');
  const [brkPage, setBrkPage]         = useState(1);
  const [brkPageSize, setBrkPageSize] = useState(25);

  // ─── Derived data ─────────────────────────────────────────────────────────

  // Accounts
  const allBanks = useMemo(() => [...new Set(mockNostroAccounts.map(a => a.counterpartyBank))], []);
  const filteredAccounts = useMemo(() => {
    let list = mockNostroAccounts;
    if (accSearch) { const q = accSearch.toLowerCase(); list = list.filter(a => a.accountName.toLowerCase().includes(q) || a.accountNumber.toLowerCase().includes(q) || a.bic.toLowerCase().includes(q)); }
    if (accHealth !== 'all') list = list.filter(a => a.health  === accHealth);
    if (accCcy    !== 'all') list = list.filter(a => a.currency === accCcy);
    if (accBank   !== 'all') list = list.filter(a => a.counterpartyBank === accBank);
    return list;
  }, [accSearch, accHealth, accCcy, accBank]);

  const accTotal    = accSearch || accHealth !== 'all' || accCcy !== 'all' || accBank !== 'all'
    ? filteredAccounts.length : SIM_TOTAL_ACCOUNTS;
  const accPageData = filteredAccounts.slice((accPage - 1) * Math.min(accPageSize, filteredAccounts.length), accPage * Math.min(accPageSize, filteredAccounts.length));

  const accChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (accHealth !== 'all') chips.push({ key: 'h', label: `Health: ${HEALTH_CFG[accHealth as NostroAccount['health']]?.label ?? accHealth}`, onRemove: () => { setAccHealth('all'); setAccPage(1); } });
    if (accCcy    !== 'all') chips.push({ key: 'c', label: `CCY: ${accCcy}`,  onRemove: () => { setAccCcy('all'); setAccPage(1); } });
    if (accBank   !== 'all') chips.push({ key: 'b', label: `Bank: ${accBank}`, onRemove: () => { setAccBank('all'); setAccPage(1); } });
    if (accSearch)            chips.push({ key: 'q', label: `"${accSearch}"`,  onRemove: () => { setAccSearch(''); setAccPage(1); } });
    return chips;
  }, [accHealth, accCcy, accBank, accSearch]);

  // Transactions
  const filteredTx = useMemo(() => {
    let txs = mockNostroTransactions;
    if (txSearch)   { const q = txSearch.toLowerCase(); txs = txs.filter(t => t.swiftRef.toLowerCase().includes(q) || t.counterparty.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)); }
    if (txAccount   !== 'all') txs = txs.filter(t => t.accountId === txAccount);
    if (txMsgType   !== 'all') txs = txs.filter(t => t.msgType   === txMsgType);
    if (txStatus    !== 'all') txs = txs.filter(t => t.status    === txStatus);
    if (txDateFrom)             txs = txs.filter(t => t.valueDate >= txDateFrom);
    if (txDateTo)               txs = txs.filter(t => t.valueDate <= txDateTo);
    return txs;
  }, [txSearch, txAccount, txMsgType, txStatus, txDateFrom, txDateTo]);

  const txTotal    = txSearch || txAccount !== 'all' || txMsgType !== 'all' || txStatus !== 'all' || txDateFrom || txDateTo
    ? filteredTx.length : SIM_TOTAL_TX;
  const txPageData = filteredTx.slice((txPage - 1) * Math.min(txPageSize, filteredTx.length), txPage * Math.min(txPageSize, filteredTx.length));

  const txChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (txAccount  !== 'all') chips.push({ key: 'a',  label: `Account: ${mockNostroAccounts.find(a => a.id === txAccount)?.accountName.split(' ')[0] ?? txAccount}`, onRemove: () => { setTxAccount('all'); setTxPage(1); } });
    if (txMsgType  !== 'all') chips.push({ key: 'm',  label: `Type: ${txMsgType}`,     onRemove: () => { setTxMsgType('all'); setTxPage(1); } });
    if (txStatus   !== 'all') chips.push({ key: 'st', label: `Status: ${txStatus}`,    onRemove: () => { setTxStatus('all'); setTxPage(1); } });
    if (txDateFrom)            chips.push({ key: 'df', label: `From: ${txDateFrom}`,    onRemove: () => { setTxDateFrom(''); setTxPage(1); } });
    if (txDateTo)              chips.push({ key: 'dt', label: `To: ${txDateTo}`,        onRemove: () => { setTxDateTo(''); setTxPage(1); } });
    if (txSearch)              chips.push({ key: 'q',  label: `"${txSearch}"`,          onRemove: () => { setTxSearch(''); setTxPage(1); } });
    return chips;
  }, [txAccount, txMsgType, txStatus, txDateFrom, txDateTo, txSearch]);

  // SWIFT queue
  const filteredSwift = useMemo(() => {
    let q = swiftQueue;
    if (swiftMsgType  !== 'all') q = q.filter(m => m.msgType     === swiftMsgType);
    if (swiftQStatus  !== 'all') q = q.filter(m => m.queueStatus === swiftQStatus);
    return q;
  }, [swiftMsgType, swiftQStatus]);
  const swiftPageData = filteredSwift.slice((swiftPage - 1) * 10, swiftPage * 10);

  // Breaks
  const filteredBreaks = useMemo(() => {
    let b = mockBreaks;
    if (brkSearch)              { const q = brkSearch.toLowerCase(); b = b.filter(x => x.accountName.toLowerCase().includes(q) || x.bic.toLowerCase().includes(q) || x.category.toLowerCase().includes(q)); }
    if (brkSeverity !== 'all')  b = b.filter(x => x.severity === brkSeverity);
    if (brkStatus   !== 'all')  b = b.filter(x => x.status   === brkStatus);
    if (brkAccId    !== 'all')  b = b.filter(x => x.accountId === brkAccId);
    return b;
  }, [brkSearch, brkSeverity, brkStatus, brkAccId]);

  const brkTotal    = brkSearch || brkSeverity !== 'all' || brkStatus !== 'all' || brkAccId !== 'all'
    ? filteredBreaks.length : SIM_OPEN_BREAKS;
  const brkPageData = filteredBreaks.slice((brkPage - 1) * Math.min(brkPageSize, filteredBreaks.length), brkPage * Math.min(brkPageSize, filteredBreaks.length));

  const brkChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (brkSeverity !== 'all') chips.push({ key: 's',  label: `Severity: ${brkSeverity}`, onRemove: () => { setBrkSeverity('all'); setBrkPage(1); } });
    if (brkStatus   !== 'all') chips.push({ key: 'st', label: `Status: ${brkStatus}`,     onRemove: () => { setBrkStatus('all'); setBrkPage(1); } });
    if (brkAccId    !== 'all') chips.push({ key: 'a',  label: `Account: ${mockNostroAccounts.find(a => a.id === brkAccId)?.currency ?? brkAccId}`, onRemove: () => { setBrkAccId('all'); setBrkPage(1); } });
    if (brkSearch)              chips.push({ key: 'q',  label: `"${brkSearch}"`,           onRemove: () => { setBrkSearch(''); setBrkPage(1); } });
    return chips;
  }, [brkSeverity, brkStatus, brkAccId, brkSearch]);

  // Overview aggregates
  const totalBalance    = mockNostroAccounts.reduce((s, a) => s + a.currentBalance, 0);

  const saveBrkInvestigation = useCallback((id: string, status: string, assignee: string, notes: string) => {
    setBrkStatuses(prev => ({ ...prev, [id]: { status, assignee } }));
    toast.success(`Break ${id} updated`, { description: `Status: ${status.replace('_', ' ')}${assignee ? ` · Assigned to ${assignee}` : ''}${notes ? ' · Notes saved' : ''}` });
  }, []);

  const escalateBrkHandler = useCallback((id: string, reason: string, to: string) => {
    setBrkStatuses(prev => ({ ...prev, [id]: { ...(prev[id] ?? {}), status: 'escalated' } }));
    toast.success(`Break ${id} escalated`, { description: `Sent to ${to.replace(/_/g, ' ')} · reason logged` });
  }, []);

  const retrySwiftMsg = useCallback((id: string) => {
    toast.success(`SWIFT message re-queued`, { description: `Message ${id} queued for delivery retry` });
  }, []);
  const overdraftAccts  = mockNostroAccounts.filter(a => a.currentBalance < 0);
  const reconciledCount = mockNostroAccounts.filter(a => a.health === 'reconciled').length;
  const totalBreaks     = mockNostroAccounts.reduce((s, a) => s + a.breaksCount, 0);

  // Portfolio data for analytics
  const portfolioData = mockNostroAccounts.map(a => ({
    currency: a.currency,
    balance: a.currentBalance,
    overdraftLimit: a.overdraftLimit,
  }));

  // Msg type distribution
  const msgDistData = (['MT202', 'MT210', 'MT900', 'MT910'] as SwiftMsgType[]).map(m => ({
    name: m,
    matched:   mockNostroTransactions.filter(t => t.msgType === m && t.status === 'matched').length,
    unmatched: mockNostroTransactions.filter(t => t.msgType === m && t.status === 'unmatched').length,
    pending:   mockNostroTransactions.filter(t => t.msgType === m && t.status === 'pending').length,
  }));

  const overallMatchRate = Math.round(
    (mockNostroTransactions.filter(t => t.status === 'matched').length / Math.max(1, mockNostroTransactions.length)) * 100
  );

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Nostro Accounts Monitor"
          guideKey="nostro_accounts"
          description={`${mockNostroAccounts.length} accounts · ${fmtV(SIM_TOTAL_TX)} transactions · Net position: ${fmtAmt(totalBalance, 'USD')} equiv.`}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" className="h-8" onClick={() => toast.success('Bulk reconciliation triggered for all accounts')}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Reconcile All
              </Button>
              <Button variant="ghost" size="sm" className="h-8" onClick={() => setExportOpen(true)}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toast.success('Refreshed all accounts')}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          }
        >
          {/* Global KPI strip */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-5">
            <KpiCard label="Total Accounts"     value={fmtV(SIM_TOTAL_ACCOUNTS)}         sub="across all currencies"     colorClass="text-foreground"   Icon={Building2}    />
            <KpiCard label="Reconciled"         value={`${reconciledCount}/${mockNostroAccounts.length}`} sub={`${Math.round(reconciledCount / mockNostroAccounts.length * 100)}% clean`} colorClass="text-emerald-400" Icon={CheckCircle2} trend="up" />
            <KpiCard label="Open Breaks"        value={fmtV(SIM_OPEN_BREAKS)}            sub={`${SIM_SLA_BREACHED} SLA breached`} colorClass="text-amber-400" Icon={ShieldAlert} alert={SIM_SLA_BREACHED > 0} />
            <KpiCard label="Overdraft Accounts" value={overdraftAccts.length}            sub="requiring attention"       colorClass={overdraftAccts.length > 0 ? 'text-destructive' : 'text-emerald-400'} Icon={AlertTriangle} alert={overdraftAccts.length > 0} />
            <KpiCard label="Tx Volume / Day"    value={fmtV(SIM_TOTAL_TX / 7)}           sub="7-day avg"                 colorClass="text-primary"      Icon={Database}     />
          </div>

          {/* SLA & health strip */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { label: 'Within SLA',   count: SIM_OPEN_BREAKS - SIM_SLA_BREACHED, pct: Math.round(((SIM_OPEN_BREAKS - SIM_SLA_BREACHED) / SIM_OPEN_BREAKS) * 100), color: 'text-emerald-400', bg: 'bg-emerald-400/5 border-emerald-400/20' },
              { label: 'SLA Warning',  count: Math.round(SIM_OPEN_BREAKS * 0.06), pct: 6,  color: 'text-amber-400',   bg: 'bg-amber-400/5 border-amber-400/20' },
              { label: 'SLA Breached', count: SIM_SLA_BREACHED,                   pct: Math.round((SIM_SLA_BREACHED / SIM_OPEN_BREAKS) * 100), color: 'text-destructive', bg: 'bg-destructive/5 border-destructive/20' },
            ].map(s => (
              <div key={s.label} className={cn('rounded-lg border p-3 flex items-center justify-between gap-4', s.bg)}>
                <div>
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  <p className={cn('text-lg font-bold tabular-nums mt-0.5', s.color)}>{fmtV(s.count)}</p>
                </div>
                <span className={cn('text-2xl font-bold tabular-nums', s.color)}>{s.pct}%</span>
              </div>
            ))}
          </div>

          {/* Overdraft alert banner */}
          {overdraftAccts.length > 0 && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 flex items-center gap-3 mb-5 flex-wrap">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-destructive">{overdraftAccts.length} account{overdraftAccts.length > 1 ? 's' : ''} in overdraft</p>
                <p className="text-[11px] text-muted-foreground">{overdraftAccts.map(a => `${a.accountName.split(' ')[0]} (${fmtAmt(a.currentBalance, a.currency)})`).join(' · ')}</p>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive border border-destructive/30 hover:bg-destructive/10" onClick={() => { setActiveTab('accounts'); setAccHealth('breaks_detected'); }}>
                View Accounts
              </Button>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/30 border border-border mb-5">
              <TabsTrigger value="overview"   className="gap-1.5"><Layers        className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="accounts"   className="gap-1.5"><Building2     className="w-3.5 h-3.5" />Accounts
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_TOTAL_ACCOUNTS)}</span>
              </TabsTrigger>
              <TabsTrigger value="transactions" className="gap-1.5"><Activity   className="w-3.5 h-3.5" />Transactions
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_TOTAL_TX)}</span>
              </TabsTrigger>
              <TabsTrigger value="swift"      className="gap-1.5"><MessageSquare className="w-3.5 h-3.5" />SWIFT Messages</TabsTrigger>
              <TabsTrigger value="breaks"     className="gap-1.5"><ShieldAlert   className="w-3.5 h-3.5" />Breaks &amp; Alerts
                {SIM_OPEN_BREAKS > 0 && <span className="ml-1 bg-amber-400/20 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_OPEN_BREAKS)}</span>}
              </TabsTrigger>
              <TabsTrigger value="analytics"  className="gap-1.5"><BarChart3    className="w-3.5 h-3.5" />Analytics</TabsTrigger>
            </TabsList>

            {/* ══ OVERVIEW ═══════════════════════════════════════════════ */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              {/* Account health matrix */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm text-balance">Account Health Matrix</CardTitle>
                      <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setActiveTab('accounts')}>View All</Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {mockNostroAccounts.map(a => {
                      const cfg = HEALTH_CFG[a.health];
                      const Icon = cfg.Icon;
                      const utilPct = a.overdraftLimit > 0 ? Math.min(100, Math.max(0, -a.currentBalance) / a.overdraftLimit * 100) : 0;
                      const healthPct = a.health === 'reconciled' ? 100 : a.health === 'pending_review' ? 65 : 30;
                      return (
                        <div key={a.id} className="flex items-center gap-3">
                          <span className="text-base shrink-0">{CURRENCY_FLAGS[a.currency] ?? '🏦'}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium truncate">{a.accountName.split('—')[0]?.trim() ?? a.accountName}</span>
                              <span className={cn('flex items-center gap-1 font-medium shrink-0 ml-2', cfg.color)}>
                                <Icon className="w-3 h-3" />{cfg.label}
                              </span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className={cn('h-full rounded-full transition-all', a.health === 'reconciled' ? 'bg-emerald-400' : a.health === 'pending_review' ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${healthPct}%` }} />
                            </div>
                            {utilPct > 0 && <p className="text-[10px] text-destructive mt-0.5">Overdraft: {utilPct.toFixed(0)}% utilised</p>}
                          </div>
                          <span className="text-xs font-semibold text-foreground tabular-nums shrink-0 w-16 text-right">{fmtAmt(a.currentBalance)}</span>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Intraday balance tracker */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Intraday Balance — Today (Consolidated)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={intradayData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="intradayGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="hour" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tickFormatter={v => fmtAmt(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={52} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtAmt(v, 'USD'), '']} />
                          <Area type="monotone" dataKey="balance"   name="Balance"   stroke="hsl(var(--primary))"    fill="url(#intradayGrad)" strokeWidth={2} dot={false} />
                          <Area type="monotone" dataKey="threshold" name="Min Threshold" stroke="hsl(var(--destructive))" fill="none" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-2">Red dashed = minimum liquidity threshold. Values in USD equivalent.</p>
                  </CardContent>
                </Card>
              </div>

              {/* SWIFT message summary + portfolio by ccy */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">SWIFT Match Rate by Message Type</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {msgDistData.map(m => {
                      const total = m.matched + m.unmatched + m.pending;
                      const pct   = total > 0 ? Math.round((m.matched / total) * 100) : 0;
                      const cfg   = MSG_TYPE_CFG[m.name as SwiftMsgType];
                      return (
                        <div key={m.name} className="flex items-center gap-3">
                          <span className={cn('text-[11px] font-semibold px-1.5 py-0.5 rounded w-14 text-center shrink-0', cfg.bg, cfg.color)}>{m.name}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-muted-foreground truncate">{cfg.desc}</span>
                              <span className="font-medium tabular-nums shrink-0 ml-2">{m.matched}/{total}</span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className={cn('h-full rounded-full', pct >= 90 ? 'bg-emerald-400' : pct >= 70 ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <span className={cn('text-xs font-semibold tabular-nums w-9 text-right shrink-0', pct >= 90 ? 'text-emerald-400' : pct >= 70 ? 'text-amber-400' : 'text-destructive')}>{pct}%</span>
                        </div>
                      );
                    })}
                    <Separator />
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Overall match rate</span>
                      <span className={cn('font-semibold', overallMatchRate >= 90 ? 'text-emerald-400' : 'text-amber-400')}>{overallMatchRate}%</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Net Position by Currency</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={portfolioData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="currency" tick={{ fontSize: 11 }} stroke="hsl(var(--border))" />
                          <YAxis tickFormatter={v => fmtAmt(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={52} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtAmt(v), 'Balance']} />
                          <Bar dataKey="balance" name="Balance" radius={[3, 3, 0, 0]}>
                            {portfolioData.map((d, i) => (
                              <Cell key={i} fill={d.balance < 0 ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'} fillOpacity={0.75} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* 14-day balance trend */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Multi-Account Balance Trend — 14 Days</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-52 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={balanceTrend14} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis tickFormatter={v => fmtAmt(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={56} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtAmt(v), '']} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Line dataKey="usd" name="USD (JPMorgan)" stroke="hsl(var(--primary))"    strokeWidth={2} dot={false} />
                        <Line dataKey="eur" name="EUR (Deutsche)" stroke="#f87171"                 strokeWidth={2} dot={false} />
                        <Line dataKey="gbp" name="GBP (HSBC)"     stroke="#34d399"                strokeWidth={2} dot={false} strokeDasharray="4 2" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ ACCOUNTS ═══════════════════════════════════════════════ */}
            <TabsContent value="accounts" className="mt-0 space-y-3">
              <VolumeBanner total={SIM_TOTAL_ACCOUNTS} entity="nostro accounts" filtered={accChips.length > 0 ? filteredAccounts.length : undefined} pageSize={accPageSize} />

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={accSearch} onChange={e => { setAccSearch(e.target.value); setAccPage(1); }} placeholder="Account, BIC, number…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={accHealth} onValueChange={v => { setAccHealth(v); setAccPage(1); }}>
                  <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Health</SelectItem>
                    <SelectItem value="reconciled">Reconciled</SelectItem>
                    <SelectItem value="breaks_detected">Breaks Detected</SelectItem>
                    <SelectItem value="pending_review">Pending Review</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={accCcy} onValueChange={v => { setAccCcy(v); setAccPage(1); }}>
                  <SelectTrigger className="h-9 w-28 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All CCY</SelectItem>
                    {[...new Set(mockNostroAccounts.map(a => a.currency))].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={accBank} onValueChange={v => { setAccBank(v); setAccPage(1); }}>
                  <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Banks</SelectItem>
                    {allBanks.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={accChips} onClearAll={() => { setAccSearch(''); setAccHealth('all'); setAccCcy('all'); setAccBank('all'); setAccPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Account', 'CCY', 'Correspondent Bank', 'Balance', 'Overdraft', 'Health', 'Breaks', 'Last Reconciled', 'Actions', ''].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {accPageData.length === 0
                          ? <tr><td colSpan={10} className="px-4 py-12 text-center text-sm text-muted-foreground">No accounts match filters</td></tr>
                          : accPageData.flatMap(account => {
                            const isExpanded = expandedId === account.id;
                            const balChange  = account.closingBalance - account.openingBalance;
                            return [
                              <tr key={account.id} className={cn('border-b border-border/50 cursor-pointer transition-colors', isExpanded ? 'bg-primary/5' : 'hover:bg-muted/20')} onClick={() => setExpandedId(isExpanded ? null : account.id)}>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-2.5">
                                    <span className="text-lg shrink-0">{CURRENCY_FLAGS[account.currency] ?? '🏦'}</span>
                                    <div>
                                      <p className="text-sm font-medium text-foreground">{account.accountName}</p>
                                      <p className="text-[11px] font-mono text-muted-foreground">{account.accountNumber}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="font-mono text-xs">{account.currency}</Badge></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs text-muted-foreground">{account.counterpartyBank}</p>
                                  <p className="text-[10px] font-mono text-muted-foreground/70">{account.bic}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className={cn('text-sm font-semibold tabular-nums', account.currentBalance < 0 ? 'text-destructive' : 'text-foreground')}>{fmtAmt(account.currentBalance)}</p>
                                  <div className={cn('flex items-center gap-0.5 text-[10px] tabular-nums', balChange >= 0 ? 'text-emerald-400' : 'text-destructive')}>
                                    {balChange >= 0 ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
                                    {fmtAmt(Math.abs(balChange))} today
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap min-w-[120px]">
                                  <OverdraftBar balance={account.currentBalance} limit={account.overdraftLimit} />
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap"><HealthBadge health={account.health} /></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {account.breaksCount > 0
                                    ? <span className="text-xs text-amber-400 font-medium">{account.breaksCount} break{account.breaksCount > 1 ? 's' : ''}</span>
                                    : <span className="text-xs text-emerald-400">Clean</span>}
                                  {account.pendingItemsCount > 0 && <p className="text-[10px] text-muted-foreground">{account.pendingItemsCount} pending</p>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(account.lastReconciled).toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => e.stopPropagation()}><MoreVertical className="w-3.5 h-3.5" /></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => { toast.success(`Reconciliation triggered for ${account.accountName}`, { description: 'Run will complete in ~2 minutes' }); }}><RefreshCw className="w-3.5 h-3.5 mr-2" />Reconcile Now</DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => handleAsyncExport('transactions', mockNostroTransactions.filter(t => t.accountId === account.id).length)}><Download className="w-3.5 h-3.5 mr-2" />Export Ledger</DropdownMenuItem>
                                      <DropdownMenuItem asChild><Link to="/preswift/nostro/runs"><Eye className="w-3.5 h-3.5 mr-2" />View Runs</Link></DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => { setActiveTab('breaks'); setBrkAccId(account.id); setBrkPage(1); }}><ShieldAlert className="w-3.5 h-3.5 mr-2" />Investigate Breaks</DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {isExpanded ? <ChevronDown className="w-4 h-4 text-primary" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                                </td>
                              </tr>,
                              isExpanded && <AccountExpandedPanel key={`${account.id}-detail`} account={account} onInvestigateBreaks={(id) => { setActiveTab('breaks'); setBrkAccId(id); setBrkPage(1); }} onExport={() => setExportOpen(true)} />,
                            ].filter(Boolean);
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <SmartPagination page={accPage} pageSize={accPageSize} total={accTotal} onPage={p => setAccPage(p)} onPageSize={ps => { setAccPageSize(ps); setAccPage(1); }} className="mt-2" />
            </TabsContent>

            {/* ══ TRANSACTIONS ═══════════════════════════════════════════ */}
            <TabsContent value="transactions" className="mt-0 space-y-3">
              <VolumeBanner total={SIM_TOTAL_TX} entity="SWIFT transactions" filtered={txChips.length > 0 ? filteredTx.length : undefined} pageSize={txPageSize} />

              {/* Filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={txSearch} onChange={e => { setTxSearch(e.target.value); setTxPage(1); }} placeholder="SWIFT ref, counterparty…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={txAccount} onValueChange={v => { setTxAccount(v); setTxPage(1); }}>
                  <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Accounts</SelectItem>
                    {mockNostroAccounts.map(a => <SelectItem key={a.id} value={a.id}>{a.currency} — {a.counterpartyBank}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={txMsgType} onValueChange={v => { setTxMsgType(v); setTxPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {(['MT202', 'MT210', 'MT900', 'MT910', 'MT940', 'MT950'] as SwiftMsgType[]).map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={txStatus} onValueChange={v => { setTxStatus(v); setTxPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="matched">Matched</SelectItem>
                    <SelectItem value="unmatched">Unmatched</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="queried">Queried</SelectItem>
                  </SelectContent>
                </Select>
                <Input type="date" value={txDateFrom} onChange={e => { setTxDateFrom(e.target.value); setTxPage(1); }} className="h-9 text-sm w-36" placeholder="From date" />
                <Input type="date" value={txDateTo}   onChange={e => { setTxDateTo(e.target.value); setTxPage(1); }}   className="h-9 text-sm w-36" placeholder="To date" />
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={txChips} onClearAll={() => { setTxSearch(''); setTxAccount('all'); setTxMsgType('all'); setTxStatus('all'); setTxDateFrom(''); setTxDateTo(''); setTxPage(1); }} />

              {/* Tx summary strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Matched',   count: mockNostroTransactions.filter(t => t.status === 'matched').length,   color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
                  { label: 'Unmatched', count: mockNostroTransactions.filter(t => t.status === 'unmatched').length, color: 'text-destructive', bg: 'bg-destructive/10' },
                  { label: 'Pending',   count: mockNostroTransactions.filter(t => t.status === 'pending').length,   color: 'text-amber-400',   bg: 'bg-amber-400/10'   },
                  { label: 'Queried',   count: mockNostroTransactions.filter(t => t.status === 'queried').length,   color: 'text-blue-400',    bg: 'bg-blue-400/10'    },
                ].map(s => (
                  <button key={s.label} onClick={() => { setTxStatus(txStatus === s.label.toLowerCase() ? 'all' : s.label.toLowerCase()); setTxPage(1); }}
                    className={cn('rounded-lg border border-border/50 p-3 text-left transition-all hover:opacity-80', s.bg, txStatus === s.label.toLowerCase() && 'ring-2 ring-current')}>
                    <p className="text-[11px] text-muted-foreground">{s.label}</p>
                    <p className={cn('text-lg font-bold tabular-nums', s.color)}>{s.count}</p>
                  </button>
                ))}
              </div>

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Value Date', 'Account', 'SWIFT Ref', 'Type', 'Debit', 'Credit', 'Running Balance', 'Counterparty', 'Status', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {txPageData.length === 0
                          ? <tr><td colSpan={10} className="px-4 py-10 text-center text-sm text-muted-foreground">No transactions match filters</td></tr>
                          : txPageData.map(tx => {
                            const stc = TX_STATUS_CFG[tx.status];
                            const acc = mockNostroAccounts.find(a => a.id === tx.accountId);
                            return (
                              <tr key={tx.id} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{tx.valueDate}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs font-medium text-foreground">{acc?.currency ?? '?'}</p>
                                  <p className="text-[10px] text-muted-foreground font-mono">{acc?.bic ?? tx.accountId}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-foreground">{tx.swiftRef}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><MsgTypeBadge msgType={tx.msgType} /></td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">{tx.debit  != null ? fmtAmt(tx.debit)  : '—'}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-emerald-400 font-medium">{tx.credit != null ? fmtAmt(tx.credit) : '—'}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums font-semibold text-foreground">{fmtAmt(tx.runningBalance)}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{tx.counterparty}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full', stc.bg, stc.color)}>{stc.label}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelectedTx(tx)}><Eye className="w-3 h-3 mr-1" />Detail</Button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <SmartPagination page={txPage} pageSize={txPageSize} total={txTotal} onPage={p => setTxPage(p)} onPageSize={ps => { setTxPageSize(ps); setTxPage(1); }} className="mt-2" />
              {SIM_TOTAL_TX > 10_000 && (
                <p className="text-[11px] text-muted-foreground mt-1 px-1">
                  Page {txPage} of {Math.ceil(txTotal / txPageSize).toLocaleString()} · {fmtV(SIM_TOTAL_TX)} total SWIFT transactions · Use filters to narrow results
                </p>
              )}
            </TabsContent>

            {/* ══ SWIFT MESSAGES ═════════════════════════════════════════ */}
            <TabsContent value="swift" className="mt-0 space-y-4">
              {/* Message type stats */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <Card className="md:col-span-2">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Message Distribution — Matched vs Unmatched</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-48 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={msgDistData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--border))" />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(var(--border))" width={24} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                          <Bar dataKey="matched"   name="Matched"   fill="#34d399" stackId="a" />
                          <Bar dataKey="unmatched" name="Unmatched" fill="#f87171" stackId="a" />
                          <Bar dataKey="pending"   name="Pending"   fill="#f59e0b" stackId="a" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Queue Summary</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { label: 'Delivered',  count: swiftQueue.filter(m => m.queueStatus === 'delivered').length,  color: 'text-emerald-400' },
                      { label: 'Processing', count: swiftQueue.filter(m => m.queueStatus === 'processing').length, color: 'text-blue-400'    },
                      { label: 'Pending',    count: swiftQueue.filter(m => m.queueStatus === 'pending').length,    color: 'text-amber-400'   },
                      { label: 'Failed',     count: swiftQueue.filter(m => m.queueStatus === 'failed').length,     color: 'text-destructive' },
                    ].map(s => (
                      <div key={s.label} className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{s.label}</span>
                        <span className={cn('font-semibold tabular-nums', s.color)}>{s.count}</span>
                      </div>
                    ))}
                    <Separator />
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground font-medium">Total in queue</span>
                      <span className="font-bold text-foreground">{swiftQueue.length}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Queue filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <Select value={swiftMsgType} onValueChange={v => { setSwiftMsgType(v); setSwiftPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {(['MT202', 'MT210', 'MT900', 'MT910'] as SwiftMsgType[]).map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={swiftQStatus} onValueChange={v => { setSwiftQStatus(v); setSwiftPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Queue Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['SWIFT Ref', 'Type', 'Priority', 'Value Date', 'Debit', 'Credit', 'Counterparty', 'Queue Status', 'Retries', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {swiftPageData.length === 0
                          ? <tr><td colSpan={10} className="px-4 py-10 text-center text-sm text-muted-foreground">No messages match filters</td></tr>
                          : swiftPageData.map(m => {
                            const qColors: Record<string, string> = { pending: 'text-amber-400', processing: 'text-blue-400', delivered: 'text-emerald-400', failed: 'text-destructive' };
                            const pColors: Record<string, string> = { urgent: 'text-destructive', normal: 'text-foreground', low: 'text-muted-foreground' };
                            return (
                              <tr key={m.id} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-foreground">{m.swiftRef}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><MsgTypeBadge msgType={m.msgType} /></td>
                                <td className="px-4 py-3 whitespace-nowrap"><span className={cn('text-xs font-medium capitalize', pColors[m.priority])}>{m.priority}</span></td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{m.valueDate}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">{m.debit  != null ? fmtAmt(m.debit)  : '—'}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-emerald-400 font-medium">{m.credit != null ? fmtAmt(m.credit) : '—'}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{m.counterparty}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs font-medium capitalize', qColors[m.queueStatus])}>{m.queueStatus}</span>
                                  {m.queueStatus === 'processing' && <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {m.retries > 0 ? <span className="text-xs text-destructive font-medium">{m.retries} retries</span> : <span className="text-xs text-muted-foreground">—</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelectedSwift(m as SwiftQueueItem)}><Eye className="w-3 h-3 mr-1" />View</Button>
                                    {m.queueStatus === 'failed' && (
                                      <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => retrySwiftMsg(m.id)}><RefreshCw className="w-3 h-3 mr-1" />Retry</Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <SmartPagination page={swiftPage} pageSize={10} total={filteredSwift.length} onPage={p => setSwiftPage(p)} compact className="mt-2" />
            </TabsContent>

            {/* ══ BREAKS & ALERTS ════════════════════════════════════════ */}
            <TabsContent value="breaks" className="mt-0 space-y-3">
              {/* SLA breached alert */}
              {SIM_SLA_BREACHED > 0 && (
                <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 flex items-center gap-3 flex-wrap">
                  <Bell className="w-4 h-4 text-destructive shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-destructive">{SIM_SLA_BREACHED} breaks have breached SLA — immediate escalation required</p>
                    <p className="text-[11px] text-muted-foreground">Out of {SIM_OPEN_BREAKS} total open breaks · avg age {mockBreaks.length > 0 ? Math.round(mockBreaks.reduce((s, b) => s + b.ageHours, 0) / mockBreaks.length) : 0}h</p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive border border-destructive/30 hover:bg-destructive/10" onClick={() => { setBrkStatus('open'); setBrkSeverity('critical'); }}>
                    View Critical
                  </Button>
                </div>
              )}

              <VolumeBanner total={SIM_OPEN_BREAKS} entity="open breaks" filtered={brkChips.length > 0 ? filteredBreaks.length : undefined} pageSize={brkPageSize} />

              {/* Severity buckets */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(['critical', 'high', 'medium', 'low'] as const).map(sev => {
                  const cnt = mockBreaks.filter(b => b.severity === sev).length;
                  const cfg = BREAK_SEV_CFG[sev];
                  return (
                    <button key={sev} onClick={() => { setBrkSeverity(brkSeverity === sev ? 'all' : sev); setBrkPage(1); }}
                      className={cn('flex items-center gap-3 p-3 rounded-lg border border-border/50 text-left transition-all hover:opacity-80', cfg.bg, brkSeverity === sev && 'ring-2 ring-current')}>
                      <ShieldAlert className={cn('w-4 h-4 shrink-0', cfg.color)} />
                      <div>
                        <p className={cn('text-lg font-bold tabular-nums leading-none', cfg.color)}>{cnt}</p>
                        <p className="text-[11px] text-muted-foreground capitalize mt-0.5">{sev}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={brkSearch} onChange={e => { setBrkSearch(e.target.value); setBrkPage(1); }} placeholder="Account, BIC, category…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={brkStatus} onValueChange={v => { setBrkStatus(v); setBrkPage(1); }}>
                  <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="investigating">Investigating</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                    <SelectItem value="pending_resolution">Pending Resolution</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={brkAccId} onValueChange={v => { setBrkAccId(v); setBrkPage(1); }}>
                  <SelectTrigger className="h-9 w-44 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Accounts</SelectItem>
                    {mockNostroAccounts.map(a => <SelectItem key={a.id} value={a.id}>{a.currency} — {a.counterpartyBank}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={brkChips} onClearAll={() => { setBrkSearch(''); setBrkSeverity('all'); setBrkStatus('all'); setBrkAccId('all'); setBrkPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Break', 'Account / BIC', 'Category', 'Severity', 'Status', 'Variance', 'Age', 'Assignee', 'SLA Due', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {brkPageData.length === 0
                          ? <tr><td colSpan={10} className="px-4 py-10 text-center text-sm text-muted-foreground">No breaks match filters</td></tr>
                          : brkPageData.map(b => {
                            const sevcfg = BREAK_SEV_CFG[b.severity];
                            const stColors: Record<string, string> = { open: 'text-destructive', investigating: 'text-amber-400', escalated: 'text-orange-400', pending_resolution: 'text-cyan-400' };
                            const slaDate = new Date(b.slaDueAt);
                            const slaLabel = b.slaBreached ? 'Breached' : slaDate > new Date() ? `${Math.round((slaDate.getTime() - Date.now()) / 3600000)}h left` : 'Due soon';
                            return (
                              <tr key={b.id} className={cn('border-b border-border/50 hover:bg-muted/20', b.slaBreached && 'bg-destructive/3')}>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">{b.id}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs font-medium text-foreground">{b.accountName.split('—')[0]?.trim()}</p>
                                  <p className="text-[10px] font-mono text-muted-foreground">{b.bic} · {b.currency}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px]">{b.category}</Badge></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full capitalize', sevcfg.bg, sevcfg.color)}>
                                    <span className={cn('w-1.5 h-1.5 rounded-full', sevcfg.dot)} />{b.severity}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap"><span className={cn('text-xs font-medium capitalize', stColors[b.status] ?? 'text-muted-foreground')}>{b.status.replace('_', ' ')}</span></td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">{b.currency} {fmtAmt(b.variance)}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs tabular-nums', b.ageHours > 48 ? 'text-destructive font-medium' : b.ageHours > 24 ? 'text-amber-400' : 'text-muted-foreground')}>{b.ageHours}h</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{b.assignee ?? <span className="italic">Unassigned</span>}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs font-medium', b.slaBreached ? 'text-destructive' : 'text-muted-foreground')}>{slaLabel}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelectedBrk(b)}><ShieldAlert className="w-3 h-3 mr-1" />Investigate</Button>
                                    <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => setEscalateBrk(b)}><Send className="w-3 h-3 mr-1" />Escalate</Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <SmartPagination page={brkPage} pageSize={brkPageSize} total={brkTotal} onPage={p => setBrkPage(p)} onPageSize={ps => { setBrkPageSize(ps); setBrkPage(1); }} className="mt-2" />
            </TabsContent>

            {/* ══ ANALYTICS ══════════════════════════════════════════════ */}
            <TabsContent value="analytics" className="mt-0 space-y-4">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Avg Reconciliation Rate', value: `${overallMatchRate}%`,             color: 'text-emerald-400' },
                  { label: 'Peak Daily Volume',        value: fmtV(Math.max(...weeklyRecRate.map(d => d.breaks))),  color: 'text-amber-400' },
                  { label: 'Total Net Position',       value: fmtAmt(totalBalance),               color: totalBalance >= 0 ? 'text-emerald-400' : 'text-destructive' },
                  { label: 'SLA Compliance Rate',      value: `${Math.round(((SIM_OPEN_BREAKS - SIM_SLA_BREACHED) / SIM_OPEN_BREAKS) * 100)}%`, color: 'text-primary' },
                ].map(k => (
                  <div key={k.label} className="bg-muted/20 rounded-lg border border-border/50 p-3">
                    <p className="text-[11px] text-muted-foreground">{k.label}</p>
                    <p className={cn('text-xl font-bold tabular-nums mt-0.5', k.color)}>{k.value}</p>
                  </div>
                ))}
              </div>

              {/* Reconciliation rate + breaks */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Weekly Reconciliation Rate vs Breaks</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklyRecRate} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis yAxisId="left"  tickFormatter={v => `${v}%`}   domain={[94, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={32} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                        <Bar yAxisId="right" dataKey="breaks" name="Breaks"          fill="#f59e0b" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                        <Bar yAxisId="left"  dataKey="rate"   name="Match Rate %"    fill="#34d399" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Break aging heatmap */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Break Aging Heatmap</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={breakAging} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="range" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={24} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                        <Bar dataKey="critical" name="Critical" stackId="a" fill="#f87171" />
                        <Bar dataKey="high"     name="High"     stackId="a" fill="#fb923c" />
                        <Bar dataKey="medium"   name="Medium"   stackId="a" fill="#f59e0b" />
                        <Bar dataKey="low"      name="Low"      stackId="a" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Portfolio summary table */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Portfolio Summary — All Accounts</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Account', 'CCY', 'Opening', 'Total Debits', 'Total Credits', 'Closing', 'Net Movement', 'Overdraft Util.', 'Health'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {mockNostroAccounts.map(a => {
                          const cfg      = HEALTH_CFG[a.health];
                          const netMov   = a.closingBalance - a.openingBalance;
                          const utilPct  = a.overdraftLimit > 0 ? Math.min(100, Math.max(0, -a.currentBalance) / a.overdraftLimit * 100) : 0;
                          return (
                            <tr key={a.id} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span>{CURRENCY_FLAGS[a.currency] ?? '🏦'}</span>
                                  <span className="text-sm font-medium text-foreground">{a.accountName.split('—')[0]?.trim()}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-xs font-mono">{a.currency}</Badge></td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{fmtAmt(a.openingBalance)}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive">{fmtAmt(a.totalDebits)}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-emerald-400">{fmtAmt(a.totalCredits)}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums font-semibold text-foreground">{fmtAmt(a.closingBalance)}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className={cn('flex items-center gap-1 text-xs tabular-nums font-medium', netMov >= 0 ? 'text-emerald-400' : 'text-destructive')}>
                                  {netMov >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                  {fmtAmt(Math.abs(netMov))}
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap min-w-[120px]">
                                {a.overdraftLimit > 0 ? (
                                  <div className="flex items-center gap-2">
                                    <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                                      <div className={cn('h-full rounded-full', utilPct > 80 ? 'bg-destructive' : utilPct > 50 ? 'bg-amber-400' : 'bg-emerald-400')} style={{ width: `${utilPct}%` }} />
                                    </div>
                                    <span className="text-[10px] text-muted-foreground tabular-nums">{utilPct.toFixed(0)}%</span>
                                  </div>
                                ) : <span className="text-xs text-muted-foreground">N/A</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap"><HealthBadge health={a.health} /></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* ── Dialogs ── */}
          <TransactionDetailDialog tx={selectedTx} onClose={() => setSelectedTx(null)} />
          <SWIFTMessageDetailDialog msg={selectedSwift} onClose={() => setSelectedSwift(null)} onRetry={retrySwiftMsg} />
          <BreakInvestigationDialog
            brk={selectedBrk}
            onClose={() => setSelectedBrk(null)}
            onSave={saveBrkInvestigation}
          />
          <EscalationDialog
            brk={escalateBrk}
            onClose={() => setEscalateBrk(null)}
            onEscalate={escalateBrkHandler}
          />


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Accounts"
        description="Account positions export"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
