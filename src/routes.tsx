import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

// Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Core reconciliation
import DashboardPage from './pages/DashboardPage';
import RunsPage from './pages/RunsPage';
import NewRunPage from './pages/NewRunPage';
import RunDetailPage from './pages/RunDetailPage';
import RunPipelinePage from './pages/RunPipelinePage';
import TransactionDetailPage from './pages/TransactionDetailPage';

// Exceptions / Workflows
import ExceptionDashboardPage from './pages/ExceptionDashboardPage';
import ExceptionDetailPage from './pages/ExceptionDetailPage';
import ExceptionsPage from './pages/ExceptionsPage';
import SuspensePage from './pages/SuspensePage';
import ExceptionActionsPage from './pages/ExceptionActionsPage';
import ExceptionActionRequestPage from './pages/ExceptionActionRequestPage';
import WorkflowsPage from './pages/WorkflowsPage';
import CreateWorkflowPage from './pages/CreateWorkflowPage';
import ApprovalsPage from './pages/ApprovalsPage';

// Finance & Analytics
import FinancialImpactPage from './pages/FinancialImpactPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AuditPage from './pages/AuditPage';

// Operations
import BatchRunsPage from './pages/BatchRunsPage';
import TeamPerformancePage from './pages/TeamPerformancePage';
import TeamManagementPage from './pages/operations/TeamManagementPage';

// Pre-SWIFT Nostro
import NostroControlTowerPage from './pages/nostro/NostroControlTowerPage';
import NostroAccountsPage from './pages/nostro/NostroAccountsPage';
import NostroRunsPage from './pages/nostro/NostroRunsPage';
import NostroValidationPage from './pages/nostro/NostroValidationPage';
import ValidationHistoryDetailPage from './pages/nostro/ValidationHistoryDetailPage';
import NostroIngestionPage from './pages/nostro/NostroIngestionPage';
import NostroMessagesPage from './pages/nostro/NostroMessagesPage';
import NostroAIMatchingPage from './pages/nostro/NostroAIMatchingPage';
import NostroAlertsPage from './pages/nostro/NostroAlertsPage';
import NostroAnalyticsPage from './pages/nostro/NostroAnalyticsPage';
import NostroReportsPage from './pages/nostro/NostroReportsPage';
import NostroReconciliationPage from './pages/nostro/NostroReconciliationPage';
import NostroIntegrationsPage from './pages/nostro/NostroIntegrationsPage';
import NostroSuspensePage from './pages/nostro/NostroSuspensePage';
import NostroSearchPage from './pages/nostro/NostroSearchPage';
import NostroCollaborationPage from './pages/nostro/NostroCollaborationPage';
import NostroAuditPage from './pages/nostro/NostroAuditPage';

// Admin
import UsersPage from './pages/admin/UsersPage';
import RolesPage from './pages/admin/RolesPage';
import RoleMatrixPage from './pages/admin/RoleMatrixPage';
import WebhooksPage from './pages/admin/WebhooksPage';

// Settings & Docs
import SettingsPage from './pages/settings/SettingsPage';
import ConnectionProfilesPage from './pages/settings/ConnectionProfilesPage';
import SourceHealthDashboardPage from './pages/settings/SourceHealthDashboardPage';
import SecurityDashboardPage from './pages/settings/SecurityDashboardPage';
import AssignmentRulesPage from './pages/settings/AssignmentRulesPage';
import DocsPage from './pages/DocsPage';

// Not Found
import NotFound from './pages/NotFound';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  /** Accessible without login. */
  public?: boolean;
}

