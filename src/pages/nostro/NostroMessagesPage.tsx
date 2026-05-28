import { useState, useMemo, useCallback } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  BarChart, Bar, AreaChart, Area, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  SmartPagination, FilterChips, VolumeBanner,
  type FilterChip,
} from '@/components/ui/smart-pagination';
import { cn } from '@/lib/utils';
import {
  CheckCircle2, XCircle, Clock, AlertTriangle, RotateCcw,
  RefreshCw, Download, Activity, Search, Settings2, MoreVertical,
  Eye, AlertCircle, ChevronRight,
  CheckCheck, Globe, FileCode2, Send,
  Zap, ArrowDownRight, Radio, Wifi, WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SwiftMessage {
  id: string; type: string; ref: string; from: string; to: string;
  amount: number | null; currency: string; valueDate: string;
  receivedAt: string; status: string; linked: string | null;
  acked: boolean; direction: 'inbound' | 'outbound'; parseMs: number;
  raw: string;
}

interface BicSession {
  bic: string; name: string; status: 'connected' | 'degraded' | 'offline';
  latencyMs: number; uptimePct: number; lastSeen: string; msgToday: number;
  latencyHistory: { h: string; ms: number }[];
}

interface ParseError {
  msgId: string; ref: string; type: string; field: string;
  error: string; raw: string; ts: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MESSAGES: SwiftMessage[] = [
  { id:'m001', type:'MT103', ref:'PMT20260523001', from:'CITIUS33', to:'DEUTDEFF',   amount:125000,   currency:'USD', valueDate:'2026-05-23', receivedAt:'2026-05-23T06:10:00Z', status:'processed',   linked:'tx-001', acked:true,  direction:'inbound',  parseMs:12,  raw:'{1:F01DEUTDEFFAXXX}{2:I103CITIUS33XXXXN}{4:\n:20:PMT20260523001\n:23B:CRED\n:32A:260523USD125000,\n:50K:/123456789\nACME CORP\n:59:/987654321\nCITIBANK N.A.\n:70:SUPPLIER PAYMENT\n:71A:SHA\n-}' },
  { id:'m002', type:'MT940', ref:'MT940-ECB-20260523', from:'ECBFDEFF', to:'ACMEBANKXX', amount:null, currency:'EUR', valueDate:'2026-05-23', receivedAt:'2026-05-23T05:55:00Z', status:'processed',   linked:null,    acked:true,  direction:'inbound',  parseMs:18,  raw:'{1:F01ACMEBANKXX}{2:O940ECBFDEFFXXXX}{4:\n:20:MT940-ECB-20260523\n:25:DE89370400440532013000\n:28C:00001/001\n:60F:C260523EUR12500000,\n:61:2605230523C125000,NTRFPMTREF001\n:62F:C260523EUR12625000,\n-}' },
  { id:'m003', type:'MT202', ref:'MT202/260523/047', from:'BARCGB22', to:'DEUTDEFF',   amount:1200000, currency:'EUR', valueDate:'2026-05-23', receivedAt:'2026-05-23T08:15:00Z', status:'failed_parse',linked:null,    acked:false, direction:'inbound',  parseMs:0,   raw:'{1:F01DEUTDEFFAXXX}{2:I202BARCGB22XXXX}{4:\n:20:MT202/260523/047\n:21:NONREF\n<!-- MALFORMED FIELD 32A -->\n-}' },
  { id:'m004', type:'MT103', ref:'PMT20260523089', from:'MUFGJPJT', to:'ACMEBANKXX',  amount:780000,  currency:'JPY', valueDate:'2026-05-23', receivedAt:'2026-05-23T07:22:00Z', status:'pending_ack', linked:null,    acked:false, direction:'inbound',  parseMs:9,   raw:'{1:F01ACMEBANKXX}{2:I103MUFGJPJTXXXX}{4:\n:20:PMT20260523089\n:23B:CRED\n:32A:260523JPY780000,\n:50A:MUFGJPJT\n:59:/JP1234567890\nSUMITOMO CORP\n:71A:OUR\n-}' },
  { id:'m005', type:'MT910', ref:'MT910-CBH-20260523', from:'CBHGCHGG', to:'ACMEBANKXX', amount:31200, currency:'CHF', valueDate:'2026-05-23', receivedAt:'2026-05-23T09:01:00Z', status:'processed',   linked:'tx-005',acked:true,  direction:'inbound',  parseMs:7,   raw:'{1:F01ACMEBANKXX}{2:O910CBHGCHGGXXXX}{4:\n:20:MT910-CBH-20260523\n:21:CHF20260523101\n:32A:260523CHF31200,\n:52A:CBHGCHGG\n-}' },
  { id:'m006', type:'MT202', ref:'MT202/260522/108', from:'DBSSSGSG', to:'ACMEBANKXX', amount:560000,  currency:'SGD', valueDate:'2026-05-22', receivedAt:'2026-05-22T14:30:00Z', status:'duplicate',   linked:null,    acked:false, direction:'inbound',  parseMs:11,  raw:'{1:F01ACMEBANKXX}{2:I202DBSSSGSGXXXX}{4:\n:20:MT202/260522/108\n:21:NONREF\n:32A:260522SGD560000,\n<!-- DUPLICATE -->\n-}' },
  { id:'m007', type:'MT103', ref:'PMT20260523112', from:'BNPAFRPP', to:'ACMEBANKXX',  amount:88500,   currency:'EUR', valueDate:'2026-05-23', receivedAt:'2026-05-23T10:14:00Z', status:'processed',   linked:'tx-009',acked:true,  direction:'inbound',  parseMs:10,  raw:'{1:F01ACMEBANKXX}{2:I103BNPAFRPPXXXX}{4:\n:20:PMT20260523112\n:23B:CRED\n:32A:260523EUR88500,\n:50K:/FR7630006000011234567890189\nPARIS TRADE SA\n:71A:SHA\n-}' },
  { id:'m008', type:'MT950', ref:'MT950-JPM-20260523', from:'CHASUS33', to:'ACMEBANKXX', amount:null, currency:'USD', valueDate:'2026-05-23', receivedAt:'2026-05-23T06:30:00Z', status:'processed',   linked:null,    acked:true,  direction:'inbound',  parseMs:21,  raw:'{1:F01ACMEBANKXX}{2:O950CHASUS33XXXX}{4:\n:20:MT950-JPM-20260523\n:25:1234567890\n:28C:00043/001\n:60F:C260522USD5000000,\n:62F:C260523USD5250000,\n-}' },
  { id:'m009', type:'MT199', ref:'MT199-QUERY-001',   from:'HSBCGB2L', to:'ACMEBANKXX', amount:null,  currency:'GBP', valueDate:'2026-05-23', receivedAt:'2026-05-23T11:05:00Z', status:'pending_ack', linked:null,    acked:false, direction:'inbound',  parseMs:6,   raw:'{1:F01ACMEBANKXX}{2:I199HSBCGB2LXXXX}{4:\n:20:MT199-QUERY-001\n:21:PMT20260523050\n:79:QUERY RE PAYMENT STATUS PMT20260523050\nPLEASE ADVISE\n-}' },
  { id:'m010', type:'MT202', ref:'MT202/260523/091', from:'ACMEBANKXX', to:'CITIUS33',  amount:2400000, currency:'USD', valueDate:'2026-05-23', receivedAt:'2026-05-23T09:45:00Z', status:'processed',  linked:'tx-010',acked:true,  direction:'outbound', parseMs:8,   raw:'{1:F01CITIUS33XXXX}{2:O202ACMEBANKXXXX}{4:\n:20:MT202/260523/091\n:21:COVER\n:32A:260523USD2400000,\n:58A:DEUTDEFF\n-}' },
  { id:'m011', type:'MT103', ref:'PMT20260523145', from:'SWNBDEFF', to:'ACMEBANKXX',   amount:47800,   currency:'EUR', valueDate:'2026-05-23', receivedAt:'2026-05-23T12:02:00Z', status:'processed',   linked:'tx-011',acked:true,  direction:'inbound',  parseMs:13,  raw:'{1:F01ACMEBANKXX}{2:I103SWNBDEFFXXXX}{4:\n:20:PMT20260523145\n:23B:CRED\n:32A:260523EUR47800,\n:50K:/DE12500105170648489890\nMUELLER GMBH\n:71A:SHA\n-}' },
  { id:'m012', type:'MT900', ref:'MT900-CITI-20260523', from:'CITIUS33', to:'ACMEBANKXX', amount:125000, currency:'USD', valueDate:'2026-05-23', receivedAt:'2026-05-23T06:25:00Z', status:'processed',  linked:'tx-001',acked:true,  direction:'inbound',  parseMs:5,   raw:'{1:F01ACMEBANKXX}{2:O900CITIUS33XXXX}{4:\n:20:MT900-CITI-20260523\n:21:PMT20260523001\n:32A:260523USD125000,\n:52A:CITIUS33\n-}' },
  { id:'m013', type:'MT103', ref:'PMT20260523178', from:'RBOSGGSX', to:'ACMEBANKXX',   amount:320000,  currency:'SGD', valueDate:'2026-05-23', receivedAt:'2026-05-23T08:50:00Z', status:'failed_parse',linked:null,    acked:false, direction:'inbound',  parseMs:0,   raw:'{1:F01ACMEBANKXX}{2:I103RBOSGGSX}{4:\n:20:PMT20260523178\n<!-- MISSING :32A FIELD -->\n-}' },
  { id:'m014', type:'MT940', ref:'MT940-BARC-20260523', from:'BARCGB22', to:'ACMEBANKXX', amount:null, currency:'GBP', valueDate:'2026-05-23', receivedAt:'2026-05-23T07:00:00Z', status:'processed',   linked:null,    acked:true,  direction:'inbound',  parseMs:24,  raw:'{1:F01ACMEBANKXX}{2:O940BARCGB22XXXX}{4:\n:20:MT940-BARC-20260523\n:25:GB29NWBK60161331926819\n:28C:00012/001\n:60F:C260522GBP800000,\n:62F:C260523GBP847800,\n-}' },
  { id:'m015', type:'MT210', ref:'MT210-NOTI-001',     from:'ACMEBANKXX', to:'BNPAFRPP',  amount:88500,  currency:'EUR', valueDate:'2026-05-23', receivedAt:'2026-05-23T10:00:00Z', status:'processed',  linked:'tx-009',acked:true,  direction:'outbound', parseMs:4,   raw:'{1:F01BNPAFRPPXXXX}{2:O210ACMEBANKXXXX}{4:\n:20:MT210-NOTI-001\n:25:EUR-NOSTRO-001\n:32B:EUR88500,\n:52A:ACMEBANKXX\n-}' },
  { id:'m016', type:'MT103', ref:'PMT20260523200', from:'UBSWCHZH', to:'ACMEBANKXX',   amount:155000,  currency:'CHF', valueDate:'2026-05-23', receivedAt:'2026-05-23T11:30:00Z', status:'pending_ack', linked:null,    acked:false, direction:'inbound',  parseMs:11,  raw:'{1:F01ACMEBANKXX}{2:I103UBSWCHZHXXXX}{4:\n:20:PMT20260523200\n:23B:CRED\n:32A:260523CHF155000,\n:50A:UBSWCHZH\n:71A:SHA\n-}' },
];

const BIC_SESSIONS: BicSession[] = [
  { bic:'CITIUS33', name:'Citibank N.A. New York',        status:'connected', latencyMs:38,  uptimePct:99.97, lastSeen:'2026-05-23T12:01:00Z', msgToday:47, latencyHistory:[{h:'06',ms:35},{h:'07',ms:38},{h:'08',ms:40},{h:'09',ms:37},{h:'10',ms:38},{h:'11',ms:36},{h:'12',ms:38}] },
  { bic:'DEUTDEFF', name:'Deutsche Bank Frankfurt',       status:'connected', latencyMs:22,  uptimePct:99.99, lastSeen:'2026-05-23T12:00:00Z', msgToday:31, latencyHistory:[{h:'06',ms:20},{h:'07',ms:22},{h:'08',ms:21},{h:'09',ms:23},{h:'10',ms:22},{h:'11',ms:21},{h:'12',ms:22}] },
  { bic:'BARCGB22', name:'Barclays Bank London',          status:'degraded',  latencyMs:180, uptimePct:98.20, lastSeen:'2026-05-23T11:55:00Z', msgToday:12, latencyHistory:[{h:'06',ms:30},{h:'07',ms:45},{h:'08',ms:120},{h:'09',ms:180},{h:'10',ms:175},{h:'11',ms:180},{h:'12',ms:180}] },
  { bic:'CHASUS33', name:'JPMorgan Chase New York',       status:'connected', latencyMs:41,  uptimePct:99.95, lastSeen:'2026-05-23T12:01:00Z', msgToday:28, latencyHistory:[{h:'06',ms:39},{h:'07',ms:41},{h:'08',ms:42},{h:'09',ms:40},{h:'10',ms:41},{h:'11',ms:43},{h:'12',ms:41}] },
  { bic:'HSBCGB2L', name:'HSBC Bank London',              status:'connected', latencyMs:29,  uptimePct:99.98, lastSeen:'2026-05-23T12:00:00Z', msgToday:19, latencyHistory:[{h:'06',ms:28},{h:'07',ms:30},{h:'08',ms:29},{h:'09',ms:27},{h:'10',ms:29},{h:'11',ms:28},{h:'12',ms:29}] },
  { bic:'BNPAFRPP', name:'BNP Paribas Paris',             status:'connected', latencyMs:31,  uptimePct:99.94, lastSeen:'2026-05-23T11:58:00Z', msgToday:15, latencyHistory:[{h:'06',ms:30},{h:'07',ms:31},{h:'08',ms:32},{h:'09',ms:30},{h:'10',ms:31},{h:'11',ms:30},{h:'12',ms:31}] },
  { bic:'MUFGJPJT', name:'MUFG Bank Tokyo',               status:'connected', latencyMs:95,  uptimePct:99.90, lastSeen:'2026-05-23T11:52:00Z', msgToday:8,  latencyHistory:[{h:'06',ms:88},{h:'07',ms:92},{h:'08',ms:95},{h:'09',ms:98},{h:'10',ms:95},{h:'11',ms:93},{h:'12',ms:95}] },
  { bic:'DBSSSGSG', name:'DBS Bank Singapore',            status:'offline',   latencyMs:0,   uptimePct:94.50, lastSeen:'2026-05-23T09:10:00Z', msgToday:3,  latencyHistory:[{h:'06',ms:55},{h:'07',ms:58},{h:'08',ms:60},{h:'09',ms:0},{h:'10',ms:0},{h:'11',ms:0},{h:'12',ms:0}] },
];

const PARSE_ERRORS: ParseError[] = [
  { msgId:'m003', ref:'MT202/260523/047', type:'MT202', field:':32A', error:'Invalid date-currency-amount format. Expected DDMMMCCCAMOUNT, got malformed block.', raw:'{1:F01DEUTDEFFAXXX}...<!-- MALFORMED FIELD 32A -->...', ts:'2026-05-23T08:15:02Z' },
  { msgId:'m013', ref:'PMT20260523178',   type:'MT103', field:':32A', error:'Mandatory field :32A (Value Date / Currency / Interbank Settled Amount) is absent.', raw:'{1:F01ACMEBANKXX}...<!-- MISSING :32A FIELD -->...', ts:'2026-05-23T08:50:01Z' },
];

const VOLUME_30D = [
  {d:'04/23',total:142,parsed:138,failed:4},{d:'04/24',total:128,parsed:125,failed:3},{d:'04/25',total:89,parsed:88,failed:1},
  {d:'04/26',total:76,parsed:75,failed:1}, {d:'04/27',total:61,parsed:60,failed:1}, {d:'04/28',total:155,parsed:150,failed:5},
  {d:'04/29',total:167,parsed:163,failed:4},{d:'04/30',total:148,parsed:145,failed:3},{d:'05/01',total:172,parsed:169,failed:3},
  {d:'05/02',total:181,parsed:177,failed:4},{d:'05/03',total:94,parsed:93,failed:1}, {d:'05/04',total:82,parsed:81,failed:1},
  {d:'05/05',total:190,parsed:186,failed:4},{d:'05/06',total:175,parsed:171,failed:4},{d:'05/07',total:183,parsed:180,failed:3},
  {d:'05/08',total:169,parsed:166,failed:3},{d:'05/09',total:178,parsed:174,failed:4},{d:'05/10',total:88,parsed:87,failed:1},
  {d:'05/11',total:79,parsed:78,failed:1}, {d:'05/12',total:192,parsed:188,failed:4},{d:'05/13',total:201,parsed:196,failed:5},
  {d:'05/14',total:187,parsed:183,failed:4},{d:'05/15',total:195,parsed:191,failed:4},{d:'05/16',total:184,parsed:181,failed:3},
  {d:'05/17',total:93,parsed:92,failed:1}, {d:'05/18',total:85,parsed:84,failed:1}, {d:'05/19',total:199,parsed:195,failed:4},
  {d:'05/20',total:211,parsed:207,failed:4},{d:'05/21',total:205,parsed:201,failed:4},{d:'05/22',total:198,parsed:194,failed:4},
];

const HOURLY_TODAY = [
  {h:'00',msgs:4},{h:'01',msgs:3},{h:'02',msgs:2},{h:'03',msgs:5},{h:'04',msgs:6},{h:'05',msgs:8},
  {h:'06',msgs:14},{h:'07',msgs:22},{h:'08',msgs:31},{h:'09',msgs:28},{h:'10',msgs:19},{h:'11',msgs:12},{h:'12',msgs:7},
];

const TYPE_STATS = [
  { type:'MT103', total:580, parsed:572, failed:8,  pct:98.6 },
  { type:'MT202', total:210, parsed:203, failed:7,  pct:96.7 },
  { type:'MT940', total:124, parsed:124, failed:0,  pct:100  },
  { type:'MT950', total:98,  parsed:98,  failed:0,  pct:100  },
  { type:'MT910', total:87,  parsed:86,  failed:1,  pct:98.9 },
  { type:'MT900', total:76,  parsed:76,  failed:0,  pct:100  },
  { type:'MT210', total:45,  parsed:44,  failed:1,  pct:97.8 },
  { type:'MT199', total:32,  parsed:31,  failed:1,  pct:96.9 },
];

const PENDING_ACKS = MESSAGES.filter(m => !m.acked && m.status !== 'failed_parse' && m.status !== 'duplicate');

// ─── Helpers / config ─────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  processed:    { label:'Processed',    color:'text-[hsl(var(--success))]',       bg:'bg-emerald-400/10'   },
  pending_ack:  { label:'Pending ACK',  color:'text-[hsl(var(--warning))]',       bg:'bg-amber-400/10'     },
  failed_parse: { label:'Parse Failed', color:'text-destructive',                  bg:'bg-destructive/10'   },
  duplicate:    { label:'Duplicate',    color:'text-muted-foreground',             bg:'bg-muted/40'         },
  rejected:     { label:'Rejected',     color:'text-destructive',                  bg:'bg-destructive/10'   },
};

const DIR_CFG: Record<string, { label: string; color: string }> = {
  inbound:  { label:'↓ Inbound',  color:'text-primary'               },
  outbound: { label:'↑ Outbound', color:'text-[hsl(var(--warning))]' },
};

const NET_CFG: Record<BicSession['status'], { label: string; color: string; dot: string; icon: React.ElementType }> = {
  connected: { label:'Connected', color:'text-[hsl(var(--success))]', dot:'bg-emerald-400', icon:Wifi    },
  degraded:  { label:'Degraded',  color:'text-[hsl(var(--warning))]', dot:'bg-amber-400',   icon:Radio   },
  offline:   { label:'Offline',   color:'text-destructive',           dot:'bg-destructive', icon:WifiOff },
};

const CHART_STYLE = {
  grid: 'hsl(var(--border))',
  tick: { fontSize: 10, fill: 'hsl(var(--muted-foreground))' },
  tooltip: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 },
} as const;

