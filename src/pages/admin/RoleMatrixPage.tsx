import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Save } from 'lucide-react';

const roles = ['Admin', 'Supervisor', 'Approver', 'Analyst', 'Viewer'];
const permissions = [
  { key: 'run_read', label: 'View Runs' },
  { key: 'run_create', label: 'Create Runs' },
  { key: 'run_delete', label: 'Delete Runs' },
  { key: 'exception_read', label: 'View Exceptions' },
  { key: 'exception_assign', label: 'Assign Exceptions' },
  { key: 'exception_resolve', label: 'Resolve Exceptions' },
  { key: 'action_request', label: 'Request Actions' },
  { key: 'action_approve', label: 'Approve Actions' },
  { key: 'admin_users', label: 'Manage Users' },
  { key: 'admin_roles', label: 'Manage Roles' },
  { key: 'export', label: 'Export Data' },
  { key: 'audit_read', label: 'View Audit Log' },
  { key: 'nostro_read', label: 'View Nostro' },
  { key: 'nostro_validate', label: 'Nostro Validate' },
  { key: 'nostro_admin', label: 'Nostro Admin' },
];

const initialMatrix: Record<string, Record<string, boolean>> = {
  Admin:      Object.fromEntries(permissions.map(p => [p.key, true])),
  Supervisor: Object.fromEntries(permissions.map(p => [p.key, !['run_delete', 'admin_users', 'admin_roles', 'nostro_admin'].includes(p.key)])),
  Approver:   Object.fromEntries(permissions.map(p => [p.key, ['run_read', 'exception_read', 'action_approve', 'audit_read', 'nostro_read'].includes(p.key)])),
  Analyst:    Object.fromEntries(permissions.map(p => [p.key, ['run_read', 'run_create', 'exception_read', 'exception_assign', 'exception_resolve', 'action_request', 'nostro_read', 'nostro_validate'].includes(p.key)])),
  Viewer:     Object.fromEntries(permissions.map(p => [p.key, ['run_read', 'exception_read', 'nostro_read'].includes(p.key)])),
};

export default function RoleMatrixPage() {
  const [matrix, setMatrix] = useState(initialMatrix);

  const toggle = (role: string, perm: string) => {
    setMatrix(prev => ({
      ...prev,
      [role]: { ...prev[role], [perm]: !prev[role][perm] },
    }));
  };

  const handleSave = () => {
    toast.success('Role matrix saved successfully');
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Role Permission Matrix"
          guideKey="role_matrix"
          description="Bulk permission assignment across all roles"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button size="sm" onClick={handleSave}>
              <Save className="w-4 h-4 mr-1.5" />Save Matrix
            </Button>
          }
        >
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs min-w-[700px]">
                  <thead>
                    <tr className="border-b border-border bg-muted/20">
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap w-44">Permission</th>
                      {roles.map(r => (
                        <th key={r} className="px-4 py-3 text-center font-medium text-muted-foreground whitespace-nowrap">{r}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {permissions.map((perm, i) => (
                      <tr key={perm.key} className={`border-b border-border/50 hover:bg-muted/10 ${i % 2 === 0 ? '' : 'bg-muted/5'}`}>
                        <td className="px-4 py-3 font-medium whitespace-nowrap">{perm.label}</td>
                        {roles.map(role => (
                          <td key={role} className="px-4 py-3 text-center whitespace-nowrap">
                            <div className="flex justify-center">
                              <Checkbox
                                checked={matrix[role]?.[perm.key] ?? false}
                                onCheckedChange={() => toggle(role, perm.key)}
                                disabled={role === 'Admin'}
                              />
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </PageShell>
      )}
    </AppLayout>
  );
}
