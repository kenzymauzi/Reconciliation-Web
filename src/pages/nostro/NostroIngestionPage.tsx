import { useState, useMemo, useCallback } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  BarChart, Bar, AreaChart, Area, LineChart, Line, PieChart, Pie,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend,
} from 'recharts';
import {
  SmartPagination, FilterChips, VolumeBanner,
  type FilterChip,
} from '@/components/ui/smart-pagination';
import { cn } from '@/lib/utils';
import {
  CheckCircle2, XCircle, Clock, AlertTriangle, RotateCcw,
  RefreshCw, Download, Upload, Activity, TrendingUp, TrendingDown,
  Search, Database, Zap, FileJson, Settings2, MoreVertical,
  Play, Pause, Ban, Eye, BarChart3, Network, AlertCircle,
  ChevronRight, CheckCheck, Server, Globe, Timer,
  ArrowUpRight, ArrowDownRight, Info, Layers, FileCode2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Constants ────────────────────────────────────────────────────────────────

const SIM_TOTAL_ERRORS    = 47_320;
const SIM_TOTAL_RECORDS   = 5_481_200;
const SIM_TODAY_RECORDS   = 94_280;
const SIM_SLA_BREACHED    = 3;
const SIM_SUCCESS_RATE    = 99.2;

// ─── Types ────────────────────────────────────────────────────────────────────

type SourceStatus = 'healthy' | 'degraded' | 'failed' | 'pending';
type ErrorSeverity = 'error' | 'warning';
type ErrorType = 'field_missing' | 'amount_format' | 'bic_invalid' | 'date_parse' | 'duplicate' | 'schema' | 'enrichment';

interface Source {
  id: string; name: string;
  type: 'SWIFT' | 'FTP' | 'API' | 'Database';
  protocol: string; status: SourceStatus;
  lastIngested: string; recordsToday: number; recordsTotal: number;
  slaMins: number; elapsedMins: number; errorCount: number; successRate: number;
  avgLatencyMs: number; p99LatencyMs: number;
  currency: string; bank: string; format: string;
  schedule: string; nextRun: string; contactEmail: string; retryCount: number;
}

interface ParseError {
  id: string; sourceId: string; type: ErrorType;
  message: string; record: string;
  rawField?: string; rawValue?: string;
  severity: ErrorSeverity; ts: string;
  resolved: boolean; assignedTo?: string;
}

interface ParserRule {
  id: string; sourceId: string; sourceField: string; targetField: string;
  transform: string; required: boolean; type: string; example: string;
  active: boolean;
}

interface FeedEvent {
  id: string; sourceId: string; ts: string;
  event: 'connected' | 'received' | 'parsed' | 'error' | 'retry' | 'completed' | 'timeout';
  detail: string; recordCount?: number;
}

// ─── Static data ──────────────────────────────────────────────────────────────

const sources: Source[] = [
  { id: 's1', name: 'MUFG-USD Nostro Feed',   type: 'SWIFT',    protocol: 'MT940/950', status: 'healthy',  lastIngested: '2026-05-23T09:55:00Z', recordsToday: 1842, recordsTotal: 1_248_400, slaMins: 30, elapsedMins: 12, errorCount: 0,  successRate: 100,  avgLatencyMs: 320,  p99LatencyMs: 1200, currency: 'USD', bank: 'MUFG',     format: 'SWIFT MT', schedule: 'Every 30 min', nextRun: '2026-05-23T10:25:00Z', contactEmail: 'nostro@mufg.jp',      retryCount: 0 },
  { id: 's2', name: 'ECB-EUR Statement',       type: 'API',      protocol: 'REST/JSON',  status: 'degraded', lastIngested: '2026-05-23T07:30:00Z', recordsToday: 892,  recordsTotal: 984_200,   slaMins: 30, elapsedMins: 45, errorCount: 14, successRate: 94.2, avgLatencyMs: 1840, p99LatencyMs: 8200, currency: 'EUR', bank: 'ECB',      format: 'JSON',     schedule: 'Every 30 min', nextRun: '2026-05-23T10:30:00Z', contactEmail: 'api@ecb.europa.eu',   retryCount: 3 },
  { id: 's3', name: 'Barclays GBP CAMT054',    type: 'FTP',      protocol: 'SFTP/XML',   status: 'healthy',  lastIngested: '2026-05-23T09:40:00Z', recordsToday: 411,  recordsTotal: 621_800,   slaMins: 45, elapsedMins: 18, errorCount: 2,  successRate: 99.5, avgLatencyMs: 580,  p99LatencyMs: 2100, currency: 'GBP', bank: 'Barclays', format: 'CAMT.054', schedule: 'Every 45 min', nextRun: '2026-05-23T10:25:00Z', contactEmail: 'ops@barclays.com',    retryCount: 0 },
  { id: 's4', name: 'DBS SGD Nostro Feed',     type: 'SWIFT',    protocol: 'MT940/950', status: 'failed',   lastIngested: '2026-05-22T18:20:00Z', recordsToday: 0,    recordsTotal: 442_100,   slaMins: 30, elapsedMins: 900, errorCount: 0, successRate: 0,    avgLatencyMs: 0,    p99LatencyMs: 0,    currency: 'SGD', bank: 'DBS',      format: 'SWIFT MT', schedule: 'Every 30 min', nextRun: 'Stalled',              contactEmail: 'nostro@dbs.com',      retryCount: 8 },
  { id: 's5', name: 'Citibank USD Core',       type: 'Database', protocol: 'JDBC/SQL',   status: 'healthy',  lastIngested: '2026-05-23T10:00:00Z', recordsToday: 2201, recordsTotal: 2_184_700, slaMins: 15, elapsedMins: 8,  errorCount: 1,  successRate: 99.9, avgLatencyMs: 210,  p99LatencyMs: 840,  currency: 'USD', bank: 'Citibank', format: 'SQL View', schedule: 'Every 15 min', nextRun: '2026-05-23T10:15:00Z', contactEmail: 'ops@citigroup.com',   retryCount: 0 },
  { id: 's6', name: 'CBH CHF Private Banking', type: 'FTP',      protocol: 'SFTP/XML',   status: 'pending',  lastIngested: '2026-05-22T22:00:00Z', recordsToday: 0,    recordsTotal: 188_400,   slaMins: 60, elapsedMins: 44, errorCount: 0,  successRate: 97.8, avgLatencyMs: 740,  p99LatencyMs: 2800, currency: 'CHF', bank: 'CBH',      format: 'CAMT.053', schedule: 'Every 60 min', nextRun: '2026-05-23T10:22:00Z', contactEmail: 'ops@cbhbank.com',     retryCount: 0 },
  { id: 's7', name: 'JPMorgan JPY Nostro',     type: 'SWIFT',    protocol: 'MT940/950', status: 'healthy',  lastIngested: '2026-05-23T09:50:00Z', recordsToday: 634,  recordsTotal: 920_400,   slaMins: 30, elapsedMins: 19, errorCount: 0,  successRate: 100,  avgLatencyMs: 290,  p99LatencyMs: 1100, currency: 'JPY', bank: 'JPMorgan', format: 'SWIFT MT', schedule: 'Every 30 min', nextRun: '2026-05-23T10:20:00Z', contactEmail: 'nostro@jpmorgan.com', retryCount: 0 },
  { id: 's8', name: 'UBS CHF Wealth Feed',     type: 'API',      protocol: 'REST/JSON',  status: 'healthy',  lastIngested: '2026-05-23T09:58:00Z', recordsToday: 289,  recordsTotal: 411_200,   slaMins: 30, elapsedMins: 10, errorCount: 0,  successRate: 99.7, avgLatencyMs: 480,  p99LatencyMs: 1900, currency: 'CHF', bank: 'UBS',      format: 'JSON',     schedule: 'Every 30 min', nextRun: '2026-05-23T10:28:00Z', contactEmail: 'api@ubs.com',         retryCount: 0 },
];

const parseErrors: ParseError[] = [
  { id: 'e1',  sourceId: 's2', type: 'bic_invalid',   message: 'BIC ECBFDEEF not found in SWIFT BIC registry',          record: 'EUR20260523-0047', rawField: ':57A:', rawValue: 'ECBFDEEF',   severity: 'error',   ts: '2026-05-23T07:28:00Z', resolved: false },
  { id: 'e2',  sourceId: 's2', type: 'amount_format',  message: "Amount field '1,234.56€' — unexpected format",          record: 'EUR20260523-0103', rawField: ':32A:', rawValue: "1,234.56€",  severity: 'error',   ts: '2026-05-23T07:28:15Z', resolved: false },
  { id: 'e3',  sourceId: 's2', type: 'date_parse',     message: 'Value date 23/05/26 ambiguous, expected YYYYMMDD',      record: 'EUR20260523-0201', rawField: ':32A:', rawValue: '23/05/26',   severity: 'warning', ts: '2026-05-23T07:29:00Z', resolved: false },
  { id: 'e4',  sourceId: 's3', type: 'duplicate',      message: 'Duplicate transaction reference GBP-22105',             record: 'GBP20260523-0081', rawField: ':20:',  rawValue: 'GBP-22105', severity: 'warning', ts: '2026-05-23T09:38:00Z', resolved: true  },
  { id: 'e5',  sourceId: 's3', type: 'field_missing',  message: 'Mandatory field :32A: missing from MT940 message',      record: 'GBP20260523-0144', rawField: ':32A:', rawValue: '',           severity: 'error',   ts: '2026-05-23T09:39:00Z', resolved: false },
  { id: 'e6',  sourceId: 's5', type: 'amount_format',  message: 'Negative amount after FX conversion',                   record: 'USD20260523-1892', rawField: ':32A:', rawValue: '-12500.00',  severity: 'warning', ts: '2026-05-23T09:58:00Z', resolved: false },
  { id: 'e7',  sourceId: 's2', type: 'schema',         message: 'Unexpected XML element <BNKR> in CAMT block',           record: 'EUR20260523-0388', rawField: 'BNKR',  rawValue: '<BNKR/>',    severity: 'error',   ts: '2026-05-23T07:30:00Z', resolved: false },
  { id: 'e8',  sourceId: 's2', type: 'enrichment',     message: 'LEI lookup failed for BIC COBADEFF — timeout',          record: 'EUR20260523-0410', rawField: ':57A:', rawValue: 'COBADEFF',   severity: 'warning', ts: '2026-05-23T07:31:00Z', resolved: false, assignedTo: 'Alice Chen' },
  { id: 'e9',  sourceId: 's4', type: 'field_missing',  message: 'No data received — source connection refused port 443', record: 'SGD-CONN-FAIL',   rawField: 'HOST',  rawValue: 'dbs.com',    severity: 'error',   ts: '2026-05-22T18:20:00Z', resolved: false },
  { id: 'e10', sourceId: 's2', type: 'bic_invalid',    message: 'BIC ECBFDEEF00 — length invalid (must be 8 or 11)',     record: 'EUR20260523-0511', rawField: ':57A:', rawValue: 'ECBFDEEF00', severity: 'error',   ts: '2026-05-23T07:35:00Z', resolved: false },
  { id: 'e11', sourceId: 's3', type: 'date_parse',     message: 'Settlement date is bank holiday — requires adjustment', record: 'GBP20260523-0199', rawField: ':32A:', rawValue: '20260524',   severity: 'warning', ts: '2026-05-23T09:41:00Z', resolved: true  },
  { id: 'e12', sourceId: 's5', type: 'duplicate',      message: 'Reference USD-88291 seen within rolling 24h window',   record: 'USD20260523-1920', rawField: ':20:',  rawValue: 'USD-88291',  severity: 'warning', ts: '2026-05-23T10:01:00Z', resolved: false },
];

// Parser rules per source format
const parserRules: ParserRule[] = [
  // SWIFT MT940/950
  { id: 'pr01', sourceId: 's1', sourceField: ':20:',  targetField: 'transaction_ref',  transform: 'STRIP_WHITESPACE', required: true,  type: 'string',  example: 'MT2026052300001', active: true },
  { id: 'pr02', sourceId: 's1', sourceField: ':25:',  targetField: 'account_id',       transform: 'EXTRACT_IBAN',     required: true,  type: 'string',  example: 'USD123456789',    active: true },
  { id: 'pr03', sourceId: 's1', sourceField: ':32A:', targetField: 'value_date',       transform: 'PARSE_DATE_YYMMDD',required: true,  type: 'date',    example: '260523',          active: true },
  { id: 'pr04', sourceId: 's1', sourceField: ':32A:', targetField: 'amount',           transform: 'PARSE_SWIFT_AMT',  required: true,  type: 'decimal', example: 'USD125000,',      active: true },
  { id: 'pr05', sourceId: 's1', sourceField: ':57A:', targetField: 'counterparty_bic', transform: 'NORMALIZE_BIC',    required: false, type: 'string',  example: 'CITIUS33',        active: true },
  { id: 'pr06', sourceId: 's1', sourceField: ':86:',  targetField: 'narrative',        transform: 'TRIM_200',         required: false, type: 'string',  example: '/OCMT/USD125000/', active: true },
  // API JSON (ECB)
  { id: 'pr07', sourceId: 's2', sourceField: 'txRef',      targetField: 'transaction_ref',  transform: 'IDENTITY',         required: true,  type: 'string',  example: 'ECB-2026-05-003', active: true },
  { id: 'pr08', sourceId: 's2', sourceField: 'amount',     targetField: 'amount',           transform: 'PARSE_DECIMAL',    required: true,  type: 'decimal', example: '87500.00',        active: true },
  { id: 'pr09', sourceId: 's2', sourceField: 'currency',   targetField: 'currency',         transform: 'UPPERCASE',        required: true,  type: 'string',  example: 'EUR',             active: true },
  { id: 'pr10', sourceId: 's2', sourceField: 'valueDate',  targetField: 'value_date',       transform: 'PARSE_DATE_ISO',   required: true,  type: 'date',    example: '2026-05-23',      active: true },
  { id: 'pr11', sourceId: 's2', sourceField: 'bic',        targetField: 'counterparty_bic', transform: 'NORMALIZE_BIC',    required: false, type: 'string',  example: 'COBADEFF',        active: false },
  // CAMT.054 (Barclays)
  { id: 'pr12', sourceId: 's3', sourceField: 'MsgId',      targetField: 'transaction_ref',  transform: 'IDENTITY',         required: true,  type: 'string',  example: 'BARCGB22-00081',  active: true },
  { id: 'pr13', sourceId: 's3', sourceField: 'Amt',        targetField: 'amount',           transform: 'PARSE_DECIMAL',    required: true,  type: 'decimal', example: '320000.00',       active: true },
  { id: 'pr14', sourceId: 's3', sourceField: 'Ccy',        targetField: 'currency',         transform: 'UPPERCASE',        required: true,  type: 'string',  example: 'GBP',             active: true },
  { id: 'pr15', sourceId: 's3', sourceField: 'ValDt',      targetField: 'value_date',       transform: 'PARSE_DATE_ISO',   required: true,  type: 'date',    example: '2026-05-23',      active: true },
];

// Feed event timeline
const feedEvents: FeedEvent[] = [
  { id: 'fe01', sourceId: 's5', ts: '2026-05-23T10:00:12Z', event: 'connected',  detail: 'JDBC connection established to Citibank Core DB' },
  { id: 'fe02', sourceId: 's5', ts: '2026-05-23T10:00:14Z', event: 'received',   detail: 'Query returned 2,201 rows from vw_nostro_stmt', recordCount: 2201 },
  { id: 'fe03', sourceId: 's5', ts: '2026-05-23T10:00:18Z', event: 'parsed',     detail: 'All rows parsed; 1 warning on amount field', recordCount: 2201 },
  { id: 'fe04', sourceId: 's5', ts: '2026-05-23T10:00:19Z', event: 'completed',  detail: 'Ingestion cycle complete — 2,201 records persisted', recordCount: 2201 },
  { id: 'fe05', sourceId: 's7', ts: '2026-05-23T09:50:08Z', event: 'connected',  detail: 'SWIFT MT940 session opened with JPMorgan BIC JPMSGB2L' },
  { id: 'fe06', sourceId: 's7', ts: '2026-05-23T09:50:32Z', event: 'received',   detail: 'Received 634 MT940 messages', recordCount: 634 },
  { id: 'fe07', sourceId: 's7', ts: '2026-05-23T09:50:45Z', event: 'completed',  detail: '634 records parsed and persisted — 0 errors', recordCount: 634 },
  { id: 'fe08', sourceId: 's2', ts: '2026-05-23T07:28:00Z', event: 'error',      detail: 'BIC validation failed: ECBFDEEF not in registry' },
  { id: 'fe09', sourceId: 's2', ts: '2026-05-23T07:28:15Z', event: 'error',      detail: "Amount parse error on field :32A: — value '1,234.56€'" },
  { id: 'fe10', sourceId: 's2', ts: '2026-05-23T07:29:00Z', event: 'received',   detail: 'Partial ingestion: 892 / 906 records accepted', recordCount: 892 },
  { id: 'fe11', sourceId: 's4', ts: '2026-05-22T18:20:00Z', event: 'timeout',    detail: 'TCP connection to dbs.com:443 timed out after 30s' },
  { id: 'fe12', sourceId: 's4', ts: '2026-05-22T18:20:35Z', event: 'retry',      detail: 'Retry attempt 1/8 queued — next attempt in 5 min' },
  { id: 'fe13', sourceId: 's1', ts: '2026-05-23T09:55:00Z', event: 'completed',  detail: '1,842 MT940 records ingested successfully — 0 errors', recordCount: 1842 },
  { id: 'fe14', sourceId: 's3', ts: '2026-05-23T09:40:22Z', event: 'error',      detail: 'Duplicate reference GBP-22105 detected and flagged' },
  { id: 'fe15', sourceId: 's3', ts: '2026-05-23T09:40:55Z', event: 'completed',  detail: '411 CAMT.054 records ingested — 2 warnings', recordCount: 411 },
];

// Analytics: 30-day volume
const trend30 = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(Date.now() - (29 - i) * 86400000);
  const vol = Math.round(80000 + Math.random() * 30000);
  const err = Math.round(vol * (0.005 + Math.random() * 0.015));
  return { date: `${d.getMonth() + 1}/${d.getDate()}`, records: vol, errors: err, rate: +((1 - err / vol) * 100).toFixed(2) };
});

