import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
  Server, Globe, Database, Cloud, Upload, Plus, Trash2, Eye, EyeOff, ChevronDown,
} from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import type {
  SourceProfile, SourceType, SourceConfig, SftpConfig, ApiConfig, DatabaseConfig, S3Config, FileUploadConfig,
} from '@/types/types';

const SOURCE_TYPES: { value: SourceType; label: string; icon: React.ComponentType<{ className?: string }>; color: string }[] = [
  { value: 'sftp',        label: 'SFTP / FTP',    icon: Server,   color: 'text-blue-400' },
  { value: 'api',         label: 'REST API',       icon: Globe,    color: 'text-purple-400' },
  { value: 'database',    label: 'Database',       icon: Database, color: 'text-emerald-400' },
  { value: 's3',          label: 'AWS S3',         icon: Cloud,    color: 'text-amber-400' },
  { value: 'file_upload', label: 'File Upload',    icon: Upload,   color: 'text-pink-400' },
];

const defaultSftp: SftpConfig = { host: '', port: 22, username: '', authMethod: 'password', password: '', remotePath: '/', filePattern: '*.csv', encoding: 'UTF-8', delimiter: ',' };
const defaultApi: ApiConfig = { baseUrl: '', authType: 'none', headers: [], paginationType: 'none', responsePath: '$.data[*]', rateLimit: 100 };
const defaultDb: DatabaseConfig = { useConnectionString: false, host: '', port: 5432, database: '', username: '', password: '', driver: 'postgresql', query: 'SELECT *\nFROM your_table\nWHERE created_at >= :start_date\n  AND created_at < :end_date', queryParams: [{ key: 'start_date', value: '' }, { key: 'end_date', value: '' }], timeoutSeconds: 30 };
const defaultS3: S3Config = { bucket: '', region: 'us-east-1', prefix: '', filePattern: '*.csv', authMethod: 'credentials', encoding: 'UTF-8', delimiter: ',' };
const defaultFileUpload: FileUploadConfig = { delimiter: ',', encoding: 'UTF-8', headerRowIndex: 0 };

function defaultConfig(type: SourceType) {
  if (type === 'sftp' || type === 'ftp') return defaultSftp;
  if (type === 'api') return defaultApi;
  if (type === 'database') return defaultDb;
  if (type === 's3') return defaultS3;
  return defaultFileUpload;
}

interface Props {
  open: boolean;
  profile: SourceProfile | null;
  onClose: () => void;
  onSave: (profile: SourceProfile) => void;
}

// ─── Helper: field row ────────────────────────────────────────────────────────

