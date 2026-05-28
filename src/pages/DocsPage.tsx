import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, FileText, ExternalLink, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const docSections = [
  {
    title: 'Getting Started',
    icon: BookOpen,
    articles: [
      { title: 'Platform Overview', href: '/docs/overview', badge: 'New' },
      { title: 'Initial Setup Guide', href: '/docs/setup', badge: null },
      { title: 'User Roles and Permissions', href: '/docs/roles', badge: null },
    ],
  },
  {
    title: 'Reconciliation',
    icon: FileText,
    articles: [
      { title: 'Creating Your First Run', href: '/docs/first-run', badge: null },
      { title: 'Column Mapping Guide', href: '/docs/column-mapping', badge: null },
      { title: 'Matching Strategies', href: '/docs/matching', badge: null },
      { title: 'Exception Management', href: '/docs/exceptions', badge: null },
    ],
  },
  {
    title: 'Pre-SWIFT Nostro',
    icon: FileText,
    articles: [
      { title: 'Nostro Operations Overview', href: '/docs/user-guide-pre-swift-nostro', badge: 'Updated' },
      { title: 'SWIFT Message Formats (MT940/103/202)', href: '/docs/swift-formats', badge: null },
      { title: 'Validation Rule Builder', href: '/docs/validation-rules', badge: null },
      { title: 'AI Matching Configuration', href: '/docs/ai-matching', badge: null },
    ],
  },
  {
    title: 'Administration',
    icon: FileText,
    articles: [
      { title: 'User Management', href: '/docs/user-mgmt', badge: null },
      { title: 'Webhook Setup', href: '/docs/webhooks', badge: null },
      { title: 'Connection Profiles', href: '/docs/connection-profiles', badge: null },
    ],
  },
];

export default function DocsPage() {
  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Documentation"
          guideKey="docs"
          description="User guides and technical reference"
          onMobileMenuOpen={onMobileMenuOpen}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {docSections.map(section => (
              <Card key={section.title} className="h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-balance">
                    <section.icon className="w-4 h-4 text-primary" />
                    {section.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1">
                  {section.articles.map(article => (
                    <Link
                      key={article.href}
                      to={article.href}
                      className="flex items-center gap-2 px-2 py-2 rounded-md hover:bg-muted/30 transition-colors group"
                      onClick={e => e.preventDefault()}
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                      <span className="text-sm flex-1 min-w-0 text-pretty">{article.title}</span>
                      {article.badge && (
                        <Badge variant="secondary" className="text-[10px] shrink-0">{article.badge}</Badge>
                      )}
                      <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </Link>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
