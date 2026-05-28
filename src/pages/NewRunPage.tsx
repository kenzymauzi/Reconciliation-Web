import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Server, Globe, Database, Cloud, Upload,
  CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft,
  Search, ChevronRight, Info, Zap, Plus, RefreshCw,
  FileText, Columns, Settings2, Play, Eye, Loader2,
} from 'lucide-react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useWorkflows } from '@/hooks/useWorkflows';
import { mockSourceProfiles as sourceProfiles } from '@/lib/mock-source-profiles';


import { NoWorkflowModal } from '@/components/no-workflow-modal';
import type { SourceProfile, SourceType, DatabaseConfig, SftpConfig, ApiConfig, ProfileColumn } from '@/types/types';

// ─── Source type meta ─────────────────────────────────────────────────────────

const TYPE_META: Record<SourceType, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  sftp:        { label: 'SFTP',        icon: Server,   color: 'text-blue-400',    bg: 'bg-blue-400/10' },
  ftp:         { label: 'FTP',         icon: Server,   color: 'text-indigo-400',  bg: 'bg-indigo-400/10' },
  api:         { label: 'REST API',    icon: Globe,    color: 'text-purple-400',  bg: 'bg-purple-400/10' },
  database:    { label: 'Database',    icon: Database, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  s3:          { label: 'AWS S3',      icon: Cloud,    color: 'text-amber-400',   bg: 'bg-amber-400/10' },
  file_upload: { label: 'File Upload', icon: Upload,   color: 'text-pink-400',    bg: 'bg-pink-400/10' },
};

// ─── Wizard steps ─────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: 'Sources',  icon: Server },
  { id: 2, label: 'Params',   icon: Settings2 },
  { id: 3, label: 'Mapping',  icon: Columns },
  { id: 4, label: 'Config',   icon: FileText },
  { id: 5, label: 'Review',   icon: Play },
];