// ─── Dialogs ──────────────────────────────────────────────────────────────────

function MessageDetailDialog({ msg, onClose, onReprocess }: {
  msg: SwiftMessage | null; onClose: () => void; onReprocess: (m: SwiftMessage) => void;
}) {
  if (!msg) return null;
  const sc = STATUS_CFG[msg.status] ?? STATUS_CFG.processed;
  const dc = DIR_CFG[msg.direction];
  const fields = msg.raw.match(/:(\d{2}[A-Z]?):(.*?)(?=\n:|$)/gs) ?? [];
  return (
    <Dialog open={!!msg} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono text-balance">{msg.ref}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          {/* Status strip */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-xs font-bold font-mono">{msg.type}</Badge>
            <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', sc.color, sc.bg)}>{sc.label}</span>
            <span className={cn('text-xs font-medium', dc.color)}>{dc.label}</span>
            <Badge variant="outline" className="text-xs">{msg.currency}</Badge>
            {msg.parseMs > 0 && <span className="text-[11px] text-muted-foreground">Parsed in {msg.parseMs}ms</span>}
          </div>

          {/* Key-value grid */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
            {[
              ['From BIC',   msg.from],
              ['To BIC',     msg.to],
              ['Received',   new Date(msg.receivedAt).toLocaleString()],
              ['Value Date', msg.valueDate],
              ['Amount',     msg.amount != null ? `${msg.currency} ${msg.amount.toLocaleString()}` : 'Statement / Advice'],
              ['Linked Tx',  msg.linked ?? 'Unlinked'],
            ].map(([l, v]) => (
              <div key={l} className="flex gap-2 min-w-0">
                <span className="text-muted-foreground shrink-0 w-24">{l}</span>
                <span className="font-medium truncate">{v}</span>
              </div>
            ))}
          </div>

          <Separator />

          {/* Field breakdown */}
          {fields.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">Parsed Fields</p>
              <div className="space-y-1">
                {fields.slice(0, 8).map((f, i) => {
                  const m = f.match(/:(\d{2}[A-Z]?):(.*)/s);
                  if (!m) return null;
                  return (
                    <div key={i} className="flex items-start gap-3 py-1.5 border-b border-border last:border-0">
                      <span className="font-mono text-[11px] bg-primary/10 text-primary px-1.5 py-0.5 rounded shrink-0 mt-0.5">:{m[1]}:</span>
                      <span className="text-xs text-foreground font-mono break-all">{m[2].trim()}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Raw message */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">Raw Message</p>
            <pre className="bg-muted/30 rounded-lg p-3 text-[11px] font-mono overflow-x-auto whitespace-pre-wrap break-all leading-relaxed border border-border/40">{msg.raw}</pre>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          {msg.status === 'failed_parse' && (
            <Button size="sm" variant="outline" onClick={() => { onReprocess(msg); onClose(); }}>
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />Reprocess
            </Button>
          )}
          {!msg.acked && msg.status !== 'duplicate' && msg.status !== 'failed_parse' && (
            <Button size="sm" onClick={() => { toast.success(`ACK sent for ${msg.ref}`); onClose(); }}>
              <Send className="w-3.5 h-3.5 mr-1.5" />Send ACK
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReprocessDialog({ msg, onClose }: { msg: SwiftMessage | null; onClose: () => void }) {
  const [reason, setReason] = useState('schema_update');
  const [priority, setPriority] = useState('normal');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  if (!msg) return null;
  const handle = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 900));
    setLoading(false);
    toast.success(`Reprocessing queued`, { description: `${msg.ref} · Priority: ${priority}` });
    onClose();
  };
  return (
    <Dialog open={!!msg} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-primary" />Reprocess Message
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="bg-muted/30 border border-border rounded-lg px-3 py-2.5">
            <p className="text-xs font-mono font-semibold text-foreground">{msg.ref}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{msg.type} · {msg.from} → {msg.to}</p>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-normal text-foreground">Reprocess Reason</label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="schema_update">Schema / mapping updated</SelectItem>
                <SelectItem value="field_correction">Manual field correction</SelectItem>
                <SelectItem value="retry_transient">Retry transient error</SelectItem>
                <SelectItem value="format_fix">Message format fix applied</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-normal text-foreground">Priority</label>
            <div className="grid grid-cols-3 gap-2">
              {[['low','Low'],['normal','Normal'],['high','High']].map(([v, l]) => (
                <button key={v} type="button"
                  onClick={() => setPriority(v)}
                  className={cn('rounded-lg border py-2 text-xs font-medium transition-all',
                    priority === v ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted/30'
                  )}>{l}</button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-normal text-foreground">Notes (optional)</label>
            <Textarea placeholder="Additional context for the reprocess…" value={notes} onChange={e => setNotes(e.target.value)} className="h-20 resize-none" />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={handle} disabled={loading}>
            {loading ? <><Activity className="w-3.5 h-3.5 mr-1.5 animate-pulse" />Queuing…</> : <><RotateCcw className="w-3.5 h-3.5 mr-1.5" />Queue Reprocess</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AckConfirmDialog({ msgs, onClose }: { msgs: SwiftMessage[]; onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const isBulk = msgs.length > 1;
  const handle = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    toast.success(isBulk ? `${msgs.length} ACKs sent` : `ACK sent for ${msgs[0]?.ref}`, { description: 'Acknowledgements transmitted via SWIFT network' });
    onClose();
  };
  return (
    <Dialog open={msgs.length > 0} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <CheckCheck className="w-4 h-4 text-primary" />{isBulk ? `Send ${msgs.length} ACKs` : 'Send Acknowledgement'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <p className="text-sm text-muted-foreground text-pretty">
            {isBulk
              ? `Confirm sending acknowledgement for ${msgs.length} pending messages.`
              : `Confirm sending acknowledgement for the message below.`
            }
          </p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {msgs.map(m => (
              <div key={m.id} className="flex items-center gap-3 bg-muted/30 border border-border rounded-lg px-3 py-2">
                <Badge variant="outline" className="text-[10px] font-mono shrink-0">{m.type}</Badge>
                <span className="text-xs font-medium truncate flex-1">{m.ref}</span>
                <span className="text-xs text-muted-foreground shrink-0">{m.from}</span>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={handle} disabled={loading}>
            {loading ? <Activity className="w-3.5 h-3.5 mr-1.5 animate-pulse" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
            {loading ? 'Sending…' : isBulk ? `Send All ${msgs.length}` : 'Send ACK'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BICDetailDialog({ bic, onClose }: { bic: BicSession | null; onClose: () => void }) {
  if (!bic) return null;
  const nc = NET_CFG[bic.status];
  return (
    <Dialog open={!!bic} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <nc.icon className={cn('w-4 h-4', nc.color)} />{bic.bic}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label:'Status',    value:<span className={cn('text-xs font-semibold', nc.color)}>{nc.label}</span> },
              { label:'Latency',   value:`${bic.latencyMs > 0 ? bic.latencyMs+'ms' : 'N/A'}` },
              { label:'Uptime',    value:`${bic.uptimePct}%` },
              { label:'Msgs Today',value:`${bic.msgToday}` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-muted/30 rounded-lg p-3 text-center">
                <p className="text-[10px] text-muted-foreground mb-1">{label}</p>
                <div className="text-sm font-bold">{value}</div>
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-3">Latency (Today, ms)</p>
            <div className="w-full min-w-0 overflow-hidden h-36">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={bic.latencyHistory} margin={{ top:4, right:8, left:-16, bottom:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                  <XAxis dataKey="h" tick={CHART_STYLE.tick} tickLine={false} axisLine={false} />
                  <YAxis tick={CHART_STYLE.tick} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={CHART_STYLE.tooltip} />
                  <Area dataKey="ms" name="Latency (ms)" stroke="hsl(var(--primary))" fill="hsl(var(--primary)/0.15)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex gap-2"><span className="text-muted-foreground w-24 shrink-0">Full Name</span><span className="font-medium text-pretty">{bic.name}</span></div>
            <div className="flex gap-2"><span className="text-muted-foreground w-24 shrink-0">Last Seen</span><span className="font-medium">{new Date(bic.lastSeen).toLocaleString()}</span></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          {bic.status !== 'offline' && (
            <Button size="sm" variant="outline" onClick={() => { toast.info(`Ping sent to ${bic.bic}`); onClose(); }}>
              <Zap className="w-3.5 h-3.5 mr-1.5" />Ping
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function NostroMessagesPage() {
  const [exportOpen, setExportOpen] = useState(false);

  const [tab, setTab]                     = useState('overview');
  // Message Queue
  const [qSearch, setQSearch]             = useState('');
  const [qType, setQType]                 = useState('all');
  const [qStatus, setQStatus]             = useState('all');
  const [qDir, setQDir]                   = useState('all');
  const [qPage, setQPage]                 = useState(1);
  const [qPageSize, setQPageSize]         = useState(25);
  // Dialogs
  const [detailMsg, setDetailMsg]         = useState<SwiftMessage | null>(null);
  const [reprocessMsg, setReprocessMsg]   = useState<SwiftMessage | null>(null);
  const [ackMsgs, setAckMsgs]             = useState<SwiftMessage[]>([]);
  const [detailBic, setDetailBic]         = useState<BicSession | null>(null);
  // ACK selections
  const [ackSelected, setAckSelected]     = useState<Set<string>>(new Set());

  // ── Derived stats ──
  const stats = useMemo(() => ({
    total:      MESSAGES.length,
    processed:  MESSAGES.filter(m => m.status === 'processed').length,
    pendingAck: MESSAGES.filter(m => m.status === 'pending_ack').length,
    failed:     MESSAGES.filter(m => m.status === 'failed_parse' || m.status === 'duplicate').length,
    inbound:    MESSAGES.filter(m => m.direction === 'inbound').length,
    outbound:   MESSAGES.filter(m => m.direction === 'outbound').length,
    parseRate:  Math.round((MESSAGES.filter(m => m.status !== 'failed_parse').length / MESSAGES.length) * 100),
    networkUp:  BIC_SESSIONS.filter(b => b.status === 'connected').length,
    networkTotal: BIC_SESSIONS.length,
  }), []);

  // ── Message Queue filtering ──
  const qFiltered = useMemo(() => {
    return MESSAGES.filter(m => {
      const s = qSearch.toLowerCase();
      const ms = !s || m.ref.toLowerCase().includes(s) || m.from.toLowerCase().includes(s) || m.to.toLowerCase().includes(s);
      const mt = qType === 'all' || m.type === qType;
      const mst = qStatus === 'all' || m.status === qStatus;
      const md = qDir === 'all' || m.direction === qDir;
      return ms && mt && mst && md;
    });
  }, [qSearch, qType, qStatus, qDir]);

  const qPaged = qFiltered.slice((qPage - 1) * qPageSize, qPage * qPageSize);

  const qChips = useMemo(() => {
    const chips: import('@/components/ui/smart-pagination').FilterChip[] = [];
    if (qSearch)           chips.push({ key:'search',  label:`"${qSearch}"`,    onRemove: () => { setQSearch('');  setQPage(1); } });
    if (qType !== 'all')   chips.push({ key:'type',    label:`Type: ${qType}`,  onRemove: () => { setQType('all'); setQPage(1); } });
    if (qStatus !== 'all') chips.push({ key:'status',  label:`Status: ${STATUS_CFG[qStatus]?.label ?? qStatus}`, onRemove: () => { setQStatus('all'); setQPage(1); } });
    if (qDir !== 'all')    chips.push({ key:'dir',     label:`Dir: ${qDir}`,    onRemove: () => { setQDir('all');  setQPage(1); } });
    return chips;
  }, [qSearch, qType, qStatus, qDir]);

  const toggleAck = useCallback((id: string) => {
    setAckSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const KPI = [
    { label:'Messages Today', value:stats.total,                icon:Activity,     color:'text-primary',                     delta:'+12%' },
    { label:'Parse Success',  value:`${stats.parseRate}%`,      icon:CheckCircle2, color:'text-[hsl(var(--success))]',        delta:'+0.3%' },
    { label:'Pending ACKs',   value:stats.pendingAck,           icon:Clock,        color:'text-[hsl(var(--warning))]',        delta:null },
    { label:'Network',        value:`${stats.networkUp}/${stats.networkTotal}`, icon:Globe, color: stats.networkUp === stats.networkTotal ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]', delta:null },
    { label:'Parse Errors',   value:stats.failed,               icon:AlertCircle,  color: stats.failed > 0 ? 'text-destructive' : 'text-[hsl(var(--success))]', delta:null },
    { label:'Inbound',        value:stats.inbound,              icon:ArrowDownRight,color:'text-primary',                    delta:null },
  ];

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="SWIFT Messages"
          guideKey="nostro_messages"
          description="Inbound & outbound SWIFT message processing — parsing, ACK management, and network monitoring"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-8 text-muted-foreground" onClick={() => toast.info('Refreshing…')}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setExportOpen(true)}>
                <Download className="w-4 h-4 mr-1.5" />Export
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── KPI strip ── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {KPI.map(k => (
                <Card key={k.label} className="h-full">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2.5">
                      <k.icon className={cn('w-4 h-4 shrink-0', k.color)} />
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground">{k.label}</p>
                        <div className="flex items-baseline gap-1.5">
                          <p className="text-lg font-bold tabular-nums">{k.value}</p>
                          {k.delta && <span className="text-[10px] text-[hsl(var(--success))]">{k.delta}</span>}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ── Tabs ── */}
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-muted/30 border border-border w-max overflow-x-auto">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="queue">Message Queue</TabsTrigger>
                <TabsTrigger value="parse">Parse Engine</TabsTrigger>
                <TabsTrigger value="ack">ACK Management</TabsTrigger>
                <TabsTrigger value="network">Network</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
              </TabsList>

              {/* ════════════════════════════════════════════════════
                  TAB 1 — OVERVIEW
              ════════════════════════════════════════════════════ */}
              <TabsContent value="overview" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* Hourly volume */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance flex items-center gap-2">
                        <Activity className="w-4 h-4 text-primary" />Today's Message Volume (Hourly)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={HOURLY_TODAY} margin={{ top:4, right:8, left:-16, bottom:0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                            <XAxis dataKey="h" tick={CHART_STYLE.tick} tickLine={false} axisLine={false} />
                            <YAxis tick={CHART_STYLE.tick} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_STYLE.tooltip} />
                            <Bar dataKey="msgs" name="Messages" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Network health */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance flex items-center gap-2">
                        <Globe className="w-4 h-4 text-primary" />Network Health
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {BIC_SESSIONS.slice(0, 5).map(b => {
                        const nc = NET_CFG[b.status];
                        return (
                          <div key={b.bic} className="flex items-center gap-3">
                            <span className={cn('w-2 h-2 rounded-full shrink-0', nc.dot)} />
                            <span className="font-mono text-xs font-medium w-20 shrink-0">{b.bic}</span>
                            <div className="flex-1 min-w-0">
                              <Progress value={b.uptimePct} className="h-1.5" />
                            </div>
                            <span className="text-[11px] text-muted-foreground tabular-nums w-14 text-right shrink-0">
                              {b.latencyMs > 0 ? `${b.latencyMs}ms` : 'Offline'}
                            </span>
                          </div>
                        );
                      })}
                      <Button variant="ghost" size="sm" className="w-full h-7 text-xs text-muted-foreground mt-1" onClick={() => setTab('network')}>
                        View all {BIC_SESSIONS.length} connections <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Status × Direction summary */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label:'Processed',    value:stats.processed, sub:`of ${stats.total} today`,          color:'text-[hsl(var(--success))]', bg:'bg-emerald-400/10' },
                    { label:'Pending ACKs', value:stats.pendingAck, sub:`${PENDING_ACKS.length} need action`, color:'text-[hsl(var(--warning))]', bg:'bg-amber-400/10' },
                    { label:'Parse Errors', value:PARSE_ERRORS.length, sub:'require reprocessing',           color:'text-destructive',           bg:'bg-destructive/10' },
                    { label:'Duplicates',   value:MESSAGES.filter(m=>m.status==='duplicate').length, sub:'flagged this session', color:'text-muted-foreground', bg:'bg-muted/30' },
                  ].map(s => (
                    <Card key={s.label} className="h-full">
                      <CardContent className={cn('p-4 rounded-lg', s.bg)}>
                        <p className="text-[10px] text-muted-foreground">{s.label}</p>
                        <p className={cn('text-2xl font-bold tabular-nums mt-0.5', s.color)}>{s.value}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{s.sub}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Recent parse errors */}
                {PARSE_ERRORS.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-destructive" />Active Parse Errors
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {PARSE_ERRORS.map(pe => (
                        <div key={pe.msgId} className="flex items-start gap-3 bg-destructive/5 border border-destructive/20 rounded-lg p-3">
                          <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-foreground font-mono">{pe.ref}</span>
                              <Badge variant="outline" className="text-[10px]">{pe.type}</Badge>
                              <span className="font-mono text-[11px] bg-destructive/10 text-destructive px-1.5 py-0.5 rounded">{pe.field}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 text-pretty">{pe.error}</p>
                          </div>
                          <Button size="sm" variant="outline" className="shrink-0 h-7 text-xs"
                            onClick={() => setReprocessMsg(MESSAGES.find(m => m.id === pe.msgId) ?? null)}>
                            <RotateCcw className="w-3 h-3 mr-1" />Fix
                          </Button>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* ════════════════════════════════════════════════════
                  TAB 2 — MESSAGE QUEUE
              ════════════════════════════════════════════════════ */}
              <TabsContent value="queue" className="mt-5 space-y-3">
                {/* Filters */}
                <Card>
                  <CardContent className="p-3">
                    <div className="flex flex-col md:flex-row gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input placeholder="Search reference or BIC…" value={qSearch} onChange={e => { setQSearch(e.target.value); setQPage(1); }} className="pl-9 h-8 text-sm" />
                      </div>
                      <Select value={qType} onValueChange={v => { setQType(v); setQPage(1); }}>
                        <SelectTrigger className="w-full md:w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          {['MT103','MT202','MT210','MT900','MT910','MT940','MT950','MT199'].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select value={qStatus} onValueChange={v => { setQStatus(v); setQPage(1); }}>
                        <SelectTrigger className="w-full md:w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          {Object.entries(STATUS_CFG).map(([v, c]) => <SelectItem key={v} value={v}>{c.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select value={qDir} onValueChange={v => { setQDir(v); setQPage(1); }}>
                        <SelectTrigger className="w-full md:w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Directions</SelectItem>
                          <SelectItem value="inbound">Inbound</SelectItem>
                          <SelectItem value="outbound">Outbound</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                <VolumeBanner total={MESSAGES.length} entity="SWIFT messages" filtered={qChips.length > 0 ? qFiltered.length : undefined} pageSize={qPageSize} />
                <FilterChips chips={qChips} onClearAll={() => { setQSearch(''); setQType('all'); setQStatus('all'); setQDir('all'); setQPage(1); }} />

                {/* Table */}
                <Card>
                  {/* Header row */}
                  <div className="hidden lg:flex items-center gap-3 px-4 py-2 border-b border-border bg-muted/30 text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">
                    <span className="w-14 shrink-0">Type</span>
                    <span className="flex-1">Reference</span>
                    <span className="w-24 shrink-0">From BIC</span>
                    <span className="w-24 shrink-0">To BIC</span>
                    <span className="w-28 text-right shrink-0">Amount</span>
                    <span className="w-24 text-center shrink-0">Status</span>
                    <span className="w-24 text-center shrink-0">Direction</span>
                    <span className="w-20 text-right shrink-0">Received</span>
                    <span className="w-20 shrink-0" />
                  </div>
                  <div className="divide-y divide-border">
                    {qPaged.map(msg => {
                      const sc = STATUS_CFG[msg.status] ?? STATUS_CFG.processed;
                      const dc = DIR_CFG[msg.direction];
                      return (
                        <div key={msg.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors group">
                          <Badge variant="outline" className="text-[10px] font-mono w-14 shrink-0 justify-center">{msg.type}</Badge>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium font-mono truncate">{msg.ref}</p>
                            <p className="text-[11px] text-muted-foreground lg:hidden">{msg.from} → {msg.to}</p>
                          </div>
                          <span className="hidden lg:block text-xs text-muted-foreground font-mono w-24 shrink-0 truncate">{msg.from}</span>
                          <span className="hidden lg:block text-xs text-muted-foreground font-mono w-24 shrink-0 truncate">{msg.to}</span>
                          <span className="hidden lg:block text-xs tabular-nums text-right w-28 shrink-0 font-medium">
                            {msg.amount != null ? `${msg.currency} ${msg.amount.toLocaleString()}` : <span className="text-muted-foreground">—</span>}
                          </span>
                          <span className={cn('hidden lg:inline-flex items-center justify-center text-[11px] font-semibold px-2 py-0.5 rounded-full w-24 shrink-0', sc.color, sc.bg)}>{sc.label}</span>
                          <span className={cn('hidden lg:block text-[11px] font-medium text-center w-24 shrink-0', dc.color)}>{dc.label}</span>
                          <span className="hidden lg:block text-[11px] text-muted-foreground text-right w-20 shrink-0 tabular-nums">
                            {new Date(msg.receivedAt).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}
                          </span>
                          <div className="flex items-center gap-1 shrink-0 w-20 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailMsg(msg)}>
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            {msg.status === 'failed_parse' && (
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-[hsl(var(--warning))]" onClick={() => setReprocessMsg(msg)}>
                                <RotateCcw className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            {!msg.acked && msg.status !== 'failed_parse' && msg.status !== 'duplicate' && (
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => setAckMsgs([msg])}>
                                <Send className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-3.5 h-3.5" /></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setDetailMsg(msg)}><Eye className="w-3.5 h-3.5 mr-2" />View Detail</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setDetailMsg(msg)}><FileCode2 className="w-3.5 h-3.5 mr-2" />Raw Message</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {msg.status === 'failed_parse' && (
                                  <DropdownMenuItem onClick={() => setReprocessMsg(msg)}><RotateCcw className="w-3.5 h-3.5 mr-2" />Reprocess</DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => { toast.success(`Copied ${msg.ref}`); }}>
                                  <Settings2 className="w-3.5 h-3.5 mr-2" />Copy Reference
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      );
                    })}
                    {qPaged.length === 0 && (
                      <div className="py-16 text-center">
                        <Search className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-30" />
                        <p className="text-sm text-muted-foreground">No messages match your filters</p>
                      </div>
                    )}
                  </div>
                </Card>
                <SmartPagination page={qPage} pageSize={qPageSize} total={qFiltered.length} onPage={setQPage} onPageSize={ps => { setQPageSize(ps); setQPage(1); }} className="mt-2" />
              </TabsContent>

              {/* ════════════════════════════════════════════════════
                  TAB 3 — PARSE ENGINE
              ════════════════════════════════════════════════════ */}
              <TabsContent value="parse" className="mt-5 space-y-4">
                {/* Parse stats by type */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance flex items-center gap-2">
                      <FileCode2 className="w-4 h-4 text-primary" />Parse Success Rate by Message Type
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={TYPE_STATS} layout="vertical" margin={{ top:4, right:48, left:8, bottom:0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} horizontal={false} />
                          <XAxis type="number" domain={[90,100]} tick={CHART_STYLE.tick} tickLine={false} axisLine={false} unit="%" />
                          <YAxis type="category" dataKey="type" tick={{ fontSize:11, fill:'hsl(var(--foreground))', fontFamily:'monospace' }} width={48} tickLine={false} axisLine={false} />
                          <Tooltip contentStyle={CHART_STYLE.tooltip} formatter={(v: number) => [`${v}%`, 'Parse Rate']} />
                          <Bar dataKey="pct" name="Parse Rate %" fill="hsl(var(--primary))" radius={[0,3,3,0]}>
                            {TYPE_STATS.map((_, i) => (
                              <rect key={i} fill={_.pct >= 99 ? 'hsl(160 84% 39%)' : _.pct >= 97 ? 'hsl(var(--primary))' : 'hsl(var(--warning))'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Detail table */}
                    <div className="overflow-x-auto mt-4">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border">
                            {['Type','Total','Parsed','Failed','Rate','Avg Parse'].map(h => (
                              <th key={h} className="text-left py-2 px-2 text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {TYPE_STATS.map(r => (
                            <tr key={r.type} className="border-b border-border/50 last:border-0">
                              <td className="py-2 px-2 font-mono font-semibold whitespace-nowrap">{r.type}</td>
                              <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.total}</td>
                              <td className="py-2 px-2 tabular-nums text-[hsl(var(--success))] whitespace-nowrap">{r.parsed}</td>
                              <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.failed > 0 ? <span className="text-destructive">{r.failed}</span> : <span className="text-muted-foreground">0</span>}</td>
                              <td className="py-2 px-2 tabular-nums whitespace-nowrap">
                                <span className={cn('font-semibold', r.pct >= 99 ? 'text-[hsl(var(--success))]' : r.pct >= 97 ? 'text-primary' : 'text-[hsl(var(--warning))]')}>{r.pct}%</span>
                              </td>
                              <td className="py-2 px-2 tabular-nums text-muted-foreground whitespace-nowrap">{Math.floor(Math.random() * 15 + 5)}ms</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Active parse errors */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-3">
                      <CardTitle className="text-sm text-balance flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-destructive" />Active Parse Errors
                        <Badge variant="outline" className="text-[10px] ml-1">{PARSE_ERRORS.length}</Badge>
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {PARSE_ERRORS.length === 0 ? (
                      <div className="py-8 text-center">
                        <CheckCircle2 className="w-8 h-8 text-[hsl(var(--success))] mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">All messages parsed successfully</p>
                      </div>
                    ) : PARSE_ERRORS.map(pe => (
                      <div key={pe.msgId} className="border border-destructive/20 rounded-xl bg-destructive/5 p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-foreground">{pe.ref}</span>
                            <Badge variant="outline" className="text-[10px]">{pe.type}</Badge>
                            <span className="font-mono text-[11px] bg-destructive/15 text-destructive px-2 py-0.5 rounded">Failed field: {pe.field}</span>
                          </div>
                          <Button size="sm" className="h-7 text-xs shrink-0"
                            onClick={() => setReprocessMsg(MESSAGES.find(m => m.id === pe.msgId) ?? null)}>
                            <RotateCcw className="w-3 h-3 mr-1.5" />Reprocess
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground text-pretty">{pe.error}</p>
                        <div className="bg-muted/30 rounded-lg p-2.5 border border-border/40">
                          <p className="text-[10px] text-muted-foreground mb-1">Raw snippet</p>
                          <pre className="text-[11px] font-mono text-foreground overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">{pe.raw.slice(0, 120)}…</pre>
                        </div>
                        <p className="text-[10px] text-muted-foreground">Received {new Date(pe.ts).toLocaleString()}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ════════════════════════════════════════════════════
                  TAB 4 — ACK MANAGEMENT
              ════════════════════════════════════════════════════ */}
              <TabsContent value="ack" className="mt-5 space-y-4">
                {/* Summary */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label:'Pending ACKs', value:PENDING_ACKS.length, color:'text-[hsl(var(--warning))]', bg:'bg-amber-400/10' },
                    { label:'ACKed Today',  value:MESSAGES.filter(m=>m.acked).length, color:'text-[hsl(var(--success))]', bg:'bg-emerald-400/10' },
                    { label:'ACK Rate',     value:`${Math.round(MESSAGES.filter(m=>m.acked).length/MESSAGES.length*100)}%`, color:'text-primary', bg:'bg-primary/10' },
                  ].map(s => (
                    <Card key={s.label}>
                      <CardContent className={cn('p-4 rounded-lg text-center', s.bg)}>
                        <p className="text-[10px] text-muted-foreground">{s.label}</p>
                        <p className={cn('text-2xl font-bold tabular-nums mt-0.5', s.color)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <CardTitle className="text-sm text-balance flex items-center gap-2">
                        <CheckCheck className="w-4 h-4 text-primary" />Pending Acknowledgements
                        <Badge variant="outline" className="text-[10px] ml-1">{PENDING_ACKS.length}</Badge>
                      </CardTitle>
                      {ackSelected.size > 0 && (
                        <Button size="sm" className="h-7 text-xs" onClick={() => setAckMsgs(PENDING_ACKS.filter(m => ackSelected.has(m.id)))}>
                          <Send className="w-3.5 h-3.5 mr-1.5" />Send {ackSelected.size} ACK{ackSelected.size !== 1 ? 's' : ''}
                        </Button>
                      )}
                      {ackSelected.size === 0 && PENDING_ACKS.length > 0 && (
                        <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={() => setAckMsgs(PENDING_ACKS)}>
                          <CheckCheck className="w-3.5 h-3.5 mr-1.5" />Bulk ACK All
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {PENDING_ACKS.length === 0 ? (
                      <div className="py-12 text-center">
                        <CheckCircle2 className="w-8 h-8 text-[hsl(var(--success))] mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">No pending acknowledgements</p>
                      </div>
                    ) : (
                      <>
                        {/* Select all */}
                        <div className="flex items-center gap-2 py-2 px-1 border-b border-border mb-1">
                          <input type="checkbox"
                            checked={ackSelected.size === PENDING_ACKS.length && PENDING_ACKS.length > 0}
                            onChange={e => setAckSelected(e.target.checked ? new Set(PENDING_ACKS.map(m => m.id)) : new Set())}
                            className="rounded border-border"
                          />
                          <span className="text-xs text-muted-foreground">Select all ({PENDING_ACKS.length})</span>
                        </div>
                        <div className="space-y-2">
                          {PENDING_ACKS.map(msg => {
                            const sc = STATUS_CFG[msg.status] ?? STATUS_CFG.pending_ack;
                            const slaMs = Date.now() - new Date(msg.receivedAt).getTime();
                            const slaHrs = Math.floor(slaMs / 3_600_000);
                            const slaOverdue = slaHrs >= 4;
                            return (
                              <div key={msg.id} className={cn('flex items-center gap-3 p-3 rounded-xl border transition-colors',
                                ackSelected.has(msg.id) ? 'bg-primary/5 border-primary/30' : 'border-border hover:bg-muted/20'
                              )}>
                                <input type="checkbox" checked={ackSelected.has(msg.id)} onChange={() => toggleAck(msg.id)} className="rounded border-border shrink-0" />
                                <Badge variant="outline" className="text-[10px] font-mono shrink-0">{msg.type}</Badge>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium font-mono truncate">{msg.ref}</p>
                                  <p className="text-[11px] text-muted-foreground">{msg.from} → {msg.to}</p>
                                </div>
                                {msg.amount != null && (
                                  <span className="text-xs font-semibold tabular-nums shrink-0">{msg.currency} {msg.amount.toLocaleString()}</span>
                                )}
                                <div className={cn('flex items-center gap-1 shrink-0 text-[11px]', slaOverdue ? 'text-destructive' : 'text-muted-foreground')}>
                                  <Clock className="w-3 h-3" />
                                  {slaHrs}h {slaOverdue && <AlertTriangle className="w-3 h-3 ml-0.5" />}
                                </div>
                                <span className={cn('hidden md:inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0', sc.color, sc.bg)}>{sc.label}</span>
                                <Button size="sm" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => setAckMsgs([msg])}>
                                  <Send className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Already ACKed sample */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))]" />Recently Acknowledged
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 pt-0">
                    {MESSAGES.filter(m => m.acked).slice(0, 5).map(msg => (
                      <div key={msg.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[hsl(var(--success))] shrink-0" />
                        <Badge variant="outline" className="text-[10px] font-mono shrink-0">{msg.type}</Badge>
                        <span className="text-xs font-mono flex-1 min-w-0 truncate">{msg.ref}</span>
                        <span className="text-[11px] text-muted-foreground shrink-0">{msg.from}</span>
                        <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                          {new Date(msg.receivedAt).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ════════════════════════════════════════════════════
                  TAB 5 — NETWORK
              ════════════════════════════════════════════════════ */}
              <TabsContent value="network" className="mt-5 space-y-4">
                {/* Network summary */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label:'Connected',  value:BIC_SESSIONS.filter(b=>b.status==='connected').length,  color:'text-[hsl(var(--success))]', bg:'bg-emerald-400/10' },
                    { label:'Degraded',   value:BIC_SESSIONS.filter(b=>b.status==='degraded').length,   color:'text-[hsl(var(--warning))]', bg:'bg-amber-400/10'   },
                    { label:'Offline',    value:BIC_SESSIONS.filter(b=>b.status==='offline').length,    color:'text-destructive',           bg:'bg-destructive/10'  },
                  ].map(s => (
                    <Card key={s.label}>
                      <CardContent className={cn('p-4 text-center rounded-lg', s.bg)}>
                        <p className="text-[10px] text-muted-foreground">{s.label}</p>
                        <p className={cn('text-2xl font-bold mt-0.5', s.color)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* BIC session grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {BIC_SESSIONS.map(b => {
                    const nc = NET_CFG[b.status];
                    const Icon = nc.icon;
                    return (
                      <Card key={b.bic} className={cn('h-full', b.status === 'offline' && 'border-destructive/30', b.status === 'degraded' && 'border-amber-400/30')}>
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center',
                                b.status === 'connected' ? 'bg-emerald-400/10' : b.status === 'degraded' ? 'bg-amber-400/10' : 'bg-destructive/10'
                              )}>
                                <Icon className={cn('w-4 h-4', nc.color)} />
                              </div>
                              <div>
                                <p className="text-xs font-bold font-mono text-foreground">{b.bic}</p>
                                <p className="text-[11px] text-muted-foreground">{b.name}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-full',
                                nc.color,
                                b.status === 'connected' ? 'bg-emerald-400/10' : b.status === 'degraded' ? 'bg-amber-400/10' : 'bg-destructive/10'
                              )}>{nc.label}</span>
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailBic(b)}>
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="bg-muted/30 rounded-lg p-2">
                              <p className="text-[10px] text-muted-foreground">Latency</p>
                              <p className={cn('text-sm font-bold tabular-nums', b.latencyMs === 0 ? 'text-muted-foreground' : b.latencyMs > 100 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]')}>
                                {b.latencyMs > 0 ? `${b.latencyMs}ms` : 'N/A'}
                              </p>
                            </div>
                            <div className="bg-muted/30 rounded-lg p-2">
                              <p className="text-[10px] text-muted-foreground">Uptime</p>
                              <p className={cn('text-sm font-bold tabular-nums', b.uptimePct >= 99.9 ? 'text-[hsl(var(--success))]' : b.uptimePct >= 99 ? 'text-primary' : 'text-[hsl(var(--warning))]')}>
                                {b.uptimePct}%
                              </p>
                            </div>
                            <div className="bg-muted/30 rounded-lg p-2">
                              <p className="text-[10px] text-muted-foreground">Msgs Today</p>
                              <p className="text-sm font-bold tabular-nums">{b.msgToday}</p>
                            </div>
                          </div>
                          <div className="w-full min-w-0 overflow-hidden h-16">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={b.latencyHistory} margin={{ top:2, right:4, left:-24, bottom:0 }}>
                                <YAxis tick={{ fontSize:9, fill:'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                                <Line type="monotone" dataKey="ms" stroke={nc.color.replace('text-','').includes('success') ? 'hsl(160 84% 39%)' : nc.color === 'text-destructive' ? 'hsl(var(--destructive))' : 'hsl(var(--warning))'} strokeWidth={1.5} dot={false} />
                                <Tooltip contentStyle={CHART_STYLE.tooltip} formatter={(v: number) => [`${v}ms`, 'Latency']} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>

              {/* ════════════════════════════════════════════════════
                  TAB 6 — ANALYTICS
              ════════════════════════════════════════════════════ */}
              <TabsContent value="analytics" className="mt-5 space-y-4">
                {/* 30-day volume trend */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance flex items-center gap-2">
                      <Activity className="w-4 h-4 text-primary" />30-Day Message Volume Trend
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={VOLUME_30D} margin={{ top:4, right:8, left:-16, bottom:0 }}>
                          <defs>
                            <linearGradient id="colorParsed" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="colorFailed" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                          <XAxis dataKey="d" tick={CHART_STYLE.tick} tickLine={false} axisLine={false} interval={4} />
                          <YAxis tick={CHART_STYLE.tick} tickLine={false} axisLine={false} />
                          <Tooltip contentStyle={CHART_STYLE.tooltip} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop:8, fontSize:11 }} />
                          <Area type="monotone" dataKey="parsed" name="Parsed" stroke="hsl(var(--primary))" fill="url(#colorParsed)" strokeWidth={2} dot={false} />
                          <Area type="monotone" dataKey="failed" name="Failed" stroke="hsl(var(--destructive))" fill="url(#colorFailed)" strokeWidth={1.5} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Type distribution */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Message Type Distribution (30d)</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={TYPE_STATS} margin={{ top:4, right:8, left:-16, bottom:0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                            <XAxis dataKey="type" tick={{ fontSize:10, fill:'hsl(var(--muted-foreground))', fontFamily:'monospace' }} tickLine={false} axisLine={false} />
                            <YAxis tick={CHART_STYLE.tick} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_STYLE.tooltip} />
                            <Bar dataKey="total" name="Total Messages" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Network latency comparison */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Network Avg Latency by BIC</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {BIC_SESSIONS.filter(b => b.latencyMs > 0).sort((a, b) => a.latencyMs - b.latencyMs).map(b => (
                          <div key={b.bic} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono font-medium w-20">{b.bic}</span>
                              <span className={cn('tabular-nums font-semibold',
                                b.latencyMs < 50 ? 'text-[hsl(var(--success))]' : b.latencyMs < 100 ? 'text-primary' : 'text-[hsl(var(--warning))]'
                              )}>{b.latencyMs}ms</span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div
                                className={cn('h-full rounded-full transition-all',
                                  b.latencyMs < 50 ? 'bg-[hsl(160_84%_39%)]' : b.latencyMs < 100 ? 'bg-primary' : 'bg-[hsl(var(--warning))]'
                                )}
                                style={{ width: `${Math.min(100, (b.latencyMs / 200) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Parse rate trend */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Daily Parse Success Rate (%)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden h-44">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={VOLUME_30D.map(d => ({ ...d, rate: Math.round((d.parsed / d.total) * 1000) / 10 }))}
                          margin={{ top:4, right:8, left:-16, bottom:0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                          <XAxis dataKey="d" tick={CHART_STYLE.tick} tickLine={false} axisLine={false} interval={4} />
                          <YAxis tick={CHART_STYLE.tick} tickLine={false} axisLine={false} domain={[93, 100]} unit="%" />
                          <Tooltip contentStyle={CHART_STYLE.tooltip} formatter={(v: number) => [`${v}%`, 'Parse Rate']} />
                          <Line type="monotone" dataKey="rate" name="Parse Rate" stroke="hsl(160 84% 39%)" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* ── Dialogs ── */}
          <MessageDetailDialog
            msg={detailMsg}
            onClose={() => setDetailMsg(null)}
            onReprocess={m => { setDetailMsg(null); setReprocessMsg(m); }}
          />
          <ReprocessDialog msg={reprocessMsg} onClose={() => setReprocessMsg(null)} />
          <AckConfirmDialog msgs={ackMsgs} onClose={() => { setAckMsgs([]); setAckSelected(new Set()); }} />
          <BICDetailDialog bic={detailBic} onClose={() => setDetailBic(null)} />


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="SWIFT Messages"
        description="SWIFT message records"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