export const routes: RouteConfig[] = [
  // Root redirect
  { name: 'Root', path: '/', element: <Navigate to="/dashboard" replace />, public: true },

  // ── Auth (public) ────────────────────────────────────────────────────────
  { name: 'Login',           path: '/login',            element: <LoginPage />,           public: true },
  { name: 'Register',        path: '/register',         element: <RegisterPage />,        public: true },
  { name: 'Forgot Password', path: '/forgot-password',  element: <ForgotPasswordPage />,  public: true },
  { name: 'Reset Password',  path: '/reset-password',   element: <ResetPasswordPage />,   public: true },

  // ── Core Reconciliation ──────────────────────────────────────────────────
  { name: 'Dashboard',          path: '/dashboard',              element: <DashboardPage /> },
  { name: 'Runs',               path: '/runs',                   element: <RunsPage /> },
  { name: 'New Run',            path: '/new-run',                element: <NewRunPage /> },
  { name: 'Run Detail',         path: '/runs/:id',               element: <RunDetailPage /> },
  { name: 'Run Pipeline',       path: '/runs/:id/pipeline',      element: <RunPipelinePage /> },
  { name: 'Transaction Detail', path: '/runs/:id/transaction',   element: <TransactionDetailPage /> },

  // ── Exceptions & Workflows ───────────────────────────────────────────────
  { name: 'Exception Dashboard',      path: '/exceptions/dashboard',               element: <ExceptionDashboardPage /> },
  { name: 'Exceptions',               path: '/exceptions',                          element: <ExceptionsPage /> },
  { name: 'Exception Detail',         path: '/exceptions/:id',                      element: <ExceptionDetailPage /> },
  { name: 'Suspense',                 path: '/suspense',                    element: <SuspensePage /> },
  { name: 'Exception Actions',        path: '/exception-actions',           element: <ExceptionActionsPage /> },
  { name: 'Request Exception Action', path: '/exception-actions/request',   element: <ExceptionActionRequestPage /> },
  { name: 'Workflows',                path: '/workflows',                   element: <WorkflowsPage /> },
  { name: 'Create Workflow',          path: '/workflows/create',            element: <CreateWorkflowPage /> },
  { name: 'Approvals',                path: '/approvals',                   element: <ApprovalsPage /> },

  // ── Finance & Analytics ──────────────────────────────────────────────────
  { name: 'Financial Impact', path: '/financial-impact', element: <FinancialImpactPage /> },
  { name: 'Analytics',        path: '/analytics',        element: <AnalyticsPage /> },
  { name: 'Audit',            path: '/audit',            element: <AuditPage /> },

  // ── Operations ───────────────────────────────────────────────────────────
  { name: 'Batch Runs',       path: '/operations/batch-runs',        element: <BatchRunsPage /> },
  { name: 'Team Performance', path: '/operations/team-performance',  element: <TeamPerformancePage /> },
  { name: 'Team Management',  path: '/operations/teams',             element: <TeamManagementPage /> },

  // ── Pre-SWIFT Nostro ─────────────────────────────────────────────────────
  { name: 'Nostro Control Tower',    path: '/preswift/nostro',                                    element: <NostroControlTowerPage /> },
  { name: 'Nostro Accounts',         path: '/preswift/nostro/accounts',                           element: <NostroAccountsPage /> },
  { name: 'Nostro Runs',             path: '/preswift/nostro/runs',                               element: <NostroRunsPage /> },
  { name: 'Nostro Run Detail',       path: '/preswift/nostro/runs/:id',                           element: <RunDetailPage /> },
  { name: 'Nostro Run Pipeline',     path: '/preswift/nostro/runs/:id/pipeline',                  element: <RunPipelinePage /> },
  { name: 'Nostro Transaction',      path: '/preswift/nostro/runs/:id/transaction',               element: <TransactionDetailPage /> },
  { name: 'Nostro Validation',       path: '/preswift/nostro/validation',                         element: <NostroValidationPage /> },
  { name: 'Validation History',      path: '/preswift/nostro/validation/history/:requestReference', element: <ValidationHistoryDetailPage /> },
  { name: 'Nostro Ingestion',        path: '/preswift/nostro/ingestion',                          element: <NostroIngestionPage /> },
  { name: 'Nostro Messages',         path: '/preswift/nostro/messages',                           element: <NostroMessagesPage /> },
  { name: 'Nostro AI Matching',      path: '/preswift/nostro/ai-matching',                        element: <NostroAIMatchingPage /> },
  { name: 'Nostro Alerts',           path: '/preswift/nostro/alerts',                             element: <NostroAlertsPage /> },
  { name: 'Nostro Workflows',        path: '/preswift/nostro/workflows',                          element: <WorkflowsPage /> },
  { name: 'Nostro Analytics',        path: '/preswift/nostro/analytics',                          element: <NostroAnalyticsPage /> },
  { name: 'Nostro Reports',          path: '/preswift/nostro/reports',                            element: <NostroReportsPage /> },
  { name: 'Nostro Reconciliation',   path: '/preswift/nostro/reconciliation',                     element: <NostroReconciliationPage /> },
  { name: 'Nostro Integrations',     path: '/preswift/nostro/integrations',                       element: <NostroIntegrationsPage /> },
  { name: 'Nostro Suspense',         path: '/preswift/nostro/suspense',                           element: <NostroSuspensePage /> },
  { name: 'Nostro Search',           path: '/preswift/nostro/search',                             element: <NostroSearchPage /> },
  { name: 'Nostro Collaboration',    path: '/preswift/nostro/collaboration',                      element: <NostroCollaborationPage /> },
  { name: 'Nostro Audit',            path: '/preswift/nostro/audit',                              element: <NostroAuditPage /> },
  // Nostro redirects to settings
  { name: 'Nostro Settings',  path: '/preswift/nostro/settings', element: <Navigate to="/settings" replace /> },
  { name: 'Nostro Security',  path: '/preswift/nostro/security', element: <Navigate to="/settings/security" replace /> },

  // ── Admin ────────────────────────────────────────────────────────────────
  { name: 'Users',        path: '/admin/users',       element: <UsersPage /> },
  { name: 'Roles',        path: '/admin/roles',       element: <RolesPage /> },
  { name: 'Role Matrix',  path: '/admin/role-matrix', element: <RoleMatrixPage /> },
  { name: 'Webhooks',     path: '/webhooks',          element: <WebhooksPage /> },

  // ── Settings & Docs ──────────────────────────────────────────────────────
  { name: 'Settings',             path: '/settings',                             element: <SettingsPage /> },
  { name: 'Connection Profiles',  path: '/settings/connection-profiles',         element: <ConnectionProfilesPage /> },
  { name: 'Source Health',        path: '/settings/connection-profiles/health',  element: <SourceHealthDashboardPage /> },
  { name: 'Security Dashboard',   path: '/settings/security',                    element: <SecurityDashboardPage /> },
  { name: 'Assignment Rules',     path: '/settings/assignment-rules',            element: <AssignmentRulesPage /> },
  { name: 'Docs',                 path: '/docs',                                 element: <DocsPage /> },

  // ── 404 ──────────────────────────────────────────────────────────────────
  { name: 'Not Found', path: '*', element: <NotFound />, public: true },
];
