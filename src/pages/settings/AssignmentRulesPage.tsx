import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import {
  Plus, GripVertical, Edit, Trash2, Play, ChevronDown,
  CheckCircle2, XCircle, Zap, ArrowUpDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { mockAssignmentRules as initialRules, mockTeams, mockTeamMembers } from '@/lib/mock-exceptions';
import type {
  AssignmentRule, AssignmentCondition, AssignmentMethod,
  ExceptionCategory, ExceptionPriority,
} from '@/types/types';

// ─── Config ───────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<ExceptionCategory, string> = {
  amount_mismatch: 'Amount Mismatch', missing_entry: 'Missing Entry',
  duplicate: 'Duplicate',            timing: 'Timing',
  fx_rate: 'FX Rate',                counterparty: 'Counterparty',
};

const CONDITION_FIELDS: { value: AssignmentCondition['field']; label: string }[] = [
  { value: 'category',    label: 'Category' },
  { value: 'priority',    label: 'Priority' },
  { value: 'currency',    label: 'Currency' },
  { value: 'amount_min',  label: 'Amount (min)' },
  { value: 'amount_max',  label: 'Amount (max)' },
  { value: 'counterparty',label: 'Counterparty' },
];

const CONDITION_OPERATORS: { value: AssignmentCondition['operator']; label: string }[] = [
  { value: 'equals',       label: '=' },
  { value: 'not_equals',   label: '≠' },
  { value: 'greater_than', label: '>' },
  { value: 'less_than',    label: '<' },
  { value: 'contains',     label: 'contains' },
];

const ASSIGNMENT_METHODS: { value: AssignmentMethod; label: string; description: string }[] = [
  { value: 'specific_user', label: 'Specific User',  description: 'Always assign to a single named analyst' },
  { value: 'specific_team', label: 'Specific Team',  description: 'Route to a team for internal distribution' },
  { value: 'round_robin',   label: 'Round Robin',    description: 'Rotate sequentially through team members' },
  { value: 'load_balanced', label: 'Load Balanced',  description: 'Assign to member with least current load' },
];

const CATEGORY_VALUES = Object.keys(CATEGORY_LABELS) as ExceptionCategory[];
const PRIORITY_VALUES: ExceptionPriority[] = ['critical', 'high', 'medium', 'low'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'CAD', 'HKD'];

function getConditionValueOptions(field: AssignmentCondition['field']) {
  if (field === 'category') return CATEGORY_VALUES.map(v => ({ value: v, label: CATEGORY_LABELS[v] }));
  if (field === 'priority') return PRIORITY_VALUES.map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));
  if (field === 'currency') return CURRENCIES.map(v => ({ value: v, label: v }));
  return null;
}

// ─── Rule card ────────────────────────────────────────────────────────────────

interface RuleCardProps {
  rule: AssignmentRule;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: (active: boolean) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
}