// Latency distribution by source type
const latencyByType = [
  { type: 'SWIFT',    avg: 400,  p99: 1400 },
  { type: 'FTP',      avg: 660,  p99: 2450 },
  { type: 'API',      avg: 1160, p99: 5100 },
  { type: 'Database', avg: 215,  p99: 870  },
];

// SLA compliance by source
const slaCompliance = sources.map(s => ({
  name: s.name.split(' ').slice(0, 2).join(' '),
  compliance: s.status === 'failed' ? 0 : s.status === 'degraded' ? Math.round(70 + Math.random() * 20) : Math.round(94 + Math.random() * 6),
}));

const errorTypeStats = [
  { type: 'BIC Invalid',    count: 3, color: '#f87171' },
  { type: 'Amount Format',  count: 2, color: '#fb923c' },
  { type: 'Date Parse',     count: 2, color: '#facc15' },
  { type: 'Duplicate',      count: 2, color: '#a78bfa' },
  { type: 'Missing Field',  count: 2, color: '#38bdf8' },
  { type: 'Schema',         count: 1, color: '#34d399' },
  { type: 'Enrichment',     count: 1, color: '#f472b6' },
];

const hourlyIngestion = [
  { hour: '00h', records: 120, errors: 1 }, { hour: '01h', records: 88,  errors: 0 },
  { hour: '02h', records: 72,  errors: 0 }, { hour: '03h', records: 65,  errors: 0 },
  { hour: '04h', records: 180, errors: 2 }, { hour: '05h', records: 320, errors: 1 },
  { hour: '06h', records: 680, errors: 3 }, { hour: '07h', records: 1240, errors: 8 },
  { hour: '08h', records: 1890, errors: 4 }, { hour: '09h', records: 2100, errors: 2 },
  { hour: '10h', records: 890, errors: 1 },
];