function Field({ label, required, children, hint }: { label: string; required?: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-foreground">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder ?? '••••••••'} className="pr-9 h-8 text-xs" />
      <button type="button" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShow(s => !s)}>
        {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

// ─── SFTP config ──────────────────────────────────────────────────────────────

function SftpForm({ cfg, onChange }: { cfg: SftpConfig; onChange: (c: SftpConfig) => void }) {
  const set = <K extends keyof SftpConfig>(k: K, v: SftpConfig[K]) => onChange({ ...cfg, [k]: v });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <Field label="Host" required><Input value={cfg.host} onChange={e => set('host', e.target.value)} placeholder="sftp.example.com" className="h-8 text-xs" /></Field>
        </div>
        <Field label="Port"><Input type="number" value={cfg.port} onChange={e => set('port', Number(e.target.value))} className="h-8 text-xs" /></Field>
      </div>
      <Field label="Username" required><Input value={cfg.username} onChange={e => set('username', e.target.value)} placeholder="svc_recon" className="h-8 text-xs" /></Field>
      <Field label="Authentication Method">
        <Select value={cfg.authMethod} onValueChange={v => set('authMethod', v as SftpConfig['authMethod'])}>
          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="password">Password</SelectItem>
            <SelectItem value="ssh_key">SSH Private Key</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      {cfg.authMethod === 'password'
        ? <Field label="Password"><PasswordInput value={cfg.password ?? ''} onChange={v => set('password', v)} /></Field>
        : <Field label="SSH Private Key" hint="Paste PEM-encoded private key"><Textarea value={cfg.sshKey ?? ''} onChange={e => set('sshKey', e.target.value)} rows={4} placeholder="-----BEGIN RSA PRIVATE KEY-----" className="text-xs font-mono" /></Field>}
      <Separator />
      <Field label="Remote Path" required hint="Directory on the remote server"><Input value={cfg.remotePath} onChange={e => set('remotePath', e.target.value)} placeholder="/exports/ledger/" className="h-8 text-xs font-mono" /></Field>
      <Field label="File Pattern" hint="Glob pattern to match files"><Input value={cfg.filePattern} onChange={e => set('filePattern', e.target.value)} placeholder="ledger_*.csv" className="h-8 text-xs font-mono" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Encoding">
          <Select value={cfg.encoding} onValueChange={v => set('encoding', v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['UTF-8', 'ISO-8859-1', 'UTF-16', 'ASCII'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Delimiter">
          <Select value={cfg.delimiter} onValueChange={v => set('delimiter', v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma (,)</SelectItem>
              <SelectItem value="|">Pipe (|)</SelectItem>
              <SelectItem value="\t">Tab (\t)</SelectItem>
              <SelectItem value=";">Semicolon (;)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
    </div>
  );
}

// ─── API config ───────────────────────────────────────────────────────────────

function ApiForm({ cfg, onChange }: { cfg: ApiConfig; onChange: (c: ApiConfig) => void }) {
  const set = <K extends keyof ApiConfig>(k: K, v: ApiConfig[K]) => onChange({ ...cfg, [k]: v });
  return (
    <div className="space-y-3">
      <Field label="Base URL" required><Input value={cfg.baseUrl} onChange={e => set('baseUrl', e.target.value)} placeholder="https://api.example.com/v2" className="h-8 text-xs font-mono" /></Field>
      <Field label="Authentication">
        <Select value={cfg.authType} onValueChange={v => set('authType', v as ApiConfig['authType'])}>
          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No Authentication</SelectItem>
            <SelectItem value="api_key">API Key</SelectItem>
            <SelectItem value="bearer">Bearer Token</SelectItem>
            <SelectItem value="oauth2">OAuth 2.0</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      {cfg.authType === 'api_key' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Header Name"><Input value={cfg.apiKeyHeader ?? ''} onChange={e => set('apiKeyHeader', e.target.value)} placeholder="X-API-Key" className="h-8 text-xs" /></Field>
          <Field label="API Key Value"><PasswordInput value={cfg.apiKeyValue ?? ''} onChange={v => set('apiKeyValue', v)} /></Field>
        </div>
      )}
      {cfg.authType === 'bearer' && (
        <Field label="Bearer Token"><PasswordInput value={cfg.bearerToken ?? ''} onChange={v => set('bearerToken', v)} placeholder="eyJhbGci..." /></Field>
      )}
      {cfg.authType === 'oauth2' && (
        <div className="space-y-3">
          <Field label="Token URL"><Input value={cfg.oauthTokenUrl ?? ''} onChange={e => set('oauthTokenUrl', e.target.value)} placeholder="https://auth.example.com/token" className="h-8 text-xs font-mono" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Client ID"><Input value={cfg.oauthClientId ?? ''} onChange={e => set('oauthClientId', e.target.value)} className="h-8 text-xs" /></Field>
            <Field label="Client Secret"><PasswordInput value={cfg.oauthClientSecret ?? ''} onChange={v => set('oauthClientSecret', v)} /></Field>
          </div>
        </div>
      )}
      <Separator />
      {/* Custom headers */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label className="text-xs font-medium">Custom Headers</Label>
          <Button variant="ghost" size="sm" className="h-6 text-[11px]" onClick={() => set('headers', [...cfg.headers, { key: '', value: '' }])}>
            <Plus className="w-3 h-3 mr-1" />Add Header
          </Button>
        </div>
        {cfg.headers.map((h, i) => (
          <div key={i} className="flex gap-2 mb-1.5">
            <Input value={h.key} onChange={e => set('headers', cfg.headers.map((x, j) => j === i ? { ...x, key: e.target.value } : x))} placeholder="Header-Name" className="h-7 text-xs" />
            <Input value={h.value} onChange={e => set('headers', cfg.headers.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} placeholder="value" className="h-7 text-xs" />
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive shrink-0" onClick={() => set('headers', cfg.headers.filter((_, j) => j !== i))}><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}
      </div>
      <Separator />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Pagination Type">
          <Select value={cfg.paginationType} onValueChange={v => set('paginationType', v as ApiConfig['paginationType'])}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="page">Page-based</SelectItem>
              <SelectItem value="cursor">Cursor-based</SelectItem>
              <SelectItem value="offset">Offset-based</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Rate Limit (req/min)"><Input type="number" value={cfg.rateLimit} onChange={e => set('rateLimit', Number(e.target.value))} className="h-8 text-xs" /></Field>
      </div>
      {cfg.paginationType !== 'none' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Page Param"><Input value={cfg.paginationPageParam ?? ''} onChange={e => set('paginationPageParam', e.target.value)} placeholder="page / starting_after" className="h-8 text-xs" /></Field>
          <Field label="Size Param"><Input value={cfg.paginationSizeParam ?? ''} onChange={e => set('paginationSizeParam', e.target.value)} placeholder="limit / per_page" className="h-8 text-xs" /></Field>
        </div>
      )}
      <Field label="Response Path (JSONPath)" hint="Path to the records array in the response"><Input value={cfg.responsePath} onChange={e => set('responsePath', e.target.value)} placeholder="$.data[*]" className="h-8 text-xs font-mono" /></Field>
    </div>
  );
}

// ─── Database config ──────────────────────────────────────────────────────────

function DatabaseForm({ cfg, onChange }: { cfg: DatabaseConfig; onChange: (c: DatabaseConfig) => void }) {
  const set = <K extends keyof DatabaseConfig>(k: K, v: DatabaseConfig[K]) => onChange({ ...cfg, [k]: v });
  return (
    <div className="space-y-3">
      <Field label="Driver">
        <Select value={cfg.driver} onValueChange={v => set('driver', v as DatabaseConfig['driver'])}>
          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="postgresql">PostgreSQL</SelectItem>
            <SelectItem value="mysql">MySQL</SelectItem>
            <SelectItem value="mssql">SQL Server</SelectItem>
            <SelectItem value="oracle">Oracle</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <div className="flex items-center gap-2">
        <Switch checked={cfg.useConnectionString} onCheckedChange={v => set('useConnectionString', v)} id="conn-str" />
        <Label htmlFor="conn-str" className="text-xs">Use connection string</Label>
      </div>
      {cfg.useConnectionString ? (
        <Field label="Connection String" required hint="Credentials are encrypted at rest">
          <PasswordInput value={cfg.connectionString ?? ''} onChange={v => set('connectionString', v)} placeholder="postgresql://user:pass@host:5432/dbname" />
        </Field>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Field label="Host" required><Input value={cfg.host ?? ''} onChange={e => set('host', e.target.value)} placeholder="db.example.internal" className="h-8 text-xs" /></Field>
            </div>
            <Field label="Port"><Input type="number" value={cfg.port ?? 5432} onChange={e => set('port', Number(e.target.value))} className="h-8 text-xs" /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <Field label="Database"><Input value={cfg.database ?? ''} onChange={e => set('database', e.target.value)} placeholder="mydb" className="h-8 text-xs" /></Field>
            </div>
            <Field label="Username"><Input value={cfg.username ?? ''} onChange={e => set('username', e.target.value)} placeholder="recon_ro" className="h-8 text-xs" /></Field>
            <Field label="Password"><PasswordInput value={cfg.password ?? ''} onChange={v => set('password', v)} /></Field>
          </div>
        </div>
      )}
      <Separator />
      <Field label="SQL Query" required hint="Use :param syntax for injectable parameters">
        <Textarea
          value={cfg.query}
          onChange={e => set('query', e.target.value)}
          rows={7}
          className="text-xs font-mono resize-none"
          placeholder="SELECT *&#10;FROM transactions&#10;WHERE created_at >= :start_date"
        />
      </Field>
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label className="text-xs font-medium">Query Parameters</Label>
          <Button variant="ghost" size="sm" className="h-6 text-[11px]" onClick={() => set('queryParams', [...cfg.queryParams, { key: '', value: '' }])}>
            <Plus className="w-3 h-3 mr-1" />Add Param
          </Button>
        </div>
        {cfg.queryParams.map((p, i) => (
          <div key={i} className="flex gap-2 mb-1.5">
            <Input value={p.key} onChange={e => set('queryParams', cfg.queryParams.map((x, j) => j === i ? { ...x, key: e.target.value } : x))} placeholder=":param_name" className="h-7 text-xs font-mono" />
            <Input value={p.value} onChange={e => set('queryParams', cfg.queryParams.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} placeholder="default value" className="h-7 text-xs" />
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive shrink-0" onClick={() => set('queryParams', cfg.queryParams.filter((_, j) => j !== i))}><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}
      </div>
      <Field label="Query Timeout (seconds)"><Input type="number" value={cfg.timeoutSeconds} onChange={e => set('timeoutSeconds', Number(e.target.value))} className="h-8 text-xs" /></Field>
    </div>
  );
}

// ─── S3 config ────────────────────────────────────────────────────────────────

function S3Form({ cfg, onChange }: { cfg: S3Config; onChange: (c: S3Config) => void }) {
  const set = <K extends keyof S3Config>(k: K, v: S3Config[K]) => onChange({ ...cfg, [k]: v });
  const regions = ['us-east-1','us-east-2','us-west-1','us-west-2','eu-west-1','eu-west-2','eu-central-1','ap-southeast-1','ap-southeast-2','ap-northeast-1'];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bucket" required><Input value={cfg.bucket} onChange={e => set('bucket', e.target.value)} placeholder="my-recon-bucket" className="h-8 text-xs font-mono" /></Field>
        <Field label="Region">
          <Select value={cfg.region} onValueChange={v => set('region', v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{regions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prefix / Path" hint="Optional folder prefix"><Input value={cfg.prefix} onChange={e => set('prefix', e.target.value)} placeholder="daily-exports/" className="h-8 text-xs font-mono" /></Field>
        <Field label="File Pattern"><Input value={cfg.filePattern} onChange={e => set('filePattern', e.target.value)} placeholder="ledger_*.csv" className="h-8 text-xs font-mono" /></Field>
      </div>
      <Separator />
      <Field label="Authentication Method">
        <Select value={cfg.authMethod} onValueChange={v => set('authMethod', v as S3Config['authMethod'])}>
          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="credentials">Access Key / Secret</SelectItem>
            <SelectItem value="role_arn">IAM Role ARN</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      {cfg.authMethod === 'credentials' ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Access Key ID"><Input value={cfg.accessKeyId ?? ''} onChange={e => set('accessKeyId', e.target.value)} placeholder="AKIAIOSFODNN7EXAMPLE" className="h-8 text-xs font-mono" /></Field>
          <Field label="Secret Access Key"><PasswordInput value={cfg.secretAccessKey ?? ''} onChange={v => set('secretAccessKey', v)} /></Field>
        </div>
      ) : (
        <Field label="Role ARN" hint="IAM role with S3 read permissions"><Input value={cfg.roleArn ?? ''} onChange={e => set('roleArn', e.target.value)} placeholder="arn:aws:iam::123456789012:role/ReconS3Read" className="h-8 text-xs font-mono" /></Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Encoding">
          <Select value={cfg.encoding} onValueChange={v => set('encoding', v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{['UTF-8','ISO-8859-1','ASCII'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="Delimiter">
          <Select value={cfg.delimiter} onValueChange={v => set('delimiter', v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma (,)</SelectItem>
              <SelectItem value="|">Pipe (|)</SelectItem>
              <SelectItem value="\t">Tab (\t)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
    </div>
  );
}

// ─── File Upload config ───────────────────────────────────────────────────────

function FileUploadForm({ cfg, onChange }: { cfg: FileUploadConfig; onChange: (c: FileUploadConfig) => void }) {
  const set = <K extends keyof FileUploadConfig>(k: K, v: FileUploadConfig[K]) => onChange({ ...cfg, [k]: v });
  return (
    <div className="space-y-3">
      <div className="p-3 bg-muted/30 rounded-lg text-xs text-muted-foreground border border-border">
        File Upload sources accept CSV, XLSX, or JSON files dropped during run creation. Configure parsing defaults here.
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Delimiter">
          <Select value={cfg.delimiter} onValueChange={v => set('delimiter', v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma (,)</SelectItem>
              <SelectItem value="|">Pipe (|)</SelectItem>
              <SelectItem value="\t">Tab (\t)</SelectItem>
              <SelectItem value=";">Semicolon (;)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Encoding">
          <Select value={cfg.encoding} onValueChange={v => set('encoding', v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{['UTF-8','ISO-8859-1','ASCII'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Header Row Index" hint="0 = first row is the header">
        <Input type="number" value={cfg.headerRowIndex} onChange={e => set('headerRowIndex', Number(e.target.value))} className="h-8 text-xs" min={0} />
      </Field>
    </div>
  );
}

// ─── Main drawer ──────────────────────────────────────────────────────────────

export function SourceProfileDrawer({ open, profile, onClose, onSave }: Props) {
  const isEdit = !!profile;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<SourceType>('sftp');
  const [active, setActive] = useState(true);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [config, setConfig] = useState<SourceConfig>(() => defaultConfig('sftp'));

  useEffect(() => {
    if (open) {
      if (profile) {
        setName(profile.name);
        setDescription(profile.description);
        setType(profile.type);
        setActive(profile.active);
        setTags(profile.tags);
        setConfig(profile.config);
      } else {
        setName('');
        setDescription('');
        setType('sftp');
        setActive(true);
        setTags([]);
        setTagInput('');
        setConfig(defaultConfig('sftp'));
      }
    }
  }, [open, profile]);

  const handleTypeChange = (t: SourceType) => {
    setType(t);
    setConfig(defaultConfig(t));
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags(ts => [...ts, t]);
    setTagInput('');
  };

  const handleSubmit = () => {
    if (!name.trim()) { toast.error('Profile name is required'); return; }
    const now = new Date().toISOString();
    const saved: SourceProfile = {
      id: profile?.id ?? `sp-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      type,
      tags,
      owner: 'Alice Chen',
      active,
      config: config as SourceProfile['config'],
      createdAt: profile?.createdAt ?? now,
      updatedAt: now,
      healthStatus: 'untested',
      lastTestedAt: profile?.lastTestedAt,
      lastTestSuccess: profile?.lastTestSuccess,
      lastTestLatencyMs: profile?.lastTestLatencyMs,
      lastProfiledAt: profile?.lastProfiledAt,
      lastRowCount: profile?.lastRowCount,
      errorRate: profile?.errorRate,
      rowCountHistory: profile?.rowCountHistory,
      currentSchema: profile?.currentSchema,
      drift: profile?.drift,
      profileHistory: profile?.profileHistory ?? [],
      mappingTemplates: profile?.mappingTemplates ?? [],
    };
    onSave(saved);
  };

  return (
    <Sheet open={open} onOpenChange={o => !o && onClose()}>
      <SheetContent side="right" className="w-full md:max-w-xl p-0 flex flex-col overflow-hidden max-w-[calc(100%-2rem)]">
        <SheetHeader className="px-5 py-4 border-b border-border shrink-0">
          <SheetTitle className="text-sm font-semibold">{isEdit ? 'Edit Source Profile' : 'New Source Profile'}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Basic info */}
          <div className="space-y-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Profile Details</p>
            <Field label="Profile Name" required>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. GL Ledger — Production SFTP" className="h-8 text-xs" />
            </Field>
            <Field label="Description">
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief description of data source and schedule…" rows={2} className="text-xs resize-none" />
            </Field>
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Active</Label>
              <Switch checked={active} onCheckedChange={setActive} />
            </div>
          </div>

          <Separator />

          {/* Source type selector */}
          <div className="space-y-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Source Type</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SOURCE_TYPES.map(st => {
                const Icon = st.icon;
                const selected = type === st.value;
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => handleTypeChange(st.value)}
                    className={cn(
                      'flex items-center gap-2 p-2.5 rounded-lg border text-left transition-all text-xs',
                      selected
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border hover:border-border/80 hover:bg-muted/30 text-muted-foreground'
                    )}
                  >
                    <Icon className={cn('w-4 h-4 shrink-0', selected ? st.color : 'text-muted-foreground')} />
                    <span className="font-medium">{st.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Type-specific config */}
          <Collapsible defaultOpen>
            <CollapsibleTrigger className="flex items-center justify-between w-full group">
              <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Connection Configuration</p>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground group-data-[state=open]:rotate-180 transition-transform" />
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">
              {(type === 'sftp' || type === 'ftp') && (
                <SftpForm cfg={config as SftpConfig} onChange={c => setConfig(c)} />
              )}
              {type === 'api' && (
                <ApiForm cfg={config as ApiConfig} onChange={c => setConfig(c)} />
              )}
              {type === 'database' && (
                <DatabaseForm cfg={config as DatabaseConfig} onChange={c => setConfig(c)} />
              )}
              {type === 's3' && (
                <S3Form cfg={config as S3Config} onChange={c => setConfig(c)} />
              )}
              {type === 'file_upload' && (
                <FileUploadForm cfg={config as FileUploadConfig} onChange={c => setConfig(c)} />
              )}
            </CollapsibleContent>
          </Collapsible>

          <Separator />

          {/* Tags */}
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Tags</p>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
                placeholder="Add tag and press Enter"
                className="h-8 text-xs flex-1"
              />
              <Button variant="secondary" size="sm" className="h-8 text-xs" onClick={addTag}>Add</Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="text-[11px] gap-1">
                    {tag}
                    <button type="button" className="hover:text-destructive" onClick={() => setTags(ts => ts.filter(t => t !== tag))}>×</button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        <SheetFooter className="px-5 py-4 border-t border-border shrink-0 flex-row gap-2 justify-end">
          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={onClose}>Cancel</Button>
          <Button size="sm" className="h-8 text-xs" onClick={handleSubmit}>
            {isEdit ? 'Save Changes' : 'Create Profile'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
