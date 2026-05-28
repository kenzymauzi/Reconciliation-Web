import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, MoreVertical } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface Role {
  id: string;
  name: string;
  description: string;
  userCount: number;
  permissions: Record<string, boolean>;
}

const defaultPermissions = {
  run_read: false, run_create: false, run_delete: false,
  exception_read: false, exception_assign: false, exception_resolve: false,
  action_request: false, action_approve: false,
  admin_users: false, admin_roles: false,
  export: false, audit_read: false,
};

const initialRoles: Role[] = [
  { id: 'r-admin', name: 'Admin', description: 'Full system access', userCount: 1, permissions: Object.fromEntries(Object.keys(defaultPermissions).map(k => [k, true])) as Record<string, boolean> },
  { id: 'r-supervisor', name: 'Supervisor', description: 'Team management and oversight', userCount: 1, permissions: { ...defaultPermissions, run_read: true, run_create: true, exception_read: true, exception_assign: true, exception_resolve: true, action_request: true, action_approve: true, export: true, audit_read: true } },
  { id: 'r-approver', name: 'Approver', description: 'Review and approve exception actions', userCount: 1, permissions: { ...defaultPermissions, run_read: true, exception_read: true, action_approve: true, audit_read: true } },
  { id: 'r-analyst', name: 'Analyst', description: 'Day-to-day reconciliation operations', userCount: 3, permissions: { ...defaultPermissions, run_read: true, run_create: true, exception_read: true, exception_assign: true, exception_resolve: true, action_request: true } },
  { id: 'r-viewer', name: 'Viewer', description: 'Read-only access', userCount: 1, permissions: { ...defaultPermissions, run_read: true, exception_read: true } },
];

const permLabels: Record<string, string> = {
  run_read: 'View Runs', run_create: 'Create Runs', run_delete: 'Delete Runs',
  exception_read: 'View Exceptions', exception_assign: 'Assign Exceptions', exception_resolve: 'Resolve Exceptions',
  action_request: 'Request Actions', action_approve: 'Approve Actions',
  admin_users: 'Manage Users', admin_roles: 'Manage Roles',
  export: 'Export Data', audit_read: 'View Audit Log',
};

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [editRole, setEditRole] = useState<Role | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const handleSave = () => {
    if (!editRole) return;
    setRoles(prev => prev.map(r => r.id === editRole.id ? editRole : r));
    toast.success('Role updated');
    setEditRole(null);
  };

  const handleCreate = () => {
    if (!newName.trim()) return;
    const id = `r-${newName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
    setRoles(prev => [...prev, { id, name: newName, description: newDesc, userCount: 0, permissions: { ...defaultPermissions } }]);
    toast.success('Role created');
    setNewName('');
    setNewDesc('');
    setCreateOpen(false);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Role Management"
          guideKey="roles"
          description="Define roles and their permission sets"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" />New Role
            </Button>
          }
        >
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs min-w-[500px]">
                  <thead>
                    <tr className="border-b border-border bg-muted/20">
                      {['Role', 'Description', 'Permissions', 'Users', ''].map(h => (
                        <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {roles.map(role => (
                      <tr key={role.id} className="border-b border-border/50 hover:bg-muted/10">
                        <td className="px-4 py-3 font-semibold whitespace-nowrap">{role.name}</td>
                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{role.description}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="secondary" className="text-xs">
                            {Object.values(role.permissions).filter(Boolean).length} / {Object.keys(role.permissions).length}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums">{role.userCount}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <MoreVertical className="w-3.5 h-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setEditRole({ ...role })}>Edit Permissions</DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive" onSelect={() => { setRoles(prev => prev.filter(r => r.id !== role.id)); toast.success('Role deleted'); }}>Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Edit dialog */}
          <Dialog open={!!editRole} onOpenChange={() => setEditRole(null)}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <DialogHeader><DialogTitle>Edit Role: {editRole?.name}</DialogTitle></DialogHeader>
              {editRole && (
                <div className="space-y-3 py-2 max-h-80 overflow-y-auto">
                  {Object.entries(permLabels).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between gap-4">
                      <span className="text-sm">{label}</span>
                      <Switch
                        checked={editRole.permissions[key]}
                        onCheckedChange={v => setEditRole(prev => prev ? { ...prev, permissions: { ...prev.permissions, [key]: v } } : null)}
                      />
                    </div>
                  ))}
                </div>
              )}
              <DialogFooter>
                <Button variant="secondary" size="sm" onClick={() => setEditRole(null)}>Cancel</Button>
                <Button size="sm" onClick={handleSave}>Save Role</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Create dialog */}
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <DialogHeader><DialogTitle>Create New Role</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <Label>Role Name</Label>
                  <Input placeholder="e.g. Compliance Officer" value={newName} onChange={e => setNewName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Input placeholder="Brief description of this role" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button size="sm" onClick={handleCreate}>Create Role</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PageShell>
      )}
    </AppLayout>
  );
}
