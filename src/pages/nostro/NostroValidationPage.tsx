// @ts-nocheck
import { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  SmartPagination, FilterChips, VolumeBanner,
  type FilterChip,
} from '@/components/ui/smart-pagination';

import type { ValidationHistory } from '@/types/types';
import { mockValidationHistory } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import {
  CheckCircle2, XCircle, AlertTriangle, Clock, Play, Loader2,
  ExternalLink, PlusCircle, Download, RefreshCw, Search, Shield,
  BarChart3, ClipboardList, Settings2, History, MoreVertical,
  TrendingUp, TrendingDown, Zap, FileCheck, Upload, Activity,
  AlertCircle, Info, ChevronRight, CheckCheck, X, Ban, ListChecks,
} from 'lucide-react';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Constants & simulated scale ─────────────────────────────────────────────

const SIM_TOTAL_QUEUE      = 847_000;
const SIM_TOTAL_HISTORY    = 12_400_000;
const SIM_VALIDATED_TODAY  = 94_280;
const SIM_FAILED_TODAY     = 2_447;
const SIM_PASS_RATE        = 97.4;
const SIM_AVG_MS           = 820;
const SIM_SLA_BREACHED     = 38;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtV(n: number): string {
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

interface QueueItem {
  id: string; ref: string; msgType: string; amount: number; currency: string;
  account: string; beneficiary: string; bic: string; status: string;
  priority: 'urgent' | 'normal' | 'low'; submittedAt: string; processingMs?: number;
  failureReason?: string;
}

const QUEUE_STATUSES = ['pending', 'validating', 'passed', 'failed', 'warning', 'queued'] as const;
const MSG_TYPES      = ['MT103', 'MT202', 'MT210', 'MT900', 'MT910', 'MT940'] as const;
const CURRENCIES     = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'SGD'];
const ACCOUNTS       = ['NOSTRO-USD-001', 'NOSTRO-EUR-001', 'NOSTRO-GBP-001', 'NOSTRO-JPY-001'];
const FAILURE_REASONS = [
  'Amount exceeds single-tx limit',
  'BIC format invalid',
  'Value date in the past (>5 days)',
  'Beneficiary on watchlist',
  'Currency mismatch with account',
  'Duplicate reference detected',
];

const mockQueue: QueueItem[] = Array.from({ length: 120 }, (_, i) => {
  const st = QUEUE_STATUSES[i % QUEUE_STATUSES.length];
  return {
    id: `q-${String(i + 1).padStart(4, '0')}`,
    ref: `${MSG_TYPES[i % MSG_TYPES.length]}/2026-05-23/${String(i + 1).padStart(3, '0')}`,
    msgType: MSG_TYPES[i % MSG_TYPES.length],
    amount: Math.round((Math.random() * 4_000_000 + 10_000) * 100) / 100,
    currency: CURRENCIES[i % CURRENCIES.length],
    account: ACCOUNTS[i % ACCOUNTS.length],
    beneficiary: ['Acme Corp', 'Deutsche Trade GmbH', 'Tokyo Finance Ltd', 'Swiss Re AG', 'Global FX LLC', 'Euro Clearing BV'][i % 6],
    bic: ['CITIUS33', 'COBADEFF', 'BARCGB22', 'BOTKJPJT', 'UBSWCHZH', 'OCBCSGSG'][i % 6],
    status: st,
    priority: (['urgent', 'normal', 'low'] as const)[i % 3],
    submittedAt: new Date(Date.now() - (i * 3 * 60000)).toISOString(),
    processingMs: st === 'passed' || st === 'failed' || st === 'warning' ? Math.round(Math.random() * 1500 + 200) : undefined,
    failureReason: st === 'failed' ? FAILURE_REASONS[i % FAILURE_REASONS.length] : undefined,
  };
});

interface RuleItem {
  id: string; name: string; field: string; condition: string;
  category: 'schema' | 'business' | 'aml' | 'enrichment' | 'compliance';
  active: boolean; passRate: number; failCount: number; severity: 'blocking' | 'warning' | 'info';
  lastUpdated: string; updatedBy: string;
}

const mockRules: RuleItem[] = [
  { id: 'r1',  name: 'BIC Validation',            field: 'COUNTERPARTY_BIC',  condition: 'Valid SWIFT BIC-11 or BIC-8 format',           category: 'schema',     active: true,  passRate: 98.4, failCount: 112, severity: 'blocking', lastUpdated: '2026-05-20', updatedBy: 'Alice Chen' },
  { id: 'r2',  name: 'Amount Range Check',         field: 'AMOUNT',             condition: 'Amount > 0 AND Amount ≤ 50,000,000',            category: 'business',   active: true,  passRate: 99.8, failCount: 14,  severity: 'blocking', lastUpdated: '2026-04-18', updatedBy: 'Bob Martinez' },
  { id: 'r3',  name: 'Value Date Verification',    field: 'VALUE_DATE',         condition: 'Date within ±5 business days of today',         category: 'business',   active: true,  passRate: 96.8, failCount: 248, severity: 'blocking', lastUpdated: '2026-05-01', updatedBy: 'Alice Chen' },
  { id: 'r4',  name: 'Currency Code Check',        field: 'CURRENCY',           condition: 'ISO 4217 currency code, 3 uppercase chars',     category: 'schema',     active: true,  passRate: 99.9, failCount: 8,   severity: 'blocking', lastUpdated: '2026-01-10', updatedBy: 'Carol Singh' },
  { id: 'r5',  name: 'Beneficiary Screening',      field: 'BENEFICIARY_NAME',   condition: 'Not on OFAC / EU / UN sanctions lists',         category: 'aml',        active: true,  passRate: 99.5, failCount: 37,  severity: 'blocking', lastUpdated: '2026-05-22', updatedBy: 'Dan Okafor' },
  { id: 'r6',  name: 'Reference Format',           field: 'REFERENCE',          condition: 'Matches /^MT[0-9]{3}\\/.{8,20}$/',              category: 'schema',     active: true,  passRate: 97.2, failCount: 189, severity: 'warning',  lastUpdated: '2026-03-05', updatedBy: 'Bob Martinez' },
  { id: 'r7',  name: 'Duplicate Detection',        field: 'TRANSACTION_REF',    condition: 'No identical ref within 24-hour window',        category: 'compliance', active: true,  passRate: 99.7, failCount: 22,  severity: 'blocking', lastUpdated: '2026-05-15', updatedBy: 'Alice Chen' },
  { id: 'r8',  name: 'Account Currency Match',     field: 'CURRENCY',           condition: 'Payment ccy matches nostro account ccy',        category: 'business',   active: true,  passRate: 98.9, failCount: 76,  severity: 'blocking', lastUpdated: '2026-04-28', updatedBy: 'Carol Singh' },
  { id: 'r9',  name: 'AML Velocity Check',         field: 'AMOUNT + ACCOUNT',   condition: 'Total daily flow per account ≤ 200,000,000',    category: 'aml',        active: true,  passRate: 99.2, failCount: 54,  severity: 'blocking', lastUpdated: '2026-05-10', updatedBy: 'Dan Okafor' },
  { id: 'r10', name: 'Enrichment: LEI Lookup',     field: 'BENEFICIARY_BIC',    condition: 'Resolve and attach LEI where available',        category: 'enrichment', active: true,  passRate: 88.1, failCount: 834, severity: 'info',     lastUpdated: '2026-02-14', updatedBy: 'Alice Chen' },
  { id: 'r11', name: 'Message Type Allowed',       field: 'MSG_TYPE',           condition: 'One of: MT103, MT202, MT210, MT900, MT910',     category: 'compliance', active: true,  passRate: 100,  failCount: 0,   severity: 'blocking', lastUpdated: '2026-01-01', updatedBy: 'System' },
  { id: 'r12', name: 'Nostro Balance Check',       field: 'AMOUNT',             condition: 'Projected balance > overdraft limit post-debit', category: 'business',   active: false, passRate: 0,    failCount: 0,   severity: 'blocking', lastUpdated: '2026-05-18', updatedBy: 'Bob Martinez' },
];

