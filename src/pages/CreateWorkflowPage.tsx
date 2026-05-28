import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { PlusCircle, Trash2, Loader2, Save, GripVertical } from 'lucide-react';
import { toast } from 'sonner';

interface Stage {
  id: string;
  name: string;
  approverRole: string;
  required: boolean;
}

export default function CreateWorkflowPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState('');
  const [stages, setStages] = useState<Stage[]>([
    { id: '1', name: 'Line Manager Review', approverRole: 'manager', required: true },
    { id: '2', name: 'Finance Approval', approverRole: 'finance_approver', required: true },
  ]);
  const [saving, setSaving] = useState(false);

  const addStage = () => {
    setStages(s => [...s, { id: Date.now().toString(), name: '', approverRole: '', required: true }]);
  };

  const removeStage = (id: string) => setStages(s => s.filter(x => x.id !== id));

  const updateStage = (id: string, field: keyof Stage, value: string | boolean) =>
    setStages(s => s.map(x => x.id === id ? { ...x, [field]: value } : x));

  const handleSave = async () => {
    if (!name || !trigger) { toast.error('Name and trigger are required'); return; }
    setSaving(true);
    await new Promise(r => setTimeout(r, 900));
    setSaving(false);
    toast.success('Workflow template saved');
    navigate('/workflows');
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell title="Create Workflow"
          guideKey="create_workflow" description="Define a new approval workflow template" onMobileMenuOpen={onMobileMenuOpen}>
          <div className="max-w-2xl mx-auto space-y-5">
            <Card>
              <CardHeader><CardTitle className="text-base text-balance">Workflow Definition</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-sm font-normal">Name <span className="text-destructive">*</span></Label>
                  <Input placeholder="e.g. Standard Write-Off Approval" value={name} onChange={e => setName(e.target.value)} className="h-10" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-normal">Description</Label>
                  <Textarea placeholder="Brief description of when this workflow is used…" value={description} onChange={e => setDescription(e.target.value)} className="h-20 resize-none" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-normal">Trigger condition <span className="text-destructive">*</span></Label>
                  <Select value={trigger} onValueChange={setTrigger}>
                    <SelectTrigger className="h-10"><SelectValue placeholder="Select trigger…" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="exception_action_write_off">Exception Action: Write-off</SelectItem>
                      <SelectItem value="exception_action_adjustment">Exception Action: Adjustment</SelectItem>
                      <SelectItem value="exception_action_manual_match">Exception Action: Manual Match</SelectItem>
                      <SelectItem value="threshold_breach">Amount threshold breach</SelectItem>
                      <SelectItem value="high_severity">High / Critical severity exception</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base text-balance">Approval Stages</CardTitle>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={addStage}>
                    <PlusCircle className="w-3.5 h-3.5 mr-1" />Add Stage
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {stages.map((stage, idx) => (
                  <div key={stage.id} className="border border-border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                        <span className="text-xs font-semibold text-muted-foreground uppercase">Stage {idx + 1}</span>
                      </div>
                      {stages.length > 1 && (
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive" onClick={() => removeStage(stage.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-normal">Stage name</Label>
                        <Input value={stage.name} onChange={e => updateStage(stage.id, 'name', e.target.value)} placeholder="e.g. Manager Review" className="h-9" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-normal">Approver role</Label>
                        <Select value={stage.approverRole} onValueChange={v => updateStage(stage.id, 'approverRole', v)}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="Select role…" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="manager">Line Manager</SelectItem>
                            <SelectItem value="finance_approver">Finance Approver</SelectItem>
                            <SelectItem value="admin">Administrator</SelectItem>
                            <SelectItem value="compliance">Compliance Officer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch id={`req-${stage.id}`} checked={stage.required} onCheckedChange={v => updateStage(stage.id, 'required', v)} />
                      <Label htmlFor={`req-${stage.id}`} className="text-xs font-normal cursor-pointer">Required (must approve before next stage)</Label>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => navigate('/workflows')}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                {saving ? 'Saving…' : 'Save Workflow'}
              </Button>
            </div>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