function StepBar({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-0 mb-8">
      {STEPS.map((s, i) => {
        const done = s.id < current;
        const active = s.id === current;
        const Icon = s.icon;
        return (
          <div key={s.id} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all',
                done  ? 'bg-primary border-primary text-primary-foreground' :
                active ? 'bg-primary/10 border-primary text-primary' :
                         'bg-muted/30 border-border text-muted-foreground'
              )}>
                {done ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
              </div>
              <span className={cn('text-[10px] font-medium hidden md:block', active ? 'text-primary' : done ? 'text-foreground' : 'text-muted-foreground')}>
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn('flex-1 h-px mx-2 mt-[-10px]', done ? 'bg-primary' : 'bg-border')} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Source picker card ───────────────────────────────────────────────────────

function SourceCard({
  profile, selected, onSelect,
}: {
  profile: SourceProfile; selected: boolean; onSelect: () => void;
}) {
  const meta = TYPE_META[profile.type];
  const Icon = meta.icon;
  return (
    <div
      onClick={onSelect}
      className={cn(
        'p-3 rounded-xl border cursor-pointer transition-all hover:border-primary/50',
        selected ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'border-border hover:bg-muted/20'
      )}
    >
      <div className="flex items-start gap-2.5">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5', meta.bg)}>
          <Icon className={cn('w-4 h-4', meta.color)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-medium text-foreground truncate">{profile.name}</span>
            {selected && <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{profile.description}</p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <Badge variant="secondary" className={cn('text-[10px]', meta.color, meta.bg)}>{meta.label}</Badge>
            {profile.lastRowCount != null && (
              <span className="text-[10px] text-muted-foreground">{profile.lastRowCount.toLocaleString()} rows</span>
            )}
            {profile.drift?.hasDrift && (
              <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-400/30">Schema Drift</Badge>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Source preview panel ─────────────────────────────────────────────────────

function SourcePreview({ profile }: { profile: SourceProfile | null }) {
  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <Search className="w-8 h-8 text-muted-foreground mb-2" />
        <p className="text-sm font-medium text-foreground">No source selected</p>
        <p className="text-xs text-muted-foreground mt-1">Select a profile from the list</p>
      </div>
    );
  }

  const meta = TYPE_META[profile.type];
  const Icon = meta.icon;
  const cols = profile.currentSchema?.columns ?? [];

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center gap-2.5">
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', meta.bg)}>
          <Icon className={cn('w-4 h-4', meta.color)} />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">{profile.name}</p>
          <p className="text-[11px] text-muted-foreground">{profile.owner}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[
          { l: 'Rows', v: profile.lastRowCount?.toLocaleString() ?? '—' },
          { l: 'Columns', v: cols.length > 0 ? String(cols.length) : '—' },
          { l: 'Last Profiled', v: profile.lastProfiledAt ? new Date(profile.lastProfiledAt).toLocaleDateString() : '—' },
          { l: 'Status', v: profile.healthStatus ?? 'untested' },
        ].map(({ l, v }) => (
          <div key={l} className="bg-muted/30 rounded-lg p-2">
            <p className="text-[10px] text-muted-foreground">{l}</p>
            <p className="text-xs font-medium text-foreground mt-0.5 capitalize">{v}</p>
          </div>
        ))}
      </div>

      {profile.drift?.hasDrift && (
        <div className="flex items-start gap-2 p-2.5 bg-amber-400/10 border border-amber-400/20 rounded-lg">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
          <p className="text-[11px] text-amber-400">
            Schema drift detected — {profile.drift.changes.filter(c => c.change !== 'unchanged').length} column(s) changed
          </p>
        </div>
      )}

      {cols.length > 0 && (
        <div>
          <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide mb-1.5">Detected Columns</p>
          <div className="flex flex-wrap gap-1">
            {cols.slice(0, 8).map(c => (
              <Badge key={c.name} variant="outline" className="text-[10px] font-mono font-normal">{c.name}</Badge>
            ))}
            {cols.length > 8 && <Badge variant="outline" className="text-[10px] text-muted-foreground">+{cols.length - 8}</Badge>}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Column mapping ───────────────────────────────────────────────────────────

const REQUIRED_FIELDS = ['transaction_id', 'amount', 'value_date', 'currency'] as const;
const OPTIONAL_FIELDS = ['counterparty', 'description', 'reference'] as const;
type MappedField = typeof REQUIRED_FIELDS[number] | typeof OPTIONAL_FIELDS[number];

interface ColumnMappings {
  reference: Record<MappedField, string>;
  amount: Record<MappedField, string>;
}

function autoSuggest(
  fieldName: string,
  cols: ProfileColumn[]
): string {
  const aliases: Record<string, string[]> = {
    transaction_id: ['id', 'transaction_id', 'txn_id', 'ref_no', 'msg_ref', 'reference_number', 'trade_id'],
    amount: ['amount', 'debit_amount', 'credit_amount', 'notional', 'value'],
    value_date: ['date', 'value_date', 'posting_date', 'created_at', 'trade_date', 'transaction_date'],
    currency: ['currency', 'ccy', 'invoice_currency_code', 'currency_pair'],
    counterparty: ['counterparty', 'counterparty_id', 'sender_bic', 'receiver_bic', 'customer_id'],
    description: ['description', 'narrative', 'details', 'note'],
    reference: ['reference', 'account_ref', 'instruction_id'],
  };
  const candidates = aliases[fieldName] ?? [fieldName];
  const match = cols.find(c => candidates.some(a => c.name.toLowerCase().includes(a)));
  return match?.name ?? '';
}

function MappingRow({
  field, required,
  refCols, amtCols,
  refValue, amtValue,
  onRefChange, onAmtChange,
}: {
  field: MappedField; required: boolean;
  refCols: ProfileColumn[]; amtCols: ProfileColumn[];
  refValue: string; amtValue: string;
  onRefChange: (v: string) => void; onAmtChange: (v: string) => void;
}) {
  const valid = !required || (!!refValue && !!amtValue);
  return (
    <div className={cn('grid grid-cols-[140px_1fr_24px_1fr] items-center gap-2 p-2.5 rounded-lg', valid ? 'bg-transparent' : 'bg-destructive/5 border border-destructive/20')}>
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-xs font-medium text-foreground truncate capitalize">{field.replace('_', ' ')}</span>
        {required && <span className="text-destructive text-xs shrink-0">*</span>}
        {!required && <Badge variant="outline" className="text-[9px] text-muted-foreground shrink-0">opt</Badge>}
      </div>
      <Select value={refValue || 'none'} onValueChange={v => onRefChange(v === 'none' ? '' : v)}>
        <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Ref column…" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none"><span className="text-muted-foreground">— none —</span></SelectItem>
          {refCols.map(c => <SelectItem key={c.name} value={c.name}><span className="font-mono">{c.name}</span></SelectItem>)}
        </SelectContent>
      </Select>
      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground mx-auto" />
      <Select value={amtValue || 'none'} onValueChange={v => onAmtChange(v === 'none' ? '' : v)}>
        <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Amt column…" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none"><span className="text-muted-foreground">— none —</span></SelectItem>
          {amtCols.map(c => <SelectItem key={c.name} value={c.name}><span className="font-mono">{c.name}</span></SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

// ─── File upload drop zone ────────────────────────────────────────────────────

function FileDropZone({ label, onFile }: { label: string; onFile: (name: string) => void }) {
  const [dragging, setDragging] = useState(false);
  const [uploaded, setUploaded] = useState<string | null>(null);
  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) { setUploaded(f.name); onFile(f.name); }}}
      className={cn(
        'border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer',
        dragging ? 'border-primary bg-primary/5' : uploaded ? 'border-emerald-400/50 bg-emerald-400/5' : 'border-border hover:border-border/60 hover:bg-muted/20'
      )}
    >
      {uploaded ? (
        <div className="flex flex-col items-center gap-1">
          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          <p className="text-sm font-medium text-foreground">{uploaded}</p>
          <p className="text-xs text-muted-foreground">File ready to use</p>
          <Button variant="ghost" size="sm" className="h-6 text-[11px] mt-1" onClick={() => { setUploaded(null); onFile(''); }}>Remove</Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          <Upload className="w-6 h-6 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground">Drag & drop CSV, XLSX, or JSON</p>
          <p className="text-[11px] text-muted-foreground">Max 50MB</p>
        </div>
      )}
    </div>
  );
}

// ─── New Profile inline dialog ────────────────────────────────────────────────

const TYPE_OPTIONS: { value: SourceType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'sftp',        label: 'SFTP',         icon: Server   },
  { value: 'ftp',         label: 'FTP',          icon: Server   },
  { value: 'api',         label: 'REST API',      icon: Globe    },
  { value: 'database',    label: 'Database',      icon: Database },
  { value: 's3',          label: 'AWS S3',        icon: Cloud    },
  { value: 'file_upload', label: 'File Upload',   icon: Upload   },
];

function NewProfileDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (profile: SourceProfile) => void;
}) {
  const [name,        setName]        = useState('');
  const [description, setDescription] = useState('');
  const [type,        setType]        = useState<SourceType>('database');
  const [owner,       setOwner]       = useState('');
  // Type-specific minimal fields
  const [host,        setHost]        = useState('');
  const [port,        setPort]        = useState('');
  const [database,    setDatabase]    = useState('');
  const [username,    setUsername]    = useState('');
  const [baseUrl,     setBaseUrl]     = useState('');
  const [bucket,      setBucket]      = useState('');
  const [region,      setRegion]      = useState('');
  const [remotePath,  setRemotePath]  = useState('');
  const [saving,      setSaving]      = useState(false);

  const isValid = name.trim().length >= 2;

  const buildConfig = (): SourceProfile['config'] => {
    switch (type) {
      case 'database':
        return {
          useConnectionString: false,
          host: host || 'localhost',
          port: parseInt(port || '5432', 10),
          database: database || 'mydb',
          username: username || 'admin',
          driver: 'postgresql',
          query: 'SELECT * FROM transactions',
          queryParams: [],
          timeoutSeconds: 30,
        } satisfies DatabaseConfig;
      case 'sftp':
      case 'ftp':
        return {
          host: host || 'sftp.example.com',
          port: parseInt(port || '22', 10),
          username: username || 'ftpuser',
          authMethod: 'password',
          remotePath: remotePath || '/data',
          filePattern: '*.csv',
          encoding: 'utf-8',
          delimiter: ',',
        } satisfies SftpConfig;
      case 'api':
        return {
          baseUrl: baseUrl || 'https://api.example.com',
          authType: 'api_key',
          headers: [],
          paginationType: 'none',
          responsePath: 'data',
          rateLimit: 60,
        } satisfies ApiConfig;
      case 's3':
        return {
          bucket: bucket || 'my-bucket',
          region: region || 'us-east-1',
          prefix: '',
          filePattern: '*.csv',
          authMethod: 'credentials',
          encoding: 'utf-8',
          delimiter: ',',
        };
      case 'file_upload':
      default:
        return { delimiter: ',', encoding: 'utf-8', headerRowIndex: 0 };
    }
  };

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    await new Promise(r => setTimeout(r, 700));
    const now = new Date().toISOString();
    const newProfile: SourceProfile = {
      id:          `sp-new-${Date.now()}`,
      name:        name.trim(),
      description: description.trim() || `${TYPE_OPTIONS.find(t => t.value === type)?.label} source profile`,
      type,
      tags:        [],
      owner:       owner.trim() || 'Current User',
      active:      true,
      config:      buildConfig(),
      createdAt:   now,
      updatedAt:   now,
      lastTestedAt:    undefined,
      lastTestSuccess: undefined,
      currentSchema:   undefined,
    };
    setSaving(false);
    onCreated(newProfile);
    toast.success(`Profile "${newProfile.name}" created`, { description: 'Ready to use as a source' });
    // reset
    setName(''); setDescription(''); setType('database'); setOwner('');
    setHost(''); setPort(''); setDatabase(''); setUsername('');
    setBaseUrl(''); setBucket(''); setRegion(''); setRemotePath('');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />New Source Profile
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Name */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Profile Name <span className="text-destructive">*</span></Label>
            <Input
              placeholder="e.g. Core Banking Ledger"
              value={name}
              onChange={e => setName(e.target.value)}
              className={cn(name.length > 0 && name.trim().length < 2 && 'border-destructive')}
            />
            {name.length > 0 && name.trim().length < 2 && (
              <p className="text-[11px] text-destructive">Name must be at least 2 characters</p>
            )}
          </div>

          {/* Source type */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Source Type <span className="text-destructive">*</span></Label>
            <div className="grid grid-cols-3 gap-2">
              {TYPE_OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setType(value)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl border py-3 px-2 text-center transition-all',
                    type === value
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-border text-muted-foreground hover:bg-muted/20 hover:text-foreground',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[11px] font-medium leading-tight">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Type-specific connection fields */}
          {(type === 'database') && (
            <div className="space-y-3 bg-muted/20 border border-border/50 rounded-xl p-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Connection Details</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Host</Label>
                  <Input placeholder="localhost" value={host} onChange={e => setHost(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Port</Label>
                  <Input placeholder="5432" value={port} onChange={e => setPort(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Database</Label>
                  <Input placeholder="mydb" value={database} onChange={e => setDatabase(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Username</Label>
                  <Input placeholder="admin" value={username} onChange={e => setUsername(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </div>
          )}
          {(type === 'sftp' || type === 'ftp') && (
            <div className="space-y-3 bg-muted/20 border border-border/50 rounded-xl p-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Connection Details</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Host</Label>
                  <Input placeholder="sftp.example.com" value={host} onChange={e => setHost(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Port</Label>
                  <Input placeholder="22" value={port} onChange={e => setPort(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Username</Label>
                  <Input placeholder="ftpuser" value={username} onChange={e => setUsername(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Remote Path</Label>
                  <Input placeholder="/data/incoming" value={remotePath} onChange={e => setRemotePath(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </div>
          )}
          {type === 'api' && (
            <div className="space-y-3 bg-muted/20 border border-border/50 rounded-xl p-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Connection Details</p>
              <div className="space-y-1">
                <Label className="text-xs font-normal text-muted-foreground">Base URL</Label>
                <Input placeholder="https://api.example.com/v1" value={baseUrl} onChange={e => setBaseUrl(e.target.value)} className="h-8 text-xs" />
              </div>
            </div>
          )}
          {type === 's3' && (
            <div className="space-y-3 bg-muted/20 border border-border/50 rounded-xl p-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Connection Details</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Bucket</Label>
                  <Input placeholder="my-recon-bucket" value={bucket} onChange={e => setBucket(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-normal text-muted-foreground">Region</Label>
                  <Input placeholder="us-east-1" value={region} onChange={e => setRegion(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </div>
          )}
          {type === 'file_upload' && (
            <div className="flex items-start gap-2.5 bg-primary/5 border border-primary/20 rounded-xl p-3">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-foreground text-pretty">
                File Upload profiles don't require connection details. You'll upload the file directly when configuring each run.
              </p>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Description <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Textarea
              placeholder="Brief description of this data source…"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="h-16 resize-none"
            />
          </div>

          {/* Owner */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Owner <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Input placeholder="e.g. Treasury Operations" value={owner} onChange={e => setOwner(e.target.value)} />
          </div>

          {/* Info note */}
          <div className="flex items-start gap-2.5 bg-muted/30 border border-border/50 rounded-xl p-3">
            <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground text-pretty">
              The profile will be created and immediately available for selection. You can configure advanced settings (credentials, query, schema profiling) from <span className="font-medium text-foreground">Settings → Source Profiles</span> later.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={!isValid || saving} className="gap-1.5">
            {saving
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Creating…</>
              : <><Plus className="w-3.5 h-3.5" />Create Profile</>
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function NewRunPage() {
  const { data: workflowTemplates } = useWorkflows();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  // ── Workflow guard ────────────────────────────────────────────────────────
  const [noWorkflowModal, setNoWorkflowModal] = useState(false);
  useEffect(() => {
    const hasActiveWorkflow = workflowTemplates.some(t => t.active);
    if (!hasActiveWorkflow) setNoWorkflowModal(true);
  }, []);

  // Step 1 — Source selection
  const [refId, setRefId] = useState<string>('sp-01');
  const [amtId, setAmtId] = useState<string>('sp-02');
  const [refSearch, setRefSearch] = useState('');
  const [amtSearch, setAmtSearch] = useState('');

  // Local profile list (starts from mock data, extended by inline-created profiles)
  const [localProfiles, setLocalProfiles] = useState<SourceProfile[]>(() => sourceProfiles);

  // New Profile dialog
  const [newProfileFor, setNewProfileFor] = useState<'ref' | 'amt' | null>(null);

  const handleProfileCreated = (profile: SourceProfile) => {
    setLocalProfiles(prev => [...prev, profile]);
    if (newProfileFor === 'ref') setRefId(profile.id);
    else if (newProfileFor === 'amt') setAmtId(profile.id);
    setNewProfileFor(null);
  };
  // Step 2 — Source params (SQL override, date range, file name)
  const [refWhereClause, setRefWhereClause] = useState('');
  const [amtWhereClause, setAmtWhereClause] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [refFile, setRefFile] = useState('');
  const [amtFile, setAmtFile] = useState('');

  // Step 3 — Column mapping
  const initMappings = () => {
    const refProf = localProfiles.find(p => p.id === refId);
    const amtProf = localProfiles.find(p => p.id === amtId);
    const refCols = refProf?.currentSchema?.columns ?? [];
    const amtCols = amtProf?.currentSchema?.columns ?? [];
    const fields = [...REQUIRED_FIELDS, ...OPTIONAL_FIELDS] as MappedField[];
    return {
      reference: Object.fromEntries(fields.map(f => [f, autoSuggest(f, refCols)])) as Record<MappedField, string>,
      amount:    Object.fromEntries(fields.map(f => [f, autoSuggest(f, amtCols)])) as Record<MappedField, string>,
    };
  };
  const [mappings, setMappings] = useState<ColumnMappings>(initMappings);

  // Step 4 — Run config
  const [runName, setRunName] = useState(`RUN-${new Date().toISOString().slice(0, 10)}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`);
  const [description, setDescription] = useState('');
  const [strategy, setStrategy] = useState<'exact' | 'fuzzy' | 'tolerance'>('exact');
  const [tolerance, setTolerance] = useState('0.01');

  // Derived
  const activeProfiles = useMemo(() => localProfiles.filter(p => p.active), [localProfiles]);
  const refProfile = activeProfiles.find(p => p.id === refId) ?? null;
  const amtProfile = activeProfiles.find(p => p.id === amtId) ?? null;

  const filteredRef = useMemo(() => activeProfiles.filter(p => p.name.toLowerCase().includes(refSearch.toLowerCase())), [activeProfiles, refSearch]);
  const filteredAmt = useMemo(() => activeProfiles.filter(p => p.name.toLowerCase().includes(amtSearch.toLowerCase())), [activeProfiles, amtSearch]);

  const refCols = refProfile?.currentSchema?.columns ?? [];
  const amtCols = amtProfile?.currentSchema?.columns ?? [];

  const setMapping = (side: 'reference' | 'amount', field: MappedField, val: string) =>
    setMappings(m => ({ ...m, [side]: { ...m[side], [field]: val } }));

  const mappingErrors = useMemo(() => REQUIRED_FIELDS.filter(f => !mappings.reference[f] || !mappings.amount[f]), [mappings]);

  const canNext = (s: number) => {
    if (s === 1) return !!refId && !!amtId && refId !== amtId;
    if (s === 3) return mappingErrors.length === 0;
    return true;
  };

  const handleNext = () => {
    if (step === 1) setMappings(initMappings());
    setStep(s => s + 1);
  };

  const [submitting, setSubmitting] = useState(false);
  const handleLaunch = () => {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      toast.success(`Run "${runName}" submitted`);
      navigate('/runs');
    }, 1500);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell title="New Reconciliation Run"
          guideKey="new_run" description="Configure sources, map columns, and launch a run" onMobileMenuOpen={onMobileMenuOpen}>
          <div className="max-w-5xl mx-auto">
            <StepBar current={step} />

            {/* ── Step 1: Select Sources ── */}
            {step === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Reference source */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-bold">A</span>
                      Reference Source
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">The authoritative / ledger side</p>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input placeholder="Filter profiles…" className="pl-8 h-7 text-xs" value={refSearch} onChange={e => setRefSearch(e.target.value)} />
                    </div>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {filteredRef.map(p => <SourceCard key={p.id} profile={p} selected={p.id === refId} onSelect={() => setRefId(p.id)} />)}
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 text-[11px] w-full border border-dashed border-border" onClick={() => setNewProfileFor('ref')}>
                      <Plus className="w-3 h-3 mr-1" />New Profile
                    </Button>
                    <Separator />
                    <p className="text-[10px] font-medium text-muted-foreground uppercase">Preview</p>
                    <SourcePreview profile={refProfile} />
                  </CardContent>
                </Card>

                {/* Amount source */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-[10px] font-bold">B</span>
                      Amount / Transaction Source
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">The transaction / payment side</p>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input placeholder="Filter profiles…" className="pl-8 h-7 text-xs" value={amtSearch} onChange={e => setAmtSearch(e.target.value)} />
                    </div>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {filteredAmt.map(p => <SourceCard key={p.id} profile={p} selected={p.id === amtId} onSelect={() => setAmtId(p.id)} />)}
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 text-[11px] w-full border border-dashed border-border" onClick={() => setNewProfileFor('amt')}>
                      <Plus className="w-3 h-3 mr-1" />New Profile
                    </Button>
                    <Separator />
                    <p className="text-[10px] font-medium text-muted-foreground uppercase">Preview</p>
                    <SourcePreview profile={amtProfile} />
                  </CardContent>
                </Card>

                {refId && amtId && refId === amtId && (
                  <div className="lg:col-span-2 flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                    <p className="text-xs text-destructive">Reference and Amount sources must be different profiles</p>
                  </div>
                )}
              </div>
            )}

            {/* ── Step 2: Source Parameters ── */}
            {step === 2 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <SourceParamsPanel label="A — Reference" profile={refProfile} whereClause={refWhereClause} onWhereChange={setRefWhereClause} dateFrom={dateFrom} dateTo={dateTo} onDateFromChange={setDateFrom} onDateToChange={setDateTo} file={refFile} onFile={setRefFile} />
                <SourceParamsPanel label="B — Amount" profile={amtProfile} whereClause={amtWhereClause} onWhereChange={setAmtWhereClause} dateFrom={dateFrom} dateTo={dateTo} onDateFromChange={setDateFrom} onDateToChange={setDateTo} file={amtFile} onFile={setAmtFile} />
              </div>
            )}

            {/* ── Step 3: Column Mapping ── */}
            {step === 3 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Column Mapping</CardTitle>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded bg-primary/20 flex items-center justify-center text-[9px] font-bold text-primary">A</span>
                      <span className="font-medium truncate">{refProfile?.name}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded bg-secondary flex items-center justify-center text-[9px] font-bold text-secondary-foreground">B</span>
                      <span className="font-medium truncate">{amtProfile?.name}</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Auto-suggest banner */}
                  <div className="flex items-center justify-between p-2.5 bg-primary/5 border border-primary/20 rounded-lg mb-4">
                    <div className="flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                      <p className="text-xs text-foreground">Auto-mapped {Object.values(mappings.reference).filter(Boolean).length} columns based on name similarity</p>
                    </div>
                    <Button variant="ghost" size="sm" className="h-6 text-[11px] text-primary" onClick={() => setMappings(initMappings())}>
                      <RefreshCw className="w-3 h-3 mr-1" />Re-map
                    </Button>
                  </div>

                  {/* Header */}
                  <div className="grid grid-cols-[140px_1fr_24px_1fr] gap-2 px-2.5 mb-2">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Target Field</p>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Reference (A)</p>
                    <div />
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Amount (B)</p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[10px] text-muted-foreground font-medium px-2.5 pb-1">Required Fields</p>
                    {REQUIRED_FIELDS.map(f => (
                      <MappingRow key={f} field={f} required refCols={refCols} amtCols={amtCols}
                        refValue={mappings.reference[f]} amtValue={mappings.amount[f]}
                        onRefChange={v => setMapping('reference', f, v)} onAmtChange={v => setMapping('amount', f, v)} />
                    ))}
                    <Separator className="my-2" />
                    <p className="text-[10px] text-muted-foreground font-medium px-2.5 pb-1">Optional Fields</p>
                    {OPTIONAL_FIELDS.map(f => (
                      <MappingRow key={f} field={f} required={false} refCols={refCols} amtCols={amtCols}
                        refValue={mappings.reference[f]} amtValue={mappings.amount[f]}
                        onRefChange={v => setMapping('reference', f, v)} onAmtChange={v => setMapping('amount', f, v)} />
                    ))}
                  </div>

                  {mappingErrors.length > 0 && (
                    <div className="flex items-center gap-2 mt-4 p-2.5 bg-destructive/10 border border-destructive/20 rounded-lg">
                      <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
                      <p className="text-xs text-destructive">Required fields not mapped: {mappingErrors.map(f => f.replace('_', ' ')).join(', ')}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* ── Step 4: Run Config ── */}
            {step === 4 && (
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-sm">Run Configuration</CardTitle></CardHeader>
                <CardContent className="space-y-4 max-w-xl">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Run Name <span className="text-destructive">*</span></Label>
                    <Input value={runName} onChange={e => setRunName(e.target.value)} className="h-8 text-xs font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Description</Label>
                    <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional notes about this run…" rows={2} className="text-xs resize-none" />
                  </div>
                  <Separator />
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Matching Strategy</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['exact', 'fuzzy', 'tolerance'] as const).map(s => (
                        <button key={s} type="button" onClick={() => setStrategy(s)}
                          className={cn('p-3 rounded-xl border text-left transition-all', strategy === s ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/20')}>
                          <p className={cn('text-xs font-medium capitalize', strategy === s ? 'text-primary' : 'text-foreground')}>{s}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {s === 'exact' ? 'Perfect match required' : s === 'fuzzy' ? 'Partial text matching' : 'Amount within tolerance'}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                  {strategy === 'tolerance' && (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Amount Tolerance (%)</Label>
                      <Input type="number" value={tolerance} onChange={e => setTolerance(e.target.value)} step="0.001" min="0" max="100" className="h-8 text-xs w-40" />
                      <p className="text-[11px] text-muted-foreground">Transactions within ±{tolerance}% will be considered matched</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* ── Step 5: Review ── */}
            {step === 5 && (
              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" />Run Summary</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide mb-2">Run Details</p>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { l: 'Run Name', v: runName },
                          { l: 'Strategy', v: strategy + (strategy === 'tolerance' ? ` (±${tolerance}%)` : '') },
                        ].map(({ l, v }) => (
                          <div key={l} className="flex gap-2">
                            <span className="text-xs text-muted-foreground w-28 shrink-0">{l}</span>
                            <span className="text-xs font-medium text-foreground capitalize">{v}</span>
                          </div>
                        ))}
                        {description && <div className="col-span-2 flex gap-2"><span className="text-xs text-muted-foreground w-28 shrink-0">Description</span><span className="text-xs text-foreground">{description}</span></div>}
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { label: 'A — Reference Source', profile: refProfile },
                        { label: 'B — Amount Source', profile: amtProfile },
                      ].map(({ label, profile }) => {
                        if (!profile) return null;
                        const meta = TYPE_META[profile.type];
                        const Icon = meta.icon;
                        return (
                          <div key={label}>
                            <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide mb-2">{label}</p>
                            <div className="flex items-center gap-2 p-2.5 bg-muted/30 rounded-lg">
                              <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', meta.bg)}>
                                <Icon className={cn('w-3.5 h-3.5', meta.color)} />
                              </div>
                              <div>
                                <p className="text-xs font-medium text-foreground">{profile.name}</p>
                                <p className="text-[11px] text-muted-foreground">{profile.lastRowCount?.toLocaleString() ?? '—'} rows · {profile.type}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <Separator />

                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide mb-2">Column Mappings</p>
                      <div className="grid grid-cols-1 gap-1">
                        {[...REQUIRED_FIELDS, ...OPTIONAL_FIELDS].filter(f => mappings.reference[f] || mappings.amount[f]).map(f => (
                          <div key={f} className="flex items-center gap-2 text-[11px]">
                            <span className="text-muted-foreground w-24 capitalize">{f.replace('_', ' ')}</span>
                            <span className="font-mono text-foreground">{mappings.reference[f] || '—'}</span>
                            <ArrowRight className="w-3 h-3 text-muted-foreground" />
                            <span className="font-mono text-foreground">{mappings.amount[f] || '—'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex items-center gap-2 p-3 bg-emerald-400/10 border border-emerald-400/30 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <p className="text-xs text-foreground">Configuration validated — ready to launch</p>
                </div>
              </div>
            )}

            {/* ── Navigation ── */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              <Button variant="ghost" size="sm" className="h-8 text-xs" disabled={step === 1} onClick={() => setStep(s => s - 1)}>
                <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />Back
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Step {step} of {STEPS.length}</span>
                {step < 5 ? (
                  <Button size="sm" className="h-8 text-xs" disabled={!canNext(step)} onClick={handleNext}>
                    Continue<ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                ) : (
                  <Button size="sm" className="h-8 text-xs bg-emerald-500 hover:bg-emerald-600 text-white" onClick={handleLaunch} disabled={submitting}>
                    {submitting ? <><RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />Launching…</> : <><Play className="w-3.5 h-3.5 mr-1.5" />Launch Run</>}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* New Profile dialog — shared for both Reference and Amount slots */}
          <NewProfileDialog
            open={newProfileFor !== null}
            onClose={() => setNewProfileFor(null)}
            onCreated={handleProfileCreated}
          />

          {/* No-workflow guard modal */}
          <NoWorkflowModal
            open={noWorkflowModal}
            onDismiss={() => setNoWorkflowModal(false)}
          />
        </PageShell>
      )}
    </AppLayout>
  );
}

// ─── Source params panel ──────────────────────────────────────────────────────

function SourceParamsPanel({
  label, profile,
  whereClause, onWhereChange,
  dateFrom, dateTo, onDateFromChange, onDateToChange,
  file, onFile,
}: {
  label: string; profile: SourceProfile | null;
  whereClause: string; onWhereChange: (v: string) => void;
  dateFrom: string; dateTo: string;
  onDateFromChange: (v: string) => void; onDateToChange: (v: string) => void;
  file: string; onFile: (v: string) => void;
}) {
  if (!profile) return null;
  const meta = TYPE_META[profile.type];
  const Icon = meta.icon;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <div className={cn('w-6 h-6 rounded-md flex items-center justify-center', meta.bg)}>
            <Icon className={cn('w-3.5 h-3.5', meta.color)} />
          </div>
          {label} — {profile.name}
        </CardTitle>
        <p className="text-[11px] text-muted-foreground">{profile.description}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Database: SQL editor */}
        {profile.type === 'database' && (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Base Query</Label>
            <pre className="bg-muted/30 rounded-lg p-3 text-[11px] font-mono text-muted-foreground overflow-x-auto">
              {(profile.config as DatabaseConfig).query}
            </pre>
            <Label className="text-xs font-medium flex items-center gap-1">
              WHERE Clause Override
              <Info className="w-3 h-3 text-muted-foreground" />
            </Label>
            <Textarea
              value={whereClause}
              onChange={e => onWhereChange(e.target.value)}
              placeholder="AND currency = 'USD'\nAND amount > 1000"
              rows={3}
              className="text-xs font-mono resize-none"
            />
            <p className="text-[11px] text-muted-foreground">Appended to the base WHERE clause. Leave empty to use base query as-is.</p>
          </div>
        )}

        {/* SFTP / S3: date range + file preview */}
        {(profile.type === 'sftp' || profile.type === 'ftp' || profile.type === 's3') && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Date From</Label>
                <Input type="date" value={dateFrom} onChange={e => onDateFromChange(e.target.value)} className="h-8 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Date To</Label>
                <Input type="date" value={dateTo} onChange={e => onDateToChange(e.target.value)} className="h-8 text-xs" />
              </div>
            </div>
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-[10px] text-muted-foreground mb-1.5">Matching Files Preview</p>
              <div className="space-y-1">
                {['gl_ledger_2025-05-22.csv', 'gl_ledger_2025-05-21.csv', 'gl_ledger_2025-05-20.csv'].slice(0, dateTo ? 3 : 1).map(f => (
                  <div key={f} className="flex items-center gap-2 text-[11px] font-mono text-foreground">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* API: date overrides */}
        {profile.type === 'api' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Created After</Label>
                <Input type="date" value={dateFrom} onChange={e => onDateFromChange(e.target.value)} className="h-8 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Created Before</Label>
                <Input type="date" value={dateTo} onChange={e => onDateToChange(e.target.value)} className="h-8 text-xs" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Override Page Limit</Label>
              <Input type="number" placeholder="100" className="h-8 text-xs" />
            </div>
            <div className="p-3 bg-muted/30 rounded-lg text-[11px] text-muted-foreground font-mono">
              GET {(profile.config as ApiConfig).baseUrl}?created_after={dateFrom || '2025-05-01'}&limit=100
            </div>
          </div>
        )}

        {/* File Upload: drag-drop */}
        {profile.type === 'file_upload' && (
          <FileDropZone label="Drop file here" onFile={onFile} />
        )}
      </CardContent>
    </Card>
  );
}