// ─── Configs ──────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<SourceStatus, { label: string; color: string; bg: string; dotClass: string; Icon: React.ElementType }> = {
  healthy:  { label: 'Healthy',  color: 'text-emerald-400',     bg: 'bg-emerald-400/10',   dotClass: 'bg-emerald-400', Icon: CheckCircle2 },
  degraded: { label: 'Degraded', color: 'text-amber-400',       bg: 'bg-amber-400/10',     dotClass: 'bg-amber-400',  Icon: AlertTriangle },
  failed:   { label: 'Failed',   color: 'text-destructive',     bg: 'bg-destructive/10',   dotClass: 'bg-destructive',Icon: XCircle      },
  pending:  { label: 'Pending',  color: 'text-muted-foreground',bg: 'bg-muted',            dotClass: 'bg-border',     Icon: Clock        },
};

const EVENT_CFG: Record<FeedEvent['event'], { color: string; bg: string; Icon: React.ElementType }> = {
  connected:  { color: 'text-primary',          bg: 'bg-primary/10',         Icon: Network      },
  received:   { color: 'text-emerald-400',       bg: 'bg-emerald-400/10',     Icon: ArrowDownRight },
  parsed:     { color: 'text-blue-400',          bg: 'bg-blue-400/10',        Icon: FileCode2    },
  error:      { color: 'text-destructive',       bg: 'bg-destructive/10',     Icon: XCircle      },
  retry:      { color: 'text-amber-400',         bg: 'bg-amber-400/10',       Icon: RotateCcw    },
  completed:  { color: 'text-emerald-400',       bg: 'bg-emerald-400/10',     Icon: CheckCheck   },
  timeout:    { color: 'text-destructive',       bg: 'bg-destructive/10',     Icon: Timer        },
};