// 30-day pass/fail trend
const trend30 = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(Date.now() - (29 - i) * 86400000);
  const total = Math.round(80000 + Math.random() * 30000);
  const passRate = 96 + Math.random() * 3;
  return {
    date: `${d.getMonth() + 1}/${d.getDate()}`,
    passed: Math.round(total * passRate / 100),
    failed: total - Math.round(total * passRate / 100),
    rate: +passRate.toFixed(2),
  };
});

// Pipeline stages
const pipelineStages = [
  { name: 'Message Parse',      category: 'schema',     avgMs: 12,  p99Ms: 45,  passRate: 99.8, status: 'live' },
  { name: 'Schema Validation',  category: 'schema',     avgMs: 18,  p99Ms: 72,  passRate: 97.2, status: 'live' },
  { name: 'Business Rules',     category: 'business',   avgMs: 34,  p99Ms: 120, passRate: 98.1, status: 'live' },
  { name: 'Duplicate Check',    category: 'compliance', avgMs: 22,  p99Ms: 88,  passRate: 99.7, status: 'live' },
  { name: 'AML Screening',      category: 'aml',        avgMs: 210, p99Ms: 820, passRate: 99.4, status: 'live' },
  { name: 'Sanctions Check',    category: 'aml',        avgMs: 185, p99Ms: 640, passRate: 99.6, status: 'live' },
  { name: 'LEI Enrichment',     category: 'enrichment', avgMs: 310, p99Ms: 1200, passRate: 88.1, status: 'degraded' },
  { name: 'Balance Projection', category: 'business',   avgMs: 28,  p99Ms: 95,  passRate: 99.2, status: 'live' },
  { name: 'Result Persisted',   category: 'schema',     avgMs: 8,   p99Ms: 28,  passRate: 100,  status: 'live' },
];

const CATEGORY_CFG: Record<string, { label: string; color: string; bg: string }> = {
  schema:     { label: 'Schema',     color: 'text-primary',       bg: 'bg-primary/10'       },
  business:   { label: 'Business',   color: 'text-amber-400',     bg: 'bg-amber-400/10'     },
  aml:        { label: 'AML',        color: 'text-destructive',   bg: 'bg-destructive/10'   },
  enrichment: { label: 'Enrichment', color: 'text-purple-400',    bg: 'bg-purple-400/10'    },
  compliance: { label: 'Compliance', color: 'text-cyan-400',      bg: 'bg-cyan-400/10'      },
};