function RuleCard({ rule, index, onEdit, onDelete, onToggle, onMoveUp, onMoveDown, isFirst, isLast }: RuleCardProps) {
  const methodConfig = ASSIGNMENT_METHODS.find(m => m.value === rule.assignmentMethod);
  return (
    <div className={cn(
      'flex gap-3 rounded-lg border p-4 transition-colors',
      rule.active ? 'border-border/60 bg-card' : 'border-border/30 bg-muted/10 opacity-60',
    )}>
      {/* Priority handle */}
      <div className="flex flex-col items-center gap-1 shrink-0">
        <span className="text-[11px] font-bold text-muted-foreground tabular-nums w-5 text-center">{index + 1}</span>
        <div className="flex flex-col gap-0.5 mt-1">
          <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground" disabled={isFirst} onClick={onMoveUp}>
            <ArrowUpDown className="w-3 h-3 rotate-180" />
          </Button>
          <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground" disabled={isLast} onClick={onMoveDown}>
            <ArrowUpDown className="w-3 h-3" />
          </Button>
        </div>
        <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 mt-1" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{rule.name}</p>
            <p className="text-xs text-muted-foreground text-pretty">{rule.description}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Switch checked={rule.active} onCheckedChange={onToggle} />
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={onEdit}>
              <Edit className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-red-400" onClick={onDelete}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Conditions summary */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] text-muted-foreground">IF</span>
          {rule.conditions.map((c, i) => (
            <div key={i} className="flex items-center gap-1">
              {i > 0 && <span className="text-[10px] font-semibold text-primary px-1">{rule.conditionLogic}</span>}
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-muted/40 border border-border/50 text-foreground">
                {c.field.replace('_', ' ')} {c.operator.replace('_', ' ')} {c.value}
              </span>
            </div>
          ))}
          <span className="text-[11px] text-muted-foreground">→ ASSIGN</span>
          <Badge variant="outline" className="text-[11px]">
            {methodConfig?.label}: {rule.targetTeamName ?? rule.targetUserName ?? '—'}
          </Badge>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-400" />
            {rule.appliedCount.toLocaleString()} applied
          </span>
          <span>Updated {new Date(rule.updatedAt).toLocaleDateString()}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Condition editor row ─────────────────────────────────────────────────────

interface ConditionRowProps {
  condition: AssignmentCondition;
  onChange: (c: AssignmentCondition) => void;
  onRemove: () => void;
}

function ConditionRow({ condition, onChange, onRemove }: ConditionRowProps) {
  const valueOptions = getConditionValueOptions(condition.field);
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Select value={condition.field} onValueChange={v => onChange({ ...condition, field: v as AssignmentCondition['field'], value: '' })}>
        <SelectTrigger className="h-8 text-xs w-36"><SelectValue /></SelectTrigger>
        <SelectContent>
          {CONDITION_FIELDS.map(f => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={condition.operator} onValueChange={v => onChange({ ...condition, operator: v as AssignmentCondition['operator'] })}>
        <SelectTrigger className="h-8 text-xs w-24"><SelectValue /></SelectTrigger>
        <SelectContent>
          {CONDITION_OPERATORS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
      {valueOptions ? (
        <Select value={condition.value} onValueChange={v => onChange({ ...condition, value: v })}>
          <SelectTrigger className="h-8 text-xs w-40"><SelectValue placeholder="Value…" /></SelectTrigger>
          <SelectContent>
            {valueOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      ) : (
        <Input
          value={condition.value}
          onChange={e => onChange({ ...condition, value: e.target.value })}
          placeholder="Value…"
          className="h-8 text-xs w-36 bg-background"
        />
      )}
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-red-400 shrink-0" onClick={onRemove}>
        <XCircle className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

// ─── Rule dialog ──────────────────────────────────────────────────────────────

interface RuleDialogProps {
  open: boolean;
  rule: AssignmentRule | null;
  onClose: () => void;
  onSave: (rule: AssignmentRule) => void;
}

function RuleDialog({ open, rule, onClose, onSave }: RuleDialogProps) {
  const [name, setName]             = useState(rule?.name ?? '');
  const [description, setDescription] = useState(rule?.description ?? '');
  const [conditions, setConditions] = useState<AssignmentCondition[]>(
    rule?.conditions.length ? rule.conditions : [{ field: 'category', operator: 'equals', value: '' }]
  );
  const [condLogic, setCondLogic]   = useState<'AND' | 'OR'>(rule?.conditionLogic ?? 'AND');
  const [method, setMethod]         = useState<AssignmentMethod>(rule?.assignmentMethod ?? 'load_balanced');
  const [targetUserId, setTargetUserId] = useState(rule?.targetUserId ?? '');
  const [targetTeamId, setTargetTeamId] = useState(rule?.targetTeamId ?? '');
  const [active, setActive]         = useState(rule?.active ?? true);

  const addCondition = () => setConditions(prev => [...prev, { field: 'category', operator: 'equals', value: '' }]);
  const updateCondition = (i: number, c: AssignmentCondition) => setConditions(prev => prev.map((x, j) => j === i ? c : x));
  const removeCondition = (i: number) => setConditions(prev => prev.filter((_, j) => j !== i));

  const needsUser = method === 'specific_user';
  const needsTeam = method === 'specific_team' || method === 'round_robin' || method === 'load_balanced';

  const handleSave = () => {
    if (!name.trim()) { toast.error('Rule name is required'); return; }
    if (conditions.some(c => !c.value)) { toast.error('All condition values are required'); return; }
    if (needsUser && !targetUserId) { toast.error('Select a target user'); return; }
    if (needsTeam && !targetTeamId) { toast.error('Select a target team'); return; }

    const user = needsUser ? mockTeamMembers.find(m => m.id === targetUserId) : undefined;
    const team = needsTeam ? mockTeams.find(t => t.id === targetTeamId) : undefined;

    const saved: AssignmentRule = {
      id: rule?.id ?? `rule-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      active,
      priority: rule?.priority ?? 99,
      conditions,
      conditionLogic: condLogic,
      assignmentMethod: method,
      targetUserId: user?.id,
      targetUserName: user?.name,
      targetTeamId: team?.id,
      targetTeamName: team?.name,
      appliedCount: rule?.appliedCount ?? 0,
      createdAt: rule?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSave(saved);
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl bg-card border-border/60 max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">{rule ? 'Edit Assignment Rule' : 'Create Assignment Rule'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          {/* Basic info */}
          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Rule Name <span className="text-red-400">*</span></Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Critical FX → Beta Team" className="h-9 text-sm bg-background" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Description</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="When and why this rule applies…" rows={2} className="text-sm resize-none bg-background" />
            </div>
          </div>

          <Separator />

          {/* Conditions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Conditions</Label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Logic:</span>
                <div className="flex gap-1">
                  {(['AND', 'OR'] as const).map(l => (
                    <button
                      key={l}
                      onClick={() => setCondLogic(l)}
                      className={cn(
                        'px-2.5 py-0.5 text-xs font-semibold rounded border transition-colors',
                        condLogic === l ? 'bg-primary/20 border-primary/50 text-primary' : 'border-border/50 text-muted-foreground hover:border-border',
                      )}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {conditions.map((c, i) => (
                <ConditionRow
                  key={i}
                  condition={c}
                  onChange={nc => updateCondition(i, nc)}
                  onRemove={() => removeCondition(i)}
                />
              ))}
            </div>
            <Button variant="ghost" size="sm" className="text-xs border border-dashed border-border/50 text-muted-foreground h-7" onClick={addCondition}>
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Condition
            </Button>
          </div>

          <Separator />

          {/* Assignment method */}
          <div className="space-y-3">
            <Label className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Assignment Method</Label>
            <div className="grid grid-cols-2 gap-2">
              {ASSIGNMENT_METHODS.map(m => (
                <button
                  key={m.value}
                  onClick={() => setMethod(m.value)}
                  className={cn(
                    'text-left p-3 rounded-lg border transition-colors',
                    method === m.value ? 'border-primary/50 bg-primary/10' : 'border-border/50 hover:border-border',
                  )}
                >
                  <p className={cn('text-xs font-semibold', method === m.value ? 'text-primary' : 'text-foreground')}>{m.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{m.description}</p>
                </button>
              ))}
            </div>

            {needsUser && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Target User <span className="text-red-400">*</span></Label>
                <Select value={targetUserId} onValueChange={setTargetUserId}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select analyst…" /></SelectTrigger>
                  <SelectContent>
                    {mockTeamMembers.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.name} — {m.role}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {needsTeam && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Target Team <span className="text-red-400">*</span></Label>
                <Select value={targetTeamId} onValueChange={setTargetTeamId}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select team…" /></SelectTrigger>
                  <SelectContent>
                    {mockTeams.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.name} ({t.currentLoad}/{t.capacityLimit})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <Separator />

          <div className="flex items-center gap-3">
            <Switch checked={active} onCheckedChange={setActive} />
            <div>
              <p className="text-sm font-medium text-foreground">Active</p>
              <p className="text-xs text-muted-foreground">Rule will be evaluated when exceptions are created</p>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={handleSave}>{rule ? 'Save Changes' : 'Create Rule'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Rule test panel ──────────────────────────────────────────────────────────

interface TestPanelProps {
  rules: AssignmentRule[];
}

function RuleTestPanel({ rules }: TestPanelProps) {
  const [testCategory, setTestCategory] = useState<ExceptionCategory>('amount_mismatch');
  const [testPriority, setTestPriority] = useState<ExceptionPriority>('high');
  const [testCurrency, setTestCurrency] = useState('USD');
  const [testAmount, setTestAmount] = useState('50000');
  const [tested, setTested] = useState(false);
  const [matched, setMatched] = useState<AssignmentRule | null>(null);

  const runTest = () => {
    const amount = parseFloat(testAmount) || 0;
    const activeRules = [...rules].filter(r => r.active).sort((a, b) => a.priority - b.priority);

    const match = activeRules.find(rule => {
      const results = rule.conditions.map(c => {
        if (c.field === 'category')    return c.operator === 'equals' ? testCategory === c.value : testCategory !== c.value;
        if (c.field === 'priority')    return c.operator === 'equals' ? testPriority === c.value : testPriority !== c.value;
        if (c.field === 'currency')    return c.operator === 'equals' ? testCurrency === c.value : testCurrency !== c.value;
        if (c.field === 'amount_min')  return amount >= parseFloat(c.value);
        if (c.field === 'amount_max')  return amount <= parseFloat(c.value);
        return false;
      });
      return rule.conditionLogic === 'AND' ? results.every(Boolean) : results.some(Boolean);
    });

    setMatched(match ?? null);
    setTested(true);
    if (match) {
      toast.success(`Rule matched: "${match.name}"`);
    } else {
      toast.info('No rules matched — exception would be manually assigned');
    }
  };

  return (
    <Card className="border-border/60 bg-card">
      <CardHeader className="pb-2">
        <Collapsible>
          <CollapsibleTrigger className="flex items-center justify-between w-full group">
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-foreground">Rule Simulator</CardTitle>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground group-data-[state=open]:rotate-180 transition-transform" />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">Simulate an incoming exception and see which rule matches first.</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Category</Label>
                  <Select value={testCategory} onValueChange={v => setTestCategory(v as ExceptionCategory)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORY_VALUES.map(c => <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Priority</Label>
                  <Select value={testPriority} onValueChange={v => setTestPriority(v as ExceptionPriority)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PRIORITY_VALUES.map(p => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Currency</Label>
                  <Select value={testCurrency} onValueChange={setTestCurrency}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Amount</Label>
                  <Input value={testAmount} onChange={e => setTestAmount(e.target.value)} className="h-8 text-xs bg-background" type="number" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button size="sm" onClick={runTest}>
                  <Play className="w-3.5 h-3.5 mr-1.5" /> Run Simulation
                </Button>
                {tested && (
                  <div className={cn('flex items-center gap-2 text-sm font-medium', matched ? 'text-emerald-400' : 'text-amber-400')}>
                    {matched ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {matched
                      ? `Matched: "${matched.name}" → ${matched.targetTeamName ?? matched.targetUserName}`
                      : 'No match — manual assignment required'}
                  </div>
                )}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardHeader>
    </Card>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AssignmentRulesPage() {
  const [rules, setRules] = useState<AssignmentRule[]>(
    [...initialRules].sort((a, b) => a.priority - b.priority)
  );
  const [ruleDialog, setRuleDialog] = useState<{ open: boolean; rule: AssignmentRule | null }>({ open: false, rule: null });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const activeCount   = useMemo(() => rules.filter(r => r.active).length, [rules]);
  const totalApplied  = useMemo(() => rules.reduce((s, r) => s + r.appliedCount, 0), [rules]);

  const handleSave = (saved: AssignmentRule) => {
    setRules(prev => {
      const idx = prev.findIndex(r => r.id === saved.id);
      if (idx >= 0) {
        const next = [...prev]; next[idx] = saved; return next;
      }
      const maxPri = prev.length > 0 ? Math.max(...prev.map(r => r.priority)) : 0;
      return [...prev, { ...saved, priority: maxPri + 1 }];
    });
    toast.success(`Rule "${saved.name}" ${ruleDialog.rule ? 'updated' : 'created'}`);
    setRuleDialog({ open: false, rule: null });
  };

  const handleToggle = (id: string, active: boolean) => {
    setRules(prev => prev.map(r => r.id === id ? { ...r, active } : r));
    toast.success(`Rule ${active ? 'activated' : 'deactivated'}`);
  };

  const handleDelete = (id: string) => {
    const r = rules.find(r => r.id === id);
    setRules(prev => prev.filter(r => r.id !== id).map((r, i) => ({ ...r, priority: i + 1 })));
    toast.success(`Rule "${r?.name}" deleted`);
    setDeleteId(null);
  };

  const moveRule = (id: string, direction: 'up' | 'down') => {
    setRules(prev => {
      const idx = prev.findIndex(r => r.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const swap = direction === 'up' ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next.map((r, i) => ({ ...r, priority: i + 1 }));
    });
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Assignment Rules Engine"
          guideKey="assignment_rules"
          description="Define rules to automatically route exceptions to the right team or analyst."
          onMobileMenuOpen={onMobileMenuOpen}
        >
    <div className="flex flex-col gap-6 p-6 min-h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground text-balance">Assignment Rules Engine</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Define rules to automatically route exceptions to the right team or analyst based on attributes.
          </p>
        </div>
        <Button onClick={() => setRuleDialog({ open: true, rule: null })} className="shrink-0">
          <Plus className="w-4 h-4 mr-1.5" /> Create Rule
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Rules', value: rules.length },
          { label: 'Active Rules', value: activeCount, color: 'text-emerald-400' },
          { label: 'Total Applied', value: totalApplied.toLocaleString(), color: 'text-blue-400' },
        ].map(s => (
          <Card key={s.label} className="border-border/60 bg-card">
            <CardContent className="p-4">
              <p className={cn('text-2xl font-bold tabular-nums', s.color ?? 'text-foreground')}>{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* How it works */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <p className="text-xs font-semibold text-primary mb-1">How Rules Are Evaluated</p>
          <p className="text-xs text-muted-foreground">
            Rules are evaluated in order (1, 2, 3…). The <strong className="text-foreground">first matching active rule</strong> wins.
            Drag rows or use the arrows to reorder. If no rule matches, the exception remains unassigned for manual routing.
          </p>
        </CardContent>
      </Card>

      {/* Test panel */}
      <RuleTestPanel rules={rules} />

      {/* Rules list */}
      <div className="space-y-2">
        {rules.length === 0 ? (
          <Card className="border-border/60 bg-card">
            <CardContent className="py-16 text-center">
              <p className="text-sm text-muted-foreground">No rules yet. Create your first assignment rule.</p>
            </CardContent>
          </Card>
        ) : (
          rules.map((rule, idx) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              index={idx}
              onEdit={() => setRuleDialog({ open: true, rule })}
              onDelete={() => setDeleteId(rule.id)}
              onToggle={active => handleToggle(rule.id, active)}
              onMoveUp={() => moveRule(rule.id, 'up')}
              onMoveDown={() => moveRule(rule.id, 'down')}
              isFirst={idx === 0}
              isLast={idx === rules.length - 1}
            />
          ))
        )}
      </div>

      {/* Delete confirm */}
      <Dialog open={!!deleteId} onOpenChange={v => !v && setDeleteId(null)}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm bg-card border-border/60">
          <DialogHeader><DialogTitle className="text-foreground">Delete Rule</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            This rule will be permanently deleted and exceptions will no longer be routed by it.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={() => deleteId && handleDelete(deleteId)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RuleDialog
        open={ruleDialog.open}
        rule={ruleDialog.rule}
        onClose={() => setRuleDialog({ open: false, rule: null })}
        onSave={handleSave}
      />
    </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