const TYPE_ICON: Record<Source['type'], React.ElementType> = {
  SWIFT: Globe, FTP: Server, API: Zap, Database: Database,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtV(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function handleAsyncExport(entity: string, count: number) {
  if (count > 10_000) {
    toast.info(`Exporting ${fmtV(count)} ${entity}`, { description: 'Large export queued. You will receive an email when ready.', duration: 6000 });
  } else {
    toast.success(`Exporting ${fmtV(count)} ${entity}…`);
  }
}

// ─── Source Detail Dialog ────────────────────────────────────────────────────

function SourceDetailDialog({ source, onClose, onRetry }: { source: Source | null; onClose: () => void; onRetry: (s: Source) => void }) {
  if (!source) return null;
  const sc = STATUS_CFG[source.status];
  const slaPct = Math.min(100, (source.elapsedMins / source.slaMins) * 100);
  const slaBreached = source.elapsedMins > source.slaMins;
  const srcErrors = parseErrors.filter(e => e.sourceId === source.id && !e.resolved);
  const TypeIcon = TYPE_ICON[source.type];

  return (
    <Dialog open={!!source} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-muted/50 flex items-center justify-center shrink-0">
              <TypeIcon className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <DialogTitle className="text-balance font-semibold">{source.name}</DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">{source.protocol} · {source.format} · {source.bank}</p>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Status + badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn('inline-flex items-center gap-1.5 text-sm font-medium px-2.5 py-1 rounded-full', sc.bg, sc.color)}>
              <sc.Icon className="w-3.5 h-3.5" />{sc.label}
            </span>
            <Badge variant="outline" className="text-xs">{source.type}</Badge>
            <Badge variant="outline" className="text-xs">{source.currency}</Badge>
            {slaBreached && <Badge variant="destructive" className="text-xs">SLA Breached</Badge>}
            {source.retryCount > 0 && <Badge variant="secondary" className="text-xs">{source.retryCount} retries</Badge>}
          </div>

          {/* KPI grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Records Today',  value: source.recordsToday.toLocaleString() },
              { label: 'Total Records',  value: fmtV(source.recordsTotal) },
              { label: 'Success Rate',   value: `${source.successRate}%` },
              { label: 'Error Count',    value: source.errorCount.toString() },
              { label: 'Avg Latency',    value: source.avgLatencyMs > 0 ? `${source.avgLatencyMs}ms` : '—' },
              { label: 'p99 Latency',    value: source.p99LatencyMs > 0 ? `${source.p99LatencyMs}ms` : '—' },
              { label: 'Schedule',       value: source.schedule },
              { label: 'Next Run',       value: source.nextRun.startsWith('2026') ? new Date(source.nextRun).toLocaleTimeString() : source.nextRun },
            ].map(m => (
              <div key={m.label} className="bg-muted/20 rounded-md p-2.5 border border-border/50">
                <p className="text-[10px] text-muted-foreground">{m.label}</p>
                <p className="text-sm font-bold mt-0.5 tabular-nums">{m.value}</p>
              </div>
            ))}
          </div>

          {/* SLA progress */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>SLA Progress ({source.slaMins}min cycle)</span>
              <span className={cn(slaBreached && 'text-destructive font-semibold')}>
                {slaBreached ? `${source.elapsedMins - source.slaMins}min over SLA` : `${source.elapsedMins}min / ${source.slaMins}min`}
              </span>
            </div>
            <Progress value={slaPct} className={cn('h-2', slaBreached && '[&>div]:bg-destructive')} />
          </div>

          {/* Contact */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Contact: <a href={`mailto:${source.contactEmail}`} className="text-primary hover:underline">{source.contactEmail}</a></span>
          </div>

          {/* Unresolved errors */}
          {srcErrors.length > 0 && (
            <>
              <Separator />
              <div>
                <p className="text-sm font-semibold mb-2">Unresolved Errors ({srcErrors.length})</p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {srcErrors.map(e => (
                    <div key={e.id} className={cn('rounded-md p-2.5', e.severity === 'error' ? 'bg-destructive/10 border border-destructive/20' : 'bg-amber-400/10 border border-amber-400/20')}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-foreground">{e.record}</p>
                        <span className={cn('text-[10px] font-medium capitalize', e.severity === 'error' ? 'text-destructive' : 'text-amber-400')}>{e.severity}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{e.message}</p>
                      {e.rawField && (
                        <p className="text-[10px] font-mono text-muted-foreground/70 mt-1">
                          Field: <span className="text-foreground/60">{e.rawField}</span>
                          {e.rawValue && <> · Value: <span className="text-foreground/60">&ldquo;{e.rawValue}&rdquo;</span></>}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" className="h-8" onClick={onClose}>Close</Button>
          <Button variant="ghost" size="sm" className="h-8" onClick={() => { handleAsyncExport(`${source.name} records`, source.recordsTotal); onClose(); }}>
            <Download className="w-3.5 h-3.5 mr-1.5" />Export Records
          </Button>
          {(source.status === 'failed' || source.status === 'degraded') && (
            <Button size="sm" className="h-8" onClick={() => { onRetry(source); onClose(); }}>
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />Retry Ingestion
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Error Detail Dialog ──────────────────────────────────────────────────────

function ErrorDetailDialog({ error, onClose, onResolve, onRetry }: {
  error: ParseError | null; onClose: () => void;
  onResolve: (id: string) => void; onRetry: (id: string) => void;
}) {
  if (!error) return null;
  const src = sources.find(s => s.id === error.sourceId);
  return (
    <Dialog open={!!error} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance">Parse Error Detail</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={error.severity === 'error' ? 'destructive' : 'secondary'} className="text-xs capitalize">{error.severity}</Badge>
            <Badge variant="outline" className="text-xs capitalize">{error.type.replace('_', ' ')}</Badge>
            {error.resolved && <Badge variant="secondary" className="text-xs text-emerald-400 border-emerald-400/30">Resolved</Badge>}
          </div>
          {[
            { label: 'Record ID',  value: error.record },
            { label: 'Source',     value: src?.name ?? error.sourceId },
            { label: 'Timestamp',  value: new Date(error.ts).toLocaleString() },
            { label: 'Error Type', value: error.type.replace(/_/g, ' ') },
          ].map(r => (
            <div key={r.label} className="flex justify-between gap-4 py-1.5 border-b border-border/50 last:border-0">
              <span className="text-xs text-muted-foreground shrink-0">{r.label}</span>
              <span className="text-xs font-medium text-right">{r.value}</span>
            </div>
          ))}
          <div className="rounded-md bg-muted/30 border border-border/50 p-3 space-y-2">
            <p className="text-xs font-semibold text-foreground">Error Message</p>
            <p className="text-sm text-muted-foreground">{error.message}</p>
          </div>
          {error.rawField && (
            <div className="rounded-md bg-destructive/5 border border-destructive/20 p-3 space-y-1.5">
              <p className="text-xs font-semibold text-foreground">Field Context</p>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-muted-foreground">Field:</span>
                <span className="bg-muted px-1.5 py-0.5 rounded text-foreground">{error.rawField}</span>
              </div>
              {error.rawValue !== undefined && (
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-muted-foreground">Value:</span>
                  <span className="bg-destructive/10 px-1.5 py-0.5 rounded text-destructive">&ldquo;{error.rawValue || '(empty)'}&rdquo;</span>
                </div>
              )}
            </div>
          )}
          {error.assignedTo && (
            <p className="text-xs text-muted-foreground">Assigned to: <span className="font-medium text-foreground">{error.assignedTo}</span></p>
          )}
        </div>
        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" className="h-8" onClick={onClose}>Close</Button>
          {!error.resolved && error.severity === 'error' && (
            <Button variant="ghost" size="sm" className="h-8 text-amber-400" onClick={() => { onRetry(error.id); onClose(); }}>
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />Retry Record
            </Button>
          )}
          {!error.resolved && (
            <Button size="sm" className="h-8" onClick={() => { onResolve(error.id); onClose(); }}>
              <CheckCheck className="w-3.5 h-3.5 mr-1.5" />Mark Resolved
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Source Row ───────────────────────────────────────────────────────────────

function SourceRow({
  s, isRetrying, onDetail, onRetry, onPause, onViewErrors, onExport,
}: {
  s: Source; isRetrying: boolean;
  onDetail: (s: Source) => void;
  onRetry: (s: Source) => void;
  onPause: (s: Source) => void;
  onExport: () => void;
  onViewErrors: (id: string) => void;
}) {
  const sc = STATUS_CFG[s.status];
  const slaPct = Math.min(100, (s.elapsedMins / s.slaMins) * 100);
  const breach = s.elapsedMins > s.slaMins;
  const TypeIcon = TYPE_ICON[s.type];

  return (
    <Card className={cn(
      'h-full',
      s.status === 'failed'   && 'border-destructive/30',
      s.status === 'degraded' && 'border-amber-400/30',
    )}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* type icon */}
          <div className={cn('w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5', sc.bg)}>
            <TypeIcon className={cn('w-4 h-4', sc.color)} />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            {/* Header row */}
            <div className="flex items-start gap-2 justify-between flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-foreground">{s.name}</span>
                  <span className={cn('inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full', sc.bg, sc.color)}>
                    <span className={cn('w-1.5 h-1.5 rounded-full', sc.dotClass, s.status === 'healthy' && 'animate-pulse')} />
                    {sc.label}
                  </span>
                  <Badge variant="outline" className="text-[10px]">{s.type}</Badge>
                  <Badge variant="outline" className="text-[10px]">{s.currency}</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">{s.protocol} · {s.format} · {s.schedule}</p>
              </div>
            </div>

            {/* Metrics strip */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-x-4 gap-y-1 text-xs">
              <span className="text-muted-foreground">Today: <strong className="text-foreground tabular-nums">{s.recordsToday.toLocaleString()}</strong></span>
              <span className="text-muted-foreground">Total: <strong className="text-foreground tabular-nums">{fmtV(s.recordsTotal)}</strong></span>
              <span className="text-muted-foreground">Success: <strong className={s.successRate >= 98 ? 'text-emerald-400' : 'text-amber-400'}>{s.successRate}%</strong></span>
              <span className="text-muted-foreground">Errors: <strong className={s.errorCount > 0 ? 'text-amber-400' : 'text-foreground'}>{s.errorCount}</strong></span>
              <span className="text-muted-foreground">Avg: <strong className="text-foreground tabular-nums">{s.avgLatencyMs > 0 ? `${s.avgLatencyMs}ms` : '—'}</strong></span>
            </div>

            {/* SLA bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>SLA: {s.slaMins}min cycle</span>
                <span className={cn(breach && 'text-destructive font-semibold')}>
                  {breach ? `${s.elapsedMins - s.slaMins}min over SLA` : `${s.elapsedMins}min / ${s.slaMins}min`}
                </span>
              </div>
              <Progress value={slaPct} className={cn('h-1.5', breach && '[&>div]:bg-destructive')} />
            </div>
          </div>

          {/* Actions */}
          <div className="shrink-0 flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-8 text-xs text-primary" onClick={() => onDetail(s)}>
              <Eye className="w-3.5 h-3.5 mr-1" />Detail
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8"><Settings2 className="w-3.5 h-3.5" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {(s.status === 'failed' || s.status === 'degraded') && (
                  <DropdownMenuItem disabled={isRetrying} onClick={() => onRetry(s)}>
                    <RotateCcw className="w-3.5 h-3.5 mr-2" />{isRetrying ? 'Retrying…' : 'Retry Now'}
                  </DropdownMenuItem>
                )}
                {s.status === 'healthy' && (
                  <DropdownMenuItem onClick={() => onPause(s)}>
                    <Pause className="w-3.5 h-3.5 mr-2" />Pause Feed
                  </DropdownMenuItem>
                )}
                {s.errorCount > 0 && (
                  <DropdownMenuItem onClick={() => onViewErrors(s.id)}>
                    <AlertCircle className="w-3.5 h-3.5 mr-2" />View Errors ({s.errorCount})
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onExport}>
                  <Download className="w-3.5 h-3.5 mr-2" />Export Records
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast.info(`${s.name} config opened`)}>
                  <Settings2 className="w-3.5 h-3.5 mr-2" />Configure
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function NostroIngestionPage() {
  const [exportOpen, setExportOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');
  const [detail, setDetail]       = useState<Source | null>(null);
  const [errorDetail, setErrorDetail] = useState<ParseError | null>(null);
  const [retrying, setRetrying]   = useState<Set<string>>(new Set());
  const [resolvedErrors, setResolvedErrors] = useState<Set<string>>(new Set());

  // Sources tab
  const [srcSearch,   setSrcSearch]   = useState('');
  const [srcType,     setSrcType]     = useState('all');
  const [srcStatus,   setSrcStatus]   = useState('all');
  const [srcPage,     setSrcPage]     = useState(1);
  const [srcPageSize, setSrcPageSize] = useState(25);

  // Error log tab
  const [errSearch,    setErrSearch]    = useState('');
  const [errSource,    setErrSource]    = useState('all');
  const [errType,      setErrType]      = useState('all');
  const [errSeverity,  setErrSeverity]  = useState('all');
  const [errResolved,  setErrResolved]  = useState('unresolved');
  const [errPage,      setErrPage]      = useState(1);
  const [errPageSize,  setErrPageSize]  = useState(25);

  // Feed monitor
  const [fmSource, setFmSource] = useState('all');
  const [fmEvent,  setFmEvent]  = useState('all');

  // Parser config
  const [pcSource, setPcSource] = useState(sources[0].id);

  // ── derived ──────────────────────────────────────────────────────────────

  const filteredSources = useMemo(() => {
    let s = sources;
    if (srcSearch)           { const q = srcSearch.toLowerCase(); s = s.filter(x => x.name.toLowerCase().includes(q) || x.bank.toLowerCase().includes(q)); }
    if (srcType   !== 'all') s = s.filter(x => x.type   === srcType);
    if (srcStatus !== 'all') s = s.filter(x => x.status === srcStatus);
    return s;
  }, [srcSearch, srcType, srcStatus]);

  const srcPageData = filteredSources.slice((srcPage - 1) * srcPageSize, srcPage * srcPageSize);

  const srcChips = useMemo<FilterChip[]>(() => {
    const c: FilterChip[] = [];
    if (srcType   !== 'all') c.push({ key: 't', label: `Type: ${srcType}`,     onRemove: () => { setSrcType('all');   setSrcPage(1); } });
    if (srcStatus !== 'all') c.push({ key: 's', label: `Status: ${srcStatus}`, onRemove: () => { setSrcStatus('all'); setSrcPage(1); } });
    if (srcSearch)            c.push({ key: 'q', label: `"${srcSearch}"`,        onRemove: () => { setSrcSearch('');   setSrcPage(1); } });
    return c;
  }, [srcType, srcStatus, srcSearch]);

  const filteredErrors = useMemo(() => {
    let e = parseErrors.map(x => ({ ...x, resolved: x.resolved || resolvedErrors.has(x.id) }));
    if (errResolved === 'unresolved') e = e.filter(x => !x.resolved);
    if (errResolved === 'resolved')   e = e.filter(x => x.resolved);
    if (errSearch)           { const q = errSearch.toLowerCase(); e = e.filter(x => x.record.toLowerCase().includes(q) || x.message.toLowerCase().includes(q)); }
    if (errSource  !== 'all') e = e.filter(x => x.sourceId === errSource);
    if (errType    !== 'all') e = e.filter(x => x.type     === errType);
    if (errSeverity!== 'all') e = e.filter(x => x.severity === errSeverity);
    return e;
  }, [errSearch, errSource, errType, errSeverity, errResolved, resolvedErrors]);

  const errTotal    = errSearch || errSource !== 'all' || errType !== 'all' || errSeverity !== 'all' ? filteredErrors.length : SIM_TOTAL_ERRORS;
  const errPageData = filteredErrors.slice((errPage - 1) * Math.min(errPageSize, filteredErrors.length), errPage * Math.min(errPageSize, filteredErrors.length));

  const errChips = useMemo<FilterChip[]>(() => {
    const c: FilterChip[] = [];
    if (errSeverity !== 'all') c.push({ key: 'sv', label: `Severity: ${errSeverity}`, onRemove: () => { setErrSeverity('all'); setErrPage(1); } });
    if (errSource   !== 'all') c.push({ key: 'sr', label: `Source: ${sources.find(s => s.id === errSource)?.bank ?? errSource}`, onRemove: () => { setErrSource('all'); setErrPage(1); } });
    if (errType     !== 'all') c.push({ key: 'ty', label: `Type: ${errType.replace('_', ' ')}`, onRemove: () => { setErrType('all'); setErrPage(1); } });
    if (errSearch)              c.push({ key: 'q',  label: `"${errSearch}"`,               onRemove: () => { setErrSearch(''); setErrPage(1); } });
    return c;
  }, [errSeverity, errSource, errType, errSearch]);

  const filteredFeed = useMemo(() => {
    let f = feedEvents;
    if (fmSource !== 'all') f = f.filter(e => e.sourceId === fmSource);
    if (fmEvent  !== 'all') f = f.filter(e => e.event    === fmEvent);
    return [...f].sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  }, [fmSource, fmEvent]);

  const pcRules = useMemo(() => parserRules.filter(r => r.sourceId === pcSource), [pcSource]);

  // ── handlers ──────────────────────────────────────────────────────────────

  const retrySource = useCallback((s: Source) => {
    setRetrying(r => new Set([...r, s.id]));
    setTimeout(() => {
      setRetrying(r => { const n = new Set(r); n.delete(s.id); return n; });
      toast.success(`${s.name} re-ingestion started`);
    }, 1400);
  }, []);

  const resolveError = useCallback((id: string) => {
    setResolvedErrors(r => new Set([...r, id]));
    toast.success('Error marked as resolved');
  }, []);

  const retryError = useCallback((id: string) => {
    const e = parseErrors.find(x => x.id === id);
    toast.success(`Record ${e?.record ?? id} queued for retry`);
  }, []);

  // ── aggregate stats ───────────────────────────────────────────────────────

  const healthy      = sources.filter(s => s.status === 'healthy').length;
  const failed       = sources.filter(s => s.status === 'failed').length;
  const degraded     = sources.filter(s => s.status === 'degraded').length;
  const totalRecToday = sources.reduce((s, r) => s + r.recordsToday, 0);
  const unresolvedErrors = parseErrors.filter(e => !e.resolved && !resolvedErrors.has(e.id)).length;

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Data Ingestion"
          guideKey="nostro_ingestion"
          description={`Nostro feed pipeline · ${sources.length} sources · ${fmtV(totalRecToday)} records today · ${SIM_SUCCESS_RATE}% success rate`}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-8" onClick={() => toast.success('Pipeline refreshed')}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setExportOpen(true)}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export Log
              </Button>
            </div>
          }
        >
          {/* ── Global KPI strip ─────────────────────────────────────── */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-5">
            {[
              { label: 'Total Sources',    value: sources.length,            sub: `${healthy} healthy`,              color: 'text-foreground',   Icon: Layers        },
              { label: 'Records Today',    value: fmtV(totalRecToday),       sub: `vs ${fmtV(SIM_TODAY_RECORDS)} target`, color: 'text-foreground', Icon: Upload     },
              { label: 'All-time Records', value: fmtV(SIM_TOTAL_RECORDS),   sub: 'across all sources',              color: 'text-primary',      Icon: Database      },
              { label: 'Success Rate',     value: `${SIM_SUCCESS_RATE}%`,    sub: 'last 24 hours',                   color: 'text-emerald-400',  Icon: CheckCircle2  },
              { label: 'Unresolved Errors',value: unresolvedErrors,           sub: `${SIM_SLA_BREACHED} SLA breached`,color: unresolvedErrors > 0 ? 'text-destructive' : 'text-foreground', Icon: AlertTriangle, alert: unresolvedErrors > 0 },
            ].map(k => (
              <Card key={k.label} className={cn('h-full', (k as { alert?: boolean }).alert && 'border-destructive/40')}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{k.label}</p>
                      <p className={cn('text-2xl font-bold tabular-nums mt-0.5', k.color)}>{typeof k.value === 'number' ? k.value.toLocaleString() : k.value}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{k.sub}</p>
                    </div>
                    <div className={cn('w-9 h-9 rounded-full flex items-center justify-center shrink-0', (k as { alert?: boolean }).alert ? 'bg-destructive/10' : 'bg-muted/40')}>
                      <k.Icon className={cn('w-4 h-4', k.color)} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Source health strip */}
          <div className="grid grid-cols-4 gap-3 mb-5">
            {([['healthy', healthy], ['degraded', degraded], ['failed', failed], ['pending', sources.filter(s => s.status === 'pending').length]] as [SourceStatus, number][]).map(([st, cnt]) => {
              const cfg = STATUS_CFG[st];
              return (
                <button key={st} onClick={() => { setSrcStatus(srcStatus === st ? 'all' : st); setActiveTab('sources'); setSrcPage(1); }}
                  className={cn('rounded-lg border border-border/50 p-3 text-left transition-all hover:opacity-80', cfg.bg, srcStatus === st && activeTab === 'sources' && 'ring-2 ring-current')}>
                  <p className={cn('text-xl font-bold tabular-nums', cfg.color)}>{cnt}</p>
                  <p className="text-[11px] text-muted-foreground capitalize mt-0.5">{cfg.label}</p>
                </button>
              );
            })}
          </div>

          {/* Degraded/failed alert banner */}
          {(degraded + failed) > 0 && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 flex items-center gap-3 mb-5 flex-wrap">
              <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-destructive">{failed} source(s) failed · {degraded} degraded — ingestion disrupted</p>
                <p className="text-[11px] text-muted-foreground">DBS SGD has been offline for 15h 40min. ECB-EUR is partially ingesting at 94.2% success rate.</p>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive border border-destructive/30 hover:bg-destructive/10"
                onClick={() => { setSrcStatus('failed'); setActiveTab('sources'); }}>View Failed</Button>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/30 border border-border mb-5 overflow-x-auto">
              <TabsTrigger value="overview"    className="gap-1.5"><BarChart3   className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="sources"     className="gap-1.5"><Layers      className="w-3.5 h-3.5" />Sources
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{sources.length}</span>
              </TabsTrigger>
              <TabsTrigger value="feed"        className="gap-1.5"><Activity    className="w-3.5 h-3.5" />Feed Monitor</TabsTrigger>
              <TabsTrigger value="errors"      className="gap-1.5"><AlertTriangle className="w-3.5 h-3.5" />Error Log
                {unresolvedErrors > 0 && <span className="ml-1 bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unresolvedErrors}</span>}
              </TabsTrigger>
              <TabsTrigger value="parser"      className="gap-1.5"><FileCode2   className="w-3.5 h-3.5" />Parser Config</TabsTrigger>
              <TabsTrigger value="analytics"   className="gap-1.5"><TrendingUp  className="w-3.5 h-3.5" />Analytics</TabsTrigger>
            </TabsList>

            {/* ══ OVERVIEW ═══════════════════════════════════════════════ */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Hourly ingestion */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Intraday Ingestion Volume</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-48 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={hourlyIngestion} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="ingGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}   />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="hour" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} tickFormatter={v => fmtV(v)} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                          <Area type="monotone" dataKey="records" name="Records" stroke="hsl(var(--primary))" fill="url(#ingGrad)" strokeWidth={2} dot={false} />
                          <Area type="monotone" dataKey="errors"  name="Errors"  stroke="#f87171"             fill="transparent"     strokeWidth={1.5} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Source success rates */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Source Success Rates</CardTitle></CardHeader>
                  <CardContent className="space-y-2.5">
                    {sources.filter(s => s.recordsToday > 0 || s.status !== 'pending').map(s => (
                      <div key={s.id}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium truncate flex-1 min-w-0 mr-3">{s.name.split(' ').slice(0, 3).join(' ')}</span>
                          <span className={cn('tabular-nums font-semibold shrink-0',
                            s.status === 'failed' ? 'text-destructive' : s.successRate >= 98 ? 'text-emerald-400' : 'text-amber-400')}>
                            {s.status === 'failed' ? 'FAILED' : `${s.successRate}%`}
                          </span>
                        </div>
                        <Progress value={s.successRate} className={cn('h-1.5', s.status === 'failed' && '[&>div]:bg-destructive', s.successRate < 98 && s.status !== 'failed' && '[&>div]:bg-amber-400')} />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Recent feed events */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-balance">Recent Feed Events</CardTitle>
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setActiveTab('feed')}>View All <ChevronRight className="w-3 h-3 ml-1" /></Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[...feedEvents].sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime()).slice(0, 7).map(ev => {
                    const cfg = EVENT_CFG[ev.event];
                    const src = sources.find(s => s.id === ev.sourceId);
                    return (
                      <div key={ev.id} className="flex items-start gap-3">
                        <div className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5', cfg.bg)}>
                          <cfg.Icon className={cn('w-3 h-3', cfg.color)} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-medium text-foreground truncate">{src?.name ?? ev.sourceId}</span>
                            <span className={cn('text-[10px] font-semibold capitalize px-1.5 py-0.5 rounded', cfg.bg, cfg.color)}>{ev.event}</span>
                            {ev.recordCount != null && <span className="text-[10px] text-muted-foreground tabular-nums">{ev.recordCount.toLocaleString()} records</span>}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{ev.detail}</p>
                        </div>
                        <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">{new Date(ev.ts).toLocaleTimeString()}</span>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Error distribution */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Error Distribution by Type</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={errorTypeStats} layout="vertical" margin={{ top: 4, right: 24, left: 80, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" allowDecimals={false} />
                          <YAxis type="category" dataKey="type" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={80} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Bar dataKey="count" name="Count" radius={[0, 3, 3, 0]}>
                            {errorTypeStats.map((d, i) => <Cell key={i} fill={d.color} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Latency by Source Type (avg / p99)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={latencyByType} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="type" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--border))" tickFormatter={v => `${v}ms`} width={44} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}ms`, '']} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                          <Bar dataKey="avg" name="Avg (ms)"  fill="hsl(var(--primary))" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                          <Bar dataKey="p99" name="p99 (ms)" fill="#f59e0b"              fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ══ SOURCES ════════════════════════════════════════════════ */}
            <TabsContent value="sources" className="mt-0 space-y-3">
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={srcSearch} onChange={e => { setSrcSearch(e.target.value); setSrcPage(1); }} placeholder="Source name, bank…" className="h-9 pl-8 text-sm w-48" />
                </div>
                <Select value={srcType} onValueChange={v => { setSrcType(v); setSrcPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="SWIFT">SWIFT</SelectItem>
                    <SelectItem value="FTP">FTP</SelectItem>
                    <SelectItem value="API">API</SelectItem>
                    <SelectItem value="Database">Database</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={srcStatus} onValueChange={v => { setSrcStatus(v); setSrcPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="healthy">Healthy</SelectItem>
                    <SelectItem value="degraded">Degraded</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => { sources.filter(s => s.status === 'failed' || s.status === 'degraded').forEach(s => retrySource(s)); toast.success('Retry queued for all degraded/failed sources'); }}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />Retry All Failed
                  </Button>
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export All
                  </Button>
                </div>
              </div>

              <FilterChips chips={srcChips} onClearAll={() => { setSrcSearch(''); setSrcType('all'); setSrcStatus('all'); setSrcPage(1); }} />

              <div className="space-y-3">
                {srcPageData.length === 0
                  ? <div className="text-center py-10 text-sm text-muted-foreground">No sources match filters</div>
                  : srcPageData.map(s => (
                    <SourceRow key={s.id} s={s} isRetrying={retrying.has(s.id)}
                      onDetail={setDetail}
                      onRetry={retrySource}
                      onPause={src => toast.info(`${src.name} feed paused`)}
                      onViewErrors={id => { setErrSource(id); setActiveTab('errors'); }}
                    
                      onExport={() => setExportOpen(true)}
                    />
                  ))}
              </div>

              <SmartPagination page={srcPage} pageSize={srcPageSize} total={filteredSources.length} onPage={p => setSrcPage(p)} onPageSize={ps => { setSrcPageSize(ps); setSrcPage(1); }} className="mt-2" />
            </TabsContent>

            {/* ══ FEED MONITOR ═══════════════════════════════════════════ */}
            <TabsContent value="feed" className="mt-0 space-y-3">
              {/* Per-source live indicators */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {sources.slice(0, 4).map(s => {
                  const cfg = STATUS_CFG[s.status];
                  return (
                    <div key={s.id} className={cn('rounded-lg border border-border/50 p-3', cfg.bg)}>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-medium truncate">{s.name.split(' ').slice(0, 2).join(' ')}</span>
                        <span className={cn('inline-flex items-center gap-1 text-[10px] font-semibold', cfg.color)}>
                          <span className={cn('w-1.5 h-1.5 rounded-full', cfg.dotClass, s.status === 'healthy' && 'animate-pulse')} />{cfg.label}
                        </span>
                      </div>
                      <p className={cn('text-xl font-bold tabular-nums', cfg.color)}>{s.recordsToday.toLocaleString()}</p>
                      <p className="text-[10px] text-muted-foreground">records today</p>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <Select value={fmSource} onValueChange={setFmSource}>
                  <SelectTrigger className="h-9 w-44 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    {sources.map(s => <SelectItem key={s.id} value={s.id}>{s.name.split(' ').slice(0, 3).join(' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={fmEvent} onValueChange={setFmEvent}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Events</SelectItem>
                    <SelectItem value="connected">Connected</SelectItem>
                    <SelectItem value="received">Received</SelectItem>
                    <SelectItem value="parsed">Parsed</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                    <SelectItem value="retry">Retry</SelectItem>
                    <SelectItem value="timeout">Timeout</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => toast.success('Feed monitor refreshed')}>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
                  </Button>
                </div>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-balance">Feed Event Timeline</CardTitle>
                    <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-400/40">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />Live
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {filteredFeed.length === 0
                      ? <p className="text-sm text-muted-foreground text-center py-8">No events match filters</p>
                      : filteredFeed.map((ev, i) => {
                        const cfg = EVENT_CFG[ev.event];
                        const src = sources.find(s => s.id === ev.sourceId);
                        const isLast = i === filteredFeed.length - 1;
                        return (
                          <div key={ev.id} className="flex gap-3">
                            <div className="flex flex-col items-center">
                              <div className={cn('w-7 h-7 rounded-full flex items-center justify-center shrink-0', cfg.bg)}>
                                <cfg.Icon className={cn('w-3.5 h-3.5', cfg.color)} />
                              </div>
                              {!isLast && <div className="w-px flex-1 bg-border/50 mt-1 mb-1 min-h-[8px]" />}
                            </div>
                            <div className={cn('flex-1 min-w-0 pb-3', isLast && 'pb-0')}>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-foreground">{src?.name ?? ev.sourceId}</span>
                                <span className={cn('text-[10px] font-semibold capitalize px-1.5 py-0.5 rounded', cfg.bg, cfg.color)}>{ev.event}</span>
                                {ev.recordCount != null && <span className="text-[10px] text-muted-foreground tabular-nums">{ev.recordCount.toLocaleString()} records</span>}
                                <span className="text-[10px] text-muted-foreground tabular-nums ml-auto">{new Date(ev.ts).toLocaleTimeString()}</span>
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5">{ev.detail}</p>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ ERROR LOG ══════════════════════════════════════════════ */}
            <TabsContent value="errors" className="mt-0 space-y-3">
              <VolumeBanner total={SIM_TOTAL_ERRORS} entity="parse errors (all-time)" filtered={errChips.length > 0 || errResolved !== 'all' ? filteredErrors.length : undefined} pageSize={errPageSize} />

              {/* Error type quick-filter */}
              <div className="grid grid-cols-3 md:grid-cols-7 gap-2">
                {errorTypeStats.map(et => {
                  const key = et.type.toLowerCase().replace(' ', '_') as ErrorType;
                  return (
                    <button key={et.type} onClick={() => { setErrType(errType === key ? 'all' : key); setErrPage(1); }}
                      className={cn('rounded-lg border border-border/50 p-2.5 text-left transition-all hover:opacity-80 bg-muted/20', errType === key && 'ring-2 ring-border')}>
                      <p className="text-sm font-bold tabular-nums" style={{ color: et.color }}>{et.count}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{et.type}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={errSearch} onChange={e => { setErrSearch(e.target.value); setErrPage(1); }} placeholder="Record ID, message…" className="h-9 pl-8 text-sm w-48" />
                </div>
                <Select value={errSource} onValueChange={v => { setErrSource(v); setErrPage(1); }}>
                  <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    {sources.map(s => <SelectItem key={s.id} value={s.id}>{s.bank}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={errSeverity} onValueChange={v => { setErrSeverity(v); setErrPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Severity</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={errResolved} onValueChange={v => { setErrResolved(v); setErrPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unresolved">Unresolved</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="all">All Errors</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button variant="ghost" size="sm" className="h-9 text-xs text-amber-400" onClick={() => { filteredErrors.filter(e => e.severity === 'error' && !e.resolved).forEach(e => retryError(e.id)); }}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />Retry All Errors
                  </Button>
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={errChips} onClearAll={() => { setErrSearch(''); setErrSource('all'); setErrType('all'); setErrSeverity('all'); setErrPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Time', 'Source', 'Record ID', 'Error Type', 'Message', 'Field · Value', 'Sev', 'Status', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {errPageData.length === 0
                          ? <tr><td colSpan={9} className="px-4 py-10 text-center text-sm text-muted-foreground">No errors match filters</td></tr>
                          : errPageData.map(e => {
                            const src = sources.find(s => s.id === e.sourceId);
                            const isResolved = e.resolved || resolvedErrors.has(e.id);
                            return (
                              <tr key={e.id} className={cn('border-b border-border/50 hover:bg-muted/20', isResolved && 'opacity-60')}>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{new Date(e.ts).toLocaleTimeString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs font-medium max-w-[120px] truncate">{src?.bank ?? e.sourceId}</td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">{e.record}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs capitalize">{e.type.replace(/_/g, ' ')}</td>
                                <td className="px-4 py-3 whitespace-nowrap max-w-[200px] truncate text-xs text-muted-foreground">{e.message}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {e.rawField ? (
                                    <span className="text-[10px] font-mono text-muted-foreground">
                                      <span className="text-foreground/60">{e.rawField}</span>
                                      {e.rawValue ? <> · <span className="text-destructive/70">&ldquo;{e.rawValue.slice(0, 12)}&rdquo;</span></> : null}
                                    </span>
                                  ) : <span className="text-muted-foreground">—</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant={e.severity === 'error' ? 'destructive' : 'secondary'} className="text-xs capitalize">{e.severity}</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {isResolved
                                    ? <span className="text-xs text-emerald-400 font-medium">Resolved</span>
                                    : <span className="text-xs text-amber-400">Open</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setErrorDetail(e)}>
                                      <Eye className="w-3 h-3 mr-1" />View
                                    </Button>
                                    {!isResolved && e.severity === 'error' && (
                                      <Button variant="ghost" size="sm" className="h-7 text-xs text-amber-400" onClick={() => retryError(e.id)}>
                                        <RotateCcw className="w-3 h-3 mr-1" />Retry
                                      </Button>
                                    )}
                                    {!isResolved && (
                                      <Button variant="ghost" size="sm" className="h-7 text-xs text-emerald-400" onClick={() => resolveError(e.id)}>
                                        <CheckCheck className="w-3 h-3" />
                                      </Button>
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

              <SmartPagination page={errPage} pageSize={errPageSize} total={errTotal} onPage={p => setErrPage(p)} onPageSize={ps => { setErrPageSize(ps); setErrPage(1); }} className="mt-2" />
            </TabsContent>

            {/* ══ PARSER CONFIG ══════════════════════════════════════════ */}
            <TabsContent value="parser" className="mt-0 space-y-4">
              <div className="flex flex-wrap gap-2 items-center">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Source</p>
                  <Select value={pcSource} onValueChange={setPcSource}>
                    <SelectTrigger className="h-9 w-56 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {sources.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="ml-auto self-end flex gap-2">
                  <Button variant="secondary" size="sm" className="h-9 text-xs" onClick={() => toast.success('Parser config saved')}>
                    <CheckCheck className="w-3.5 h-3.5 mr-1.5" />Save Config
                  </Button>
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => toast.info('Parser test running…')}>
                    <Play className="w-3.5 h-3.5 mr-1.5" />Test Parser
                  </Button>
                </div>
              </div>

              {/* Source summary */}
              {(() => {
                const s = sources.find(x => x.id === pcSource);
                if (!s) return null;
                return (
                  <Card className="bg-muted/20">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div>
                          <p className="text-sm font-semibold">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{s.protocol} · {s.format} · {s.schedule}</p>
                        </div>
                        <div className="ml-auto flex gap-4 text-xs text-muted-foreground">
                          <span>Format: <strong className="text-foreground">{s.format}</strong></span>
                          <span>Protocol: <strong className="text-foreground">{s.protocol}</strong></span>
                          <span>Active rules: <strong className="text-foreground">{pcRules.filter(r => r.active).length}</strong></span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-balance">Field Mapping Rules ({pcRules.length})</CardTitle>
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success('New mapping rule added')}>
                      <Settings2 className="w-3.5 h-3.5 mr-1" />Add Rule
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {pcRules.length === 0
                    ? <p className="text-sm text-muted-foreground text-center py-8">No parser rules configured for this source</p>
                    : (
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              {['Source Field', 'Target Field', 'Type', 'Transform', 'Required', 'Example', 'Status', 'Actions'].map(h => (
                                <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {pcRules.map(r => (
                              <tr key={r.id} className={cn('border-b border-border/50 hover:bg-muted/20', !r.active && 'opacity-50')}>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-foreground">{r.sourceField}</td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-primary">{r.targetField}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground capitalize">{r.type}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">{r.transform}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {r.required
                                    ? <span className="text-xs text-destructive font-medium">Required</span>
                                    : <span className="text-xs text-muted-foreground">Optional</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-muted-foreground max-w-[140px] truncate">{r.example}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant={r.active ? 'default' : 'secondary'} className="text-xs">{r.active ? 'Active' : 'Inactive'}</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.info(`Editing rule: ${r.sourceField} → ${r.targetField}`)}>Edit</Button>
                                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.success(`Rule ${r.active ? 'deactivated' : 'activated'}`)}>
                                      {r.active ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ ANALYTICS ══════════════════════════════════════════════ */}
            <TabsContent value="analytics" className="mt-0 space-y-4">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'All-time Records',    value: fmtV(SIM_TOTAL_RECORDS), color: 'text-foreground'  },
                  { label: 'Overall Success Rate', value: `${SIM_SUCCESS_RATE}%`, color: 'text-emerald-400' },
                  { label: 'All-time Errors',      value: fmtV(SIM_TOTAL_ERRORS), color: 'text-amber-400'   },
                  { label: 'SLA Compliance',       value: `${Math.round(((sources.length - SIM_SLA_BREACHED) / sources.length) * 100)}%`, color: 'text-primary' },
                ].map(k => (
                  <div key={k.label} className="bg-muted/20 rounded-lg border border-border/50 p-3">
                    <p className="text-[11px] text-muted-foreground">{k.label}</p>
                    <p className={cn('text-xl font-bold tabular-nums mt-0.5', k.color)}>{k.value}</p>
                  </div>
                ))}
              </div>

              {/* 30-day volume + error rate */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">30-Day Ingestion Volume & Error Rate</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-52 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trend30} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <defs>
                          <linearGradient id="recGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}   />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="hsl(var(--border))" interval={4} />
                        <YAxis yAxisId="left"  tick={{ fontSize: 10 }} stroke="hsl(var(--border))" tickFormatter={v => fmtV(v)} width={44} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" tickFormatter={v => `${v}%`} width={36} domain={[94, 100]} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                        <Area yAxisId="left"  type="monotone" dataKey="records" name="Records"       stroke="hsl(var(--primary))" fill="url(#recGrad)" strokeWidth={2} dot={false} />
                        <Line yAxisId="right" type="monotone" dataKey="rate"    name="Success Rate %" stroke="#34d399" strokeWidth={2} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* SLA compliance by source */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">SLA Compliance by Source</CardTitle></CardHeader>
                  <CardContent className="space-y-2.5">
                    {slaCompliance.map(s => (
                      <div key={s.name}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium truncate flex-1 min-w-0 mr-3">{s.name}</span>
                          <span className={cn('tabular-nums font-semibold shrink-0', s.compliance >= 95 ? 'text-emerald-400' : s.compliance >= 80 ? 'text-amber-400' : 'text-destructive')}>
                            {s.compliance}%
                          </span>
                        </div>
                        <Progress value={s.compliance} className={cn('h-1.5', s.compliance < 80 && '[&>div]:bg-destructive', s.compliance >= 80 && s.compliance < 95 && '[&>div]:bg-amber-400')} />
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Latency distribution */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Latency Distribution by Source Type</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={latencyByType} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="type" tick={{ fontSize: 11 }} stroke="hsl(var(--border))" />
                          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--border))" tickFormatter={v => `${v}ms`} width={48} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}ms`, '']} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                          <Bar dataKey="avg" name="Avg (ms)"  fill="hsl(var(--primary))" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                          <Bar dataKey="p99" name="p99 (ms)" fill="#f59e0b"              fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

          {/* Dialogs */}
          <SourceDetailDialog source={detail} onClose={() => setDetail(null)} onRetry={retrySource} />
          <ErrorDetailDialog error={errorDetail} onClose={() => setErrorDetail(null)} onResolve={resolveError} onRetry={retryError} />


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Data Ingestion"
        description="Ingestion feed data export"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
