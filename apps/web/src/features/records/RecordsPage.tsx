import { ClipboardList } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/ui/states';
import { ReportCard } from './ReportCard';
import { useReports } from './api';

export function RecordsPage() {
  const reports = useReports();
  return (
    <>
      <PageHeader
        title="Medical records"
        description="Reports filed by your hospital, newest first."
      />
      <Card className="divide-y divide-slate-100">
        {reports.isPending ? (
          <LoadingState />
        ) : reports.isError ? (
          <ErrorState message={reports.error.message} onRetry={() => reports.refetch()} />
        ) : reports.data.length ? (
          reports.data.map((r) => <ReportCard key={r.id} report={r} />)
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No medical reports yet"
            description="Reports appear here after your hospital records a check-up."
          />
        )}
      </Card>
    </>
  );
}