const SEVERITY_CFG: Record<string, { color: string; bg: string }> = {
  blocking: { color: 'text-destructive',         bg: 'bg-destructive/10'   },
  warning:  { color: 'text-amber-400',           bg: 'bg-amber-400/10'     },
  info:     { color: 'text-muted-foreground',    bg: 'bg-muted'            },
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  pending:    { label: 'Pending',    color: 'text-amber-400',   bg: 'bg-amber-400/10'   },
  validating: { label: 'Validating', color: 'text-blue-400',    bg: 'bg-blue-400/10'    },
  passed:     { label: 'Passed',     color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  failed:     { label: 'Failed',     color: 'text-destructive', bg: 'bg-destructive/10' },
  warning:    { label: 'Warning',    color: 'text-amber-400',   bg: 'bg-amber-400/10'   },
  queued:     { label: 'Queued',     color: 'text-muted-foreground', bg: 'bg-muted'     },
};

// Failure category breakdown (pie)
const failurePieData = [
  { name: 'Value Date',     value: 248, color: '#f87171' },
  { name: 'Reference Fmt',  value: 189, color: '#fb923c' },
  { name: 'AML Match',      value: 91,  color: '#f59e0b' },
  { name: 'BIC Invalid',    value: 112, color: '#a78bfa' },
  { name: 'Amount Limit',   value: 14,  color: '#38bdf8' },
  { name: 'Duplicate',      value: 22,  color: '#6ee7b7' },
];

// Avg validation time by msg type
const avgTimeByType = [
  { type: 'MT103', avgMs: 720,  p99: 1800 },
  { type: 'MT202', avgMs: 840,  p99: 2100 },
  { type: 'MT210', avgMs: 650,  p99: 1600 },
  { type: 'MT900', avgMs: 580,  p99: 1400 },
  { type: 'MT910', avgMs: 610,  p99: 1500 },
  { type: 'MT940', avgMs: 920,  p99: 2400 },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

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

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? { label: status, color: 'text-muted-foreground', bg: 'bg-muted' };
  return (
    <span className={cn('inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>
      {cfg.label}
      {status === 'validating' && <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />}
    </span>
  );
}

function CategoryBadge({ cat }: { cat: string }) {
  const cfg = CATEGORY_CFG[cat] ?? { label: cat, color: 'text-muted-foreground', bg: 'bg-muted' };
  return <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize', cfg.bg, cfg.color)}>{cfg.label}</span>;
}

function PipelineStageRow({ stage, index, isLast }: { stage: typeof pipelineStages[0]; index: number; isLast: boolean }) {
  const statusColor = stage.status === 'live' ? 'text-emerald-400 bg-emerald-400/10' : 'text-amber-400 bg-amber-400/10';
  const passColor   = stage.passRate >= 99 ? 'text-emerald-400' : stage.passRate >= 95 ? 'text-amber-400' : 'text-destructive';
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className={cn('w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0', stage.status === 'live' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-amber-400/15 text-amber-400')}>
          {index + 1}
        </div>
        {!isLast && <div className="w-px flex-1 bg-border/60 mt-1 mb-1 min-h-[12px]" />}
      </div>
      <div className="flex-1 min-w-0 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-foreground">{stage.name}</span>
          <CategoryBadge cat={stage.category} />
          <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize', statusColor)}>{stage.status}</span>
        </div>
        <div className="flex items-center gap-4 mt-1 flex-wrap">
          <span className="text-xs text-muted-foreground tabular-nums">avg <span className="text-foreground font-medium">{stage.avgMs}ms</span></span>
          <span className="text-xs text-muted-foreground tabular-nums">p99 <span className="text-foreground font-medium">{stage.p99Ms}ms</span></span>
          <span className={cn('text-xs font-semibold tabular-nums', passColor)}>{stage.passRate}% pass</span>
        </div>
        <div className="h-1 bg-muted rounded-full mt-1.5 overflow-hidden w-full max-w-[240px]">
          <div className={cn('h-full rounded-full', stage.passRate >= 99 ? 'bg-emerald-400' : stage.passRate >= 95 ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${stage.passRate}%` }} />
        </div>
      </div>
    </div>
  );
}

// ─── Validation result panel (inline after run) ───────────────────────────────

const SAMPLE_MT202 = `{
  "msgType": "MT202",
  "ref": "FT2605230001",
  "valueDate": "2026-05-24",
  "amount": 1250000,
  "currency": "USD",
  "senderBIC": "CITIUS33",
  "receiverBIC": "DEUTDEFF",
  "beneficiary": "Global Trade Partners LLC",
  "account": "NOSTRO-USD-001"
}`;

interface ValidationRunResult {
  field: string; rule: string; status: 'passed' | 'failed' | 'warning'; message?: string;
}

function ValidationRunPanel() {
  const [exportOpen, setExportOpen] = useState(false);
  const [input, setInput] = useState(SAMPLE_MT202);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<ValidationRunResult[] | null>(null);
  const [runMs, setRunMs] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const runValidation = async () => {
    setRunning(true);
    setResults(null);
    const start = Date.now();
    await new Promise(r => setTimeout(r, 1200));
    const elapsed = Date.now() - start;
    setRunMs(elapsed);
    const hasPastDate = input.includes('"valueDate": "2026-05-20"');
    setResults([
      { field: 'msgType',     rule: 'Message Type Allowed',   status: 'passed' },
      { field: 'receiverBIC', rule: 'BIC Validation',         status: 'passed', message: 'DEUTDEFF — valid SWIFT BIC-8' },
      { field: 'amount',      rule: 'Amount Range Check',     status: 'passed', message: 'USD 1,250,000 within limits' },
      { field: 'valueDate',   rule: 'Value Date Verification', status: hasPastDate ? 'failed' : 'passed', message: hasPastDate ? 'Value date 3 days in the past (threshold: ±5 bd)' : '2026-05-24 — within range' },
      { field: 'currency',    rule: 'Currency Code Check',    status: 'passed', message: 'USD — valid ISO 4217' },
      { field: 'beneficiary', rule: 'Beneficiary Screening',  status: 'passed', message: 'No sanctions match found' },
      { field: 'ref',         rule: 'Reference Format',       status: 'passed' },
      { field: 'beneficiary', rule: 'AML Velocity Check',     status: 'warning', message: 'Cumulative daily flow at 78% of limit' },
    ]);
    setRunning(false);
  };

  const passed  = results?.filter(r => r.status === 'passed').length  ?? 0;
  const failed  = results?.filter(r => r.status === 'failed').length  ?? 0;
  const warning = results?.filter(r => r.status === 'warning').length ?? 0;
  const overall = results === null ? null : failed > 0 ? 'failed' : warning > 0 ? 'warning' : 'passed';

  return (
    <>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Input panel */}
      <div className="space-y-3">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-balance">MT Message / Transaction JSON</CardTitle>
              <div className="flex gap-1.5">
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setInput(SAMPLE_MT202); setResults(null); }}>
                  <RefreshCw className="w-3 h-3 mr-1" />Reset
                </Button>
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => fileRef.current?.click()}>
                  <Upload className="w-3 h-3 mr-1" />Upload
                </Button>
                <input ref={fileRef} type="file" accept=".json,.txt" className="hidden" onChange={() => toast.info('File loaded')} />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              className="w-full h-48 bg-muted/30 border border-border rounded-md p-3 text-xs font-mono text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary"
              value={input}
              onChange={e => { setInput(e.target.value); setResults(null); }}
            />
            <Button onClick={runValidation} disabled={running} className="w-full">
              {running ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}
              {running ? 'Running validation pipeline…' : 'Run Validation'}
            </Button>
          </CardContent>
        </Card>

        {/* Active rules summary */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Active Rules ({mockRules.filter(r => r.active).length})</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {Object.keys(CATEGORY_CFG).map(cat => {
              const cnt = mockRules.filter(r => r.category === cat && r.active).length;
              if (cnt === 0) return null;
              const cfg = CATEGORY_CFG[cat];
              return (
                <div key={cat} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={cn('w-2 h-2 rounded-full', cfg.color.replace('text-', 'bg-'))} />
                    <span className="text-muted-foreground capitalize">{cfg.label} rules</span>
                  </div>
                  <span className="font-semibold text-foreground">{cnt}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Results panel */}
      <div>
        <Card className={cn('h-full', overall === 'passed' ? 'border-emerald-400/30' : overall === 'failed' ? 'border-destructive/30' : overall === 'warning' ? 'border-amber-400/30' : '')}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-balance">Validation Results</CardTitle>
              {results && <span className="text-xs text-muted-foreground tabular-nums">{runMs}ms</span>}
            </div>
          </CardHeader>
          <CardContent>
            {running && (
              <div className="space-y-3">
                {pipelineStages.slice(0, 5).map((s, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Loader2 className={cn('w-4 h-4 shrink-0', i === 2 ? 'text-primary animate-spin' : i < 2 ? 'text-emerald-400' : 'text-muted-foreground')} />
                    <span className="text-sm text-muted-foreground">{s.name}</span>
                    {i < 2 && <span className="ml-auto text-xs text-emerald-400">✓</span>}
                    {i === 2 && <span className="ml-auto text-xs text-primary">Running…</span>}
                  </div>
                ))}
              </div>
            )}
            {!running && results === null && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                <FileCheck className="w-8 h-8 mx-auto mb-2 opacity-30" />
                Paste an MT message and click Run Validation
              </div>
            )}
            {!running && results !== null && (
              <div className="space-y-3">
                {/* Overall badge */}
                <div className={cn('rounded-lg p-3 flex items-center justify-between gap-3 flex-wrap',
                  overall === 'passed' ? 'bg-emerald-400/10' : overall === 'failed' ? 'bg-destructive/10' : 'bg-amber-400/10')}>
                  <div className="flex items-center gap-2">
                    {overall === 'passed'  && <CheckCheck className="w-5 h-5 text-emerald-400" />}
                    {overall === 'failed'  && <XCircle    className="w-5 h-5 text-destructive"  />}
                    {overall === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
                    <span className={cn('font-semibold text-sm capitalize', overall === 'passed' ? 'text-emerald-400' : overall === 'failed' ? 'text-destructive' : 'text-amber-400')}>{overall}</span>
                  </div>
                  <div className="flex gap-3 text-xs">
                    <span className="text-emerald-400 font-semibold">{passed} passed</span>
                    {warning > 0 && <span className="text-amber-400 font-semibold">{warning} warnings</span>}
                    {failed  > 0 && <span className="text-destructive font-semibold">{failed} failed</span>}
                  </div>
                </div>
                {/* Per-rule results */}
                <div className="space-y-2 max-h-[340px] overflow-y-auto">
                  {results.map((r, i) => (
                    <div key={i} className={cn('flex items-start gap-3 rounded-lg p-2.5 border',
                      r.status === 'passed'  ? 'border-emerald-400/15 bg-emerald-400/5'  :
                      r.status === 'failed'  ? 'border-destructive/20 bg-destructive/5'   :
                      'border-amber-400/20 bg-amber-400/5')}>
                      {r.status === 'passed'  && <CheckCircle2   className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                      {r.status === 'failed'  && <XCircle        className="w-4 h-4 text-destructive   shrink-0 mt-0.5" />}
                      {r.status === 'warning' && <AlertTriangle  className="w-4 h-4 text-amber-400     shrink-0 mt-0.5" />}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-foreground">{r.rule}</span>
                          <span className="text-[10px] font-mono text-muted-foreground shrink-0">{r.field}</span>
                        </div>
                        {r.message && <p className="text-[11px] text-muted-foreground mt-0.5">{r.message}</p>}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button variant="secondary" size="sm" className="h-8 text-xs flex-1" onClick={() => toast.success('Validation result saved')}>
                    <ClipboardList className="w-3.5 h-3.5 mr-1.5" />Save Result
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>

    <ExportReportDialog
      open={exportOpen}
      onOpenChange={setExportOpen}
      reportName="Validation Results"
      description="Message validation results"
      columns={[]}
      rows={[]}
    />
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function NostroValidationPage() {
  const [exportOpen, setExportOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');

  // ── Queue tab ──
  const [qSearch, setQSearch]       = useState('');
  const [qStatus, setQStatus]       = useState('all');
  const [qMsgType, setQMsgType]     = useState('all');
  const [qCurrency, setQCurrency]   = useState('all');
  const [qPriority, setQPriority]   = useState('all');
  const [qPage, setQPage]           = useState(1);
  const [qPageSize, setQPageSize]   = useState(50);

  // ── Rules tab ──
  const [rSearch, setRSearch]       = useState('');
  const [rCategory, setRCategory]   = useState('all');
  const [rActive, setRActive]       = useState('all');
  const [rSeverity, setRSeverity]   = useState('all');
  const [showAddRule, setShowAddRule] = useState(false);

  // ── History tab ──
  const [hSearch, setHSearch]       = useState('');
  const [hStatus, setHStatus]       = useState('all');
  const [hCurrency, setHCurrency]   = useState('all');
  const [hDateFrom, setHDateFrom]   = useState('');
  const [hDateTo, setHDateTo]       = useState('');
  const [hPage, setHPage]           = useState(1);
  const [hPageSize, setHPageSize]   = useState(25);

  // ─── Derived ─────────────────────────────────────────────────────────────

  const filteredQueue = useMemo(() => {
    let q = mockQueue;
    if (qSearch)            { const s = qSearch.toLowerCase(); q = q.filter(x => x.ref.toLowerCase().includes(s) || x.beneficiary.toLowerCase().includes(s) || x.bic.toLowerCase().includes(s)); }
    if (qStatus   !== 'all') q = q.filter(x => x.status   === qStatus);
    if (qMsgType  !== 'all') q = q.filter(x => x.msgType  === qMsgType);
    if (qCurrency !== 'all') q = q.filter(x => x.currency === qCurrency);
    if (qPriority !== 'all') q = q.filter(x => x.priority === qPriority);
    return q;
  }, [qSearch, qStatus, qMsgType, qCurrency, qPriority]);

  const qTotal    = qSearch || qStatus !== 'all' || qMsgType !== 'all' || qCurrency !== 'all' || qPriority !== 'all'
    ? filteredQueue.length : SIM_TOTAL_QUEUE;
  const qPageData = filteredQueue.slice((qPage - 1) * Math.min(qPageSize, filteredQueue.length), qPage * Math.min(qPageSize, filteredQueue.length));

  const qChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (qStatus   !== 'all') chips.push({ key: 'st', label: `Status: ${qStatus}`,     onRemove: () => { setQStatus('all');   setQPage(1); } });
    if (qMsgType  !== 'all') chips.push({ key: 'm',  label: `Type: ${qMsgType}`,      onRemove: () => { setQMsgType('all');  setQPage(1); } });
    if (qCurrency !== 'all') chips.push({ key: 'c',  label: `CCY: ${qCurrency}`,      onRemove: () => { setQCurrency('all'); setQPage(1); } });
    if (qPriority !== 'all') chips.push({ key: 'p',  label: `Priority: ${qPriority}`, onRemove: () => { setQPriority('all'); setQPage(1); } });
    if (qSearch)              chips.push({ key: 'q',  label: `"${qSearch}"`,           onRemove: () => { setQSearch('');     setQPage(1); } });
    return chips;
  }, [qStatus, qMsgType, qCurrency, qPriority, qSearch]);

  const filteredRules = useMemo(() => {
    let r = mockRules;
    if (rSearch)              { const s = rSearch.toLowerCase(); r = r.filter(x => x.name.toLowerCase().includes(s) || x.field.toLowerCase().includes(s)); }
    if (rCategory !== 'all')  r = r.filter(x => x.category === rCategory);
    if (rActive   !== 'all')  r = r.filter(x => (rActive === 'active') === x.active);
    if (rSeverity !== 'all')  r = r.filter(x => x.severity === rSeverity);
    return r;
  }, [rSearch, rCategory, rActive, rSeverity]);

  const filteredHistory = useMemo(() => {
    let h = mockValidationHistory as ValidationHistory[];
    if (hSearch)              { const s = hSearch.toLowerCase(); h = h.filter(x => x.requestReference.toLowerCase().includes(s) || x.beneficiary.toLowerCase().includes(s)); }
    if (hStatus   !== 'all')  h = h.filter(x => x.status   === hStatus);
    if (hCurrency !== 'all')  h = h.filter(x => x.currency === hCurrency);
    if (hDateFrom)             h = h.filter(x => x.valueDate >= hDateFrom);
    if (hDateTo)               h = h.filter(x => x.valueDate <= hDateTo);
    return h;
  }, [hSearch, hStatus, hCurrency, hDateFrom, hDateTo]);

  const hTotal    = hSearch || hStatus !== 'all' || hCurrency !== 'all' || hDateFrom || hDateTo
    ? filteredHistory.length : SIM_TOTAL_HISTORY;
  const hPageData = filteredHistory.slice((hPage - 1) * Math.min(hPageSize, filteredHistory.length), hPage * Math.min(hPageSize, filteredHistory.length));

  const hChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (hStatus   !== 'all') chips.push({ key: 'st', label: `Status: ${hStatus}`,     onRemove: () => { setHStatus('all');   setHPage(1); } });
    if (hCurrency !== 'all') chips.push({ key: 'c',  label: `CCY: ${hCurrency}`,      onRemove: () => { setHCurrency('all'); setHPage(1); } });
    if (hDateFrom)            chips.push({ key: 'df', label: `From: ${hDateFrom}`,     onRemove: () => { setHDateFrom('');   setHPage(1); } });
    if (hDateTo)              chips.push({ key: 'dt', label: `To: ${hDateTo}`,         onRemove: () => { setHDateTo('');     setHPage(1); } });
    if (hSearch)              chips.push({ key: 'q',  label: `"${hSearch}"`,           onRemove: () => { setHSearch('');     setHPage(1); } });
    return chips;
  }, [hStatus, hCurrency, hDateFrom, hDateTo, hSearch]);

  // Stats aggregates
  const activeRuleCount   = mockRules.filter(r => r.active).length;
  const queueProcessing   = mockQueue.filter(q => q.status === 'validating').length;
  const queueFailed       = mockQueue.filter(q => q.status === 'failed').length;

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Nostro Validation"
          guideKey="nostro_validation"
          description={`Pre-SWIFT transaction validation pipeline · ${fmtV(SIM_VALIDATED_TODAY)} validated today · ${activeRuleCount} active rules`}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" className="h-8" onClick={() => { setActiveTab('validate'); }}>
                <Play className="w-3.5 h-3.5 mr-1.5" />Validate
              </Button>
              <Button variant="ghost" size="sm" className="h-8" onClick={() => setExportOpen(true)}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toast.success('Pipeline refreshed')}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          }
        >
          {/* Global KPI strip */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-5">
            <KpiCard label="Validated Today"  value={fmtV(SIM_VALIDATED_TODAY)}  sub="vs 87.2K yesterday"           colorClass="text-foreground"   Icon={CheckCircle2} trend="up" />
            <KpiCard label="Pass Rate"         value={`${SIM_PASS_RATE}%`}        sub="last 24 hours"                colorClass="text-emerald-400"  Icon={CheckCheck}   trend="up" />
            <KpiCard label="Failed"            value={fmtV(SIM_FAILED_TODAY)}     sub={`${SIM_SLA_BREACHED} SLA breached`} colorClass="text-destructive" Icon={XCircle}  alert={SIM_FAILED_TODAY > 0} />
            <KpiCard label="Queue Depth"       value={fmtV(SIM_TOTAL_QUEUE)}      sub={`${queueProcessing} processing`} colorClass="text-amber-400"  Icon={Activity}     />
            <KpiCard label="Avg Latency"       value={`${SIM_AVG_MS}ms`}          sub="p99: 2.1s"                    colorClass="text-primary"      Icon={Zap}          />
          </div>

          {/* Status strip */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { label: 'Within SLA',    count: SIM_TOTAL_QUEUE - SIM_SLA_BREACHED, pct: Math.round(((SIM_TOTAL_QUEUE - SIM_SLA_BREACHED) / SIM_TOTAL_QUEUE) * 100), color: 'text-emerald-400', bg: 'bg-emerald-400/5 border-emerald-400/20' },
              { label: 'SLA Warning',   count: Math.round(SIM_TOTAL_QUEUE * 0.002), pct: 0,  color: 'text-amber-400',   bg: 'bg-amber-400/5 border-amber-400/20' },
              { label: 'SLA Breached',  count: SIM_SLA_BREACHED,                   pct: Math.round((SIM_SLA_BREACHED / SIM_TOTAL_QUEUE) * 100 * 10) / 10, color: 'text-destructive', bg: 'bg-destructive/5 border-destructive/20' },
            ].map(s => (
              <div key={s.label} className={cn('rounded-lg border p-3 flex items-center justify-between gap-4', s.bg)}>
                <div>
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  <p className={cn('text-lg font-bold tabular-nums mt-0.5', s.color)}>{typeof s.count === 'number' ? fmtV(s.count) : s.count}</p>
                </div>
                <span className={cn('text-xl font-bold tabular-nums', s.color)}>{s.pct}%</span>
              </div>
            ))}
          </div>

          {/* Degraded pipeline alert */}
          {pipelineStages.some(s => s.status === 'degraded') && (
            <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-4 py-3 flex items-center gap-3 mb-5 flex-wrap">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-amber-400">Pipeline stage degraded: LEI Enrichment</p>
                <p className="text-[11px] text-muted-foreground">Pass rate dropped to 88.1% — external LEI service latency elevated. Non-blocking; transactions continue.</p>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs text-amber-400 border border-amber-400/30 hover:bg-amber-400/10" onClick={() => setActiveTab('overview')}>
                View Pipeline
              </Button>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/30 border border-border mb-5">
              <TabsTrigger value="overview"  className="gap-1.5"><Activity       className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="validate"  className="gap-1.5"><Play           className="w-3.5 h-3.5" />Validate</TabsTrigger>
              <TabsTrigger value="queue"     className="gap-1.5"><ListChecks     className="w-3.5 h-3.5" />Queue
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_TOTAL_QUEUE)}</span>
              </TabsTrigger>
              <TabsTrigger value="rules"     className="gap-1.5"><Settings2      className="w-3.5 h-3.5" />Rules
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{activeRuleCount}</span>
              </TabsTrigger>
              <TabsTrigger value="history"   className="gap-1.5"><History        className="w-3.5 h-3.5" />History
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_TOTAL_HISTORY)}</span>
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-1.5"><BarChart3      className="w-3.5 h-3.5" />Analytics</TabsTrigger>
            </TabsList>

            {/* ══ OVERVIEW ═══════════════════════════════════════════════ */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 7-day trend */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Pass / Fail Volume — 7 Days</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-48 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={trend30.slice(-7)} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tickFormatter={v => fmtV(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={44} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtV(v), '']} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                          <Bar dataKey="passed" name="Passed" stackId="a" fill="#34d399" radius={[0, 0, 0, 0]} />
                          <Bar dataKey="failed" name="Failed" stackId="a" fill="#f87171" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Rule performance */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Rule Performance (Top by Failures)</CardTitle></CardHeader>
                  <CardContent className="space-y-2.5">
                    {[...mockRules].filter(r => r.active).sort((a, b) => b.failCount - a.failCount).slice(0, 6).map(rule => {
                      const pct = rule.passRate;
                      return (
                        <div key={rule.id} className="flex items-center gap-3">
                          <CategoryBadge cat={rule.category} />
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium truncate">{rule.name}</span>
                              <span className="tabular-nums text-muted-foreground shrink-0 ml-2">{rule.failCount} fails</span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className={cn('h-full rounded-full', pct >= 99 ? 'bg-emerald-400' : pct >= 96 ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <span className={cn('text-xs font-semibold tabular-nums w-12 text-right shrink-0', pct >= 99 ? 'text-emerald-400' : pct >= 96 ? 'text-amber-400' : 'text-destructive')}>{pct}%</span>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              {/* Validation pipeline */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-balance">Validation Pipeline — Stage Status</CardTitle>
                    <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-400/40">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />Live
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                    {pipelineStages.map((stage, i) => (
                      <PipelineStageRow key={i} stage={stage} index={i} isLast={i === pipelineStages.length - 1} />
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Recent failures */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-balance">Recent Failures</CardTitle>
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => { setActiveTab('queue'); setQStatus('failed'); }}>View All</Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Reference', 'Type', 'Amount', 'Failure Reason', 'Submitted', 'Action'].map(h => (
                            <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {mockQueue.filter(q => q.status === 'failed').slice(0, 6).map(q => (
                          <tr key={q.id} className="border-b border-border/50 hover:bg-muted/20">
                            <td className="px-4 py-2.5 font-mono text-xs text-foreground whitespace-nowrap">{q.ref}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">{q.msgType}</span></td>
                            <td className="px-4 py-2.5 text-xs tabular-nums whitespace-nowrap">{q.currency} {q.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                            <td className="px-4 py-2.5 text-xs text-destructive whitespace-nowrap">{q.failureReason ?? '—'}</td>
                            <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{new Date(q.submittedAt).toLocaleTimeString()}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.info(`Reviewing ${q.ref}`)}>Review</Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ VALIDATE ═══════════════════════════════════════════════ */}
            <TabsContent value="validate" className="mt-0">
              <ValidationRunPanel />
            </TabsContent>

            {/* ══ QUEUE ══════════════════════════════════════════════════ */}
            <TabsContent value="queue" className="mt-0 space-y-3">
              <VolumeBanner total={SIM_TOTAL_QUEUE} entity="transactions in queue" filtered={qChips.length > 0 ? filteredQueue.length : undefined} pageSize={qPageSize} />

              {/* Status quick-filter chips */}
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {QUEUE_STATUSES.map(st => {
                  const cnt = mockQueue.filter(q => q.status === st).length;
                  const cfg = STATUS_CFG[st];
                  return (
                    <button key={st} onClick={() => { setQStatus(qStatus === st ? 'all' : st); setQPage(1); }}
                      className={cn('rounded-lg border border-border/50 p-2.5 text-left transition-all hover:opacity-80', cfg.bg, qStatus === st && 'ring-2 ring-current')}>
                      <p className={cn('text-base font-bold tabular-nums', cfg.color)}>{cnt}</p>
                      <p className="text-[10px] text-muted-foreground capitalize mt-0.5">{cfg.label}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={qSearch} onChange={e => { setQSearch(e.target.value); setQPage(1); }} placeholder="Reference, beneficiary, BIC…" className="h-9 pl-8 text-sm w-56" />
                </div>
                <Select value={qMsgType} onValueChange={v => { setQMsgType(v); setQPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {MSG_TYPES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={qCurrency} onValueChange={v => { setQCurrency(v); setQPage(1); }}>
                  <SelectTrigger className="h-9 w-28 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All CCY</SelectItem>
                    {CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={qPriority} onValueChange={v => { setQPriority(v); setQPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => toast.success('Failed items re-queued')}>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Re-queue Failed ({queueFailed})
                  </Button>
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={qChips} onClearAll={() => { setQSearch(''); setQStatus('all'); setQMsgType('all'); setQCurrency('all'); setQPriority('all'); setQPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Reference', 'Type', 'Priority', 'Account', 'Amount', 'Beneficiary / BIC', 'Status', 'Latency', 'Failure Reason', 'Submitted', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {qPageData.length === 0
                          ? <tr><td colSpan={11} className="px-4 py-10 text-center text-sm text-muted-foreground">No queue items match filters</td></tr>
                          : qPageData.map(q => {
                            const pColors: Record<string, string> = { urgent: 'text-destructive', normal: 'text-foreground', low: 'text-muted-foreground' };
                            return (
                              <tr key={q.id} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="px-4 py-3 font-mono text-xs text-foreground whitespace-nowrap">{q.ref}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">{q.msgType}</span></td>
                                <td className="px-4 py-3 whitespace-nowrap"><span className={cn('text-xs font-medium capitalize', pColors[q.priority])}>{q.priority}</span></td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{q.account.replace('NOSTRO-', '')}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums font-medium text-foreground">{q.currency} {q.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs font-medium text-foreground">{q.beneficiary}</p>
                                  <p className="text-[10px] font-mono text-muted-foreground">{q.bic}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={q.status} /></td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{q.processingMs != null ? `${q.processingMs}ms` : '—'}</td>
                                <td className="px-4 py-3 whitespace-nowrap max-w-[200px] truncate">
                                  {q.failureReason ? <span className="text-xs text-destructive">{q.failureReason}</span> : <span className="text-xs text-muted-foreground">—</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(q.submittedAt).toLocaleTimeString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.info(`Reviewing ${q.ref}`)}>Review</Button>
                                    {q.status === 'failed' && (
                                      <Button variant="ghost" size="sm" className="h-7 text-xs text-amber-400" onClick={() => toast.success('Re-queued')}>Retry</Button>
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

              <SmartPagination page={qPage} pageSize={qPageSize} total={qTotal} onPage={p => setQPage(p)} onPageSize={ps => { setQPageSize(ps); setQPage(1); }} className="mt-2" />
            </TabsContent>

            {/* ══ RULES ══════════════════════════════════════════════════ */}
            <TabsContent value="rules" className="mt-0 space-y-3">
              {/* Category summary */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {Object.entries(CATEGORY_CFG).map(([cat, cfg]) => {
                  const active = mockRules.filter(r => r.category === cat && r.active).length;
                  const total  = mockRules.filter(r => r.category === cat).length;
                  return (
                    <button key={cat} onClick={() => setRCategory(rCategory === cat ? 'all' : cat)}
                      className={cn('rounded-lg border border-border/50 p-3 text-left transition-all hover:opacity-80', cfg.bg, rCategory === cat && 'ring-2 ring-current')}>
                      <p className={cn('text-lg font-bold tabular-nums', cfg.color)}>{active}/{total}</p>
                      <p className="text-[11px] text-muted-foreground capitalize mt-0.5">{cfg.label}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={rSearch} onChange={e => setRSearch(e.target.value)} placeholder="Rule name, field…" className="h-9 pl-8 text-sm w-48" />
                </div>
                <Select value={rActive} onValueChange={setRActive}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={rSeverity} onValueChange={setRSeverity}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Severity</SelectItem>
                    <SelectItem value="blocking">Blocking</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto">
                  <Button variant="secondary" size="sm" className="h-9 text-xs" onClick={() => setShowAddRule(!showAddRule)}>
                    <PlusCircle className="w-3.5 h-3.5 mr-1.5" />Add Rule
                  </Button>
                </div>
              </div>

              {/* Add rule inline form */}
              {showAddRule && (
                <Card className="border-primary/30 bg-primary/5">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">New Validation Rule</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                      <Input placeholder="Rule name" className="h-9 text-sm" />
                      <Input placeholder="Field (e.g. AMOUNT)" className="h-9 text-sm font-mono" />
                      <Input placeholder="Condition expression" className="h-9 text-sm" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                      <Select><SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Category" /></SelectTrigger>
                        <SelectContent>
                          {Object.keys(CATEGORY_CFG).map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select><SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Severity" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="blocking">Blocking</SelectItem>
                          <SelectItem value="warning">Warning</SelectItem>
                          <SelectItem value="info">Info</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input placeholder="Description (optional)" className="h-9 text-sm" />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => { toast.success('Rule created'); setShowAddRule(false); }}><CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />Create Rule</Button>
                      <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setShowAddRule(false)}><X className="w-3.5 h-3.5 mr-1" />Cancel</Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Rule', 'Field', 'Condition', 'Category', 'Severity', 'Pass Rate', 'Failures', 'Status', 'Updated', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRules.length === 0
                          ? <tr><td colSpan={10} className="px-4 py-10 text-center text-sm text-muted-foreground">No rules match filters</td></tr>
                          : filteredRules.map(rule => {
                            const sevcfg = SEVERITY_CFG[rule.severity];
                            return (
                              <tr key={rule.id} className={cn('border-b border-border/50 hover:bg-muted/20', !rule.active && 'opacity-50')}>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-sm font-medium text-foreground">{rule.name}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">{rule.field}</td>
                                <td className="px-4 py-3 max-w-[220px] truncate text-xs text-muted-foreground">{rule.condition}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><CategoryBadge cat={rule.category} /></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full capitalize', sevcfg.bg, sevcfg.color)}>{rule.severity}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {rule.active ? (
                                    <div className="flex items-center gap-2 min-w-[80px]">
                                      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                        <div className={cn('h-full rounded-full', rule.passRate >= 99 ? 'bg-emerald-400' : rule.passRate >= 95 ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${rule.passRate}%` }} />
                                      </div>
                                      <span className={cn('text-xs font-semibold tabular-nums w-10 shrink-0', rule.passRate >= 99 ? 'text-emerald-400' : rule.passRate >= 95 ? 'text-amber-400' : 'text-destructive')}>{rule.passRate}%</span>
                                    </div>
                                  ) : <span className="text-xs text-muted-foreground">—</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{rule.active ? rule.failCount.toLocaleString() : '—'}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant={rule.active ? 'default' : 'secondary'} className="text-xs">{rule.active ? 'Active' : 'Inactive'}</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs text-muted-foreground">{rule.lastUpdated}</p>
                                  <p className="text-[10px] text-muted-foreground/60">{rule.updatedBy}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-3.5 h-3.5" /></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => toast.info('Edit rule')}><Settings2 className="w-3.5 h-3.5 mr-2" />Edit</DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => toast.success(rule.active ? 'Rule deactivated' : 'Rule activated')}>{rule.active ? <Ban className="w-3.5 h-3.5 mr-2" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-2" />}{rule.active ? 'Deactivate' : 'Activate'}</DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => toast.info('Viewing rule history')}><History className="w-3.5 h-3.5 mr-2" />History</DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => toast.info('Running test validation')}><Play className="w-3.5 h-3.5 mr-2" />Test Rule</DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ HISTORY ════════════════════════════════════════════════ */}
            <TabsContent value="history" className="mt-0 space-y-3">
              <VolumeBanner total={SIM_TOTAL_HISTORY} entity="validation records" filtered={hChips.length > 0 ? filteredHistory.length : undefined} pageSize={hPageSize} />

              {/* Status buckets */}
              <div className="grid grid-cols-3 gap-3">
                {['passed', 'warning', 'failed'].map(st => {
                  const cnt = mockValidationHistory.filter(h => h.status === st).length;
                  const cfg = STATUS_CFG[st];
                  return (
                    <button key={st} onClick={() => { setHStatus(hStatus === st ? 'all' : st); setHPage(1); }}
                      className={cn('rounded-lg border border-border/50 p-3 text-left transition-all hover:opacity-80', cfg.bg, hStatus === st && 'ring-2 ring-current')}>
                      <p className={cn('text-xl font-bold tabular-nums', cfg.color)}>{cnt}</p>
                      <p className="text-[11px] text-muted-foreground capitalize mt-0.5">{cfg.label}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={hSearch} onChange={e => { setHSearch(e.target.value); setHPage(1); }} placeholder="Reference, beneficiary…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={hStatus} onValueChange={v => { setHStatus(v); setHPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="passed">Passed</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={hCurrency} onValueChange={v => { setHCurrency(v); setHPage(1); }}>
                  <SelectTrigger className="h-9 w-28 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All CCY</SelectItem>
                    {[...new Set(mockValidationHistory.map(h => h.currency))].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input type="date" value={hDateFrom} onChange={e => { setHDateFrom(e.target.value); setHPage(1); }} className="h-9 text-sm w-36" />
                <Input type="date" value={hDateTo}   onChange={e => { setHDateTo(e.target.value); setHPage(1); }}   className="h-9 text-sm w-36" />
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={hChips} onClearAll={() => { setHSearch(''); setHStatus('all'); setHCurrency('all'); setHDateFrom(''); setHDateTo(''); setHPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Reference', 'Account', 'Amount', 'Beneficiary / BIC', 'Value Date', 'Status', 'Rules', 'Validated At', 'Detail'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {hPageData.length === 0
                          ? <tr><td colSpan={9} className="px-4 py-10 text-center text-sm text-muted-foreground">No records match filters</td></tr>
                          : hPageData.map(h => {
                            const passed  = h.rules.filter(r => r.status === 'passed').length;
                            const failed  = h.rules.filter(r => r.status === 'failed').length;
                            const warning = h.rules.filter(r => r.status === 'warning').length;
                            return (
                              <tr key={h.id} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="px-4 py-3 font-mono text-xs text-foreground whitespace-nowrap">{h.requestReference}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{h.account}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums font-medium">{h.currency} {h.amount.toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs text-foreground">{h.beneficiary}</p>
                                  <p className="text-[10px] font-mono text-muted-foreground">{h.bic}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{h.valueDate}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={h.status} /></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1.5 text-xs tabular-nums">
                                    <span className="text-emerald-400 font-medium">{passed}✓</span>
                                    {warning > 0 && <span className="text-amber-400 font-medium">{warning}!</span>}
                                    {failed  > 0 && <span className="text-destructive font-medium">{failed}✗</span>}
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(h.validatedAt).toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" asChild>
                                    <Link to={`/preswift/nostro/validation/history/${h.requestReference}`}>
                                      Detail <ExternalLink className="w-3 h-3 ml-1" />
                                    </Link>
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <SmartPagination page={hPage} pageSize={hPageSize} total={hTotal} onPage={p => setHPage(p)} onPageSize={ps => { setHPageSize(ps); setHPage(1); }} className="mt-2" />
              {SIM_TOTAL_HISTORY > 10_000 && (
                <p className="text-[11px] text-muted-foreground mt-1 px-1">
                  Page {hPage} of {Math.ceil(hTotal / hPageSize).toLocaleString()} · {fmtV(SIM_TOTAL_HISTORY)} total validation records
                </p>
              )}
            </TabsContent>

            {/* ══ ANALYTICS ══════════════════════════════════════════════ */}
            <TabsContent value="analytics" className="mt-0 space-y-4">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: '30-Day Pass Rate',   value: `${SIM_PASS_RATE}%`,            color: 'text-emerald-400' },
                  { label: 'Total Rules Active',  value: activeRuleCount.toString(),     color: 'text-primary'     },
                  { label: 'Avg Daily Volume',    value: fmtV(SIM_VALIDATED_TODAY),      color: 'text-foreground'  },
                  { label: 'SLA Compliance',      value: `${(100 - (SIM_SLA_BREACHED / SIM_TOTAL_QUEUE * 100)).toFixed(2)}%`, color: 'text-emerald-400' },
                ].map(k => (
                  <div key={k.label} className="bg-muted/20 rounded-lg border border-border/50 p-3">
                    <p className="text-[11px] text-muted-foreground">{k.label}</p>
                    <p className={cn('text-xl font-bold tabular-nums mt-0.5', k.color)}>{k.value}</p>
                  </div>
                ))}
              </div>

              {/* 30-day pass rate trend */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">30-Day Pass Rate Trend</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trend30} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <defs>
                          <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="#34d399" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#34d399" stopOpacity={0}    />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="hsl(var(--border))" interval={4} />
                        <YAxis domain={[94, 100]} tickFormatter={v => `${v}%`} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`, 'Pass Rate']} />
                        <Area type="monotone" dataKey="rate" name="Pass Rate %" stroke="#34d399" fill="url(#rateGrad)" strokeWidth={2} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Failure category + avg latency */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Failure Breakdown by Category</CardTitle></CardHeader>
                  <CardContent className="flex items-center gap-4">
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={failurePieData} dataKey="value" cx="45%" cy="50%" outerRadius={70} innerRadius={36}>
                            {failurePieData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.8} />)}
                          </Pie>
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: 11 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Avg Validation Time by Message Type</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={avgTimeByType} margin={{ top: 4, right: 8, bottom: 0, left: 0 }} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" tickFormatter={v => `${v}ms`} />
                          <YAxis type="category" dataKey="type" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={44} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}ms`, '']} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="avgMs" name="Avg (ms)" fill="hsl(var(--primary))" fillOpacity={0.7} radius={[0, 3, 3, 0]} />
                          <Bar dataKey="p99"   name="p99 (ms)" fill="#f59e0b"              fillOpacity={0.6} radius={[0, 3, 3, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Top failing rules table */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Top Failing Rules — 30 Days</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Rule', 'Category', 'Severity', 'Pass Rate', 'Total Failures', 'Trend', 'Last Updated'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {[...mockRules].filter(r => r.active).sort((a, b) => b.failCount - a.failCount).map(rule => {
                          const sevcfg = SEVERITY_CFG[rule.severity];
                          return (
                            <tr key={rule.id} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-foreground">{rule.name}</td>
                              <td className="px-4 py-3 whitespace-nowrap"><CategoryBadge cat={rule.category} /></td>
                              <td className="px-4 py-3 whitespace-nowrap"><span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full capitalize', sevcfg.bg, sevcfg.color)}>{rule.severity}</span></td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                                    <div className={cn('h-full rounded-full', rule.passRate >= 99 ? 'bg-emerald-400' : rule.passRate >= 95 ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${rule.passRate}%` }} />
                                  </div>
                                  <span className={cn('text-xs font-semibold', rule.passRate >= 99 ? 'text-emerald-400' : rule.passRate >= 95 ? 'text-amber-400' : 'text-destructive')}>{rule.passRate}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums font-medium text-destructive">{rule.failCount.toLocaleString()}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {rule.passRate >= 97 ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> : <TrendingDown className="w-3.5 h-3.5 text-destructive" />}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{rule.lastUpdated} · {rule.updatedBy}</td>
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


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Validation"
        description="Validation results export"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
