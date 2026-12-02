import { useState } from 'react';
import type { PrescriptionStatus } from '@emedik/shared';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingState, PageHeader } from '@/components/ui/states';
import { cn } from '@/lib/utils';
import { PrescriptionList } from './PrescriptionList';
import { usePrescriptions } from './api';

const FILTERS: { value: PrescriptionStatus | undefined; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: undefined, label: 'All' },
];

export function PrescriptionsPage() {
  const [status, setStatus] = useState<PrescriptionStatus | undefined>('ACTIVE');
  const prescriptions = usePrescriptions({ status });
  return (
    <>
      <PageHeader title="Prescriptions" description="Medication prescribed by your hospital." />
      <Card>
        <div role="tablist" className="flex gap-1 border-b border-slate-100 px-5 py-3">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              role="tab"
              aria-selected={status === f.value}
              onClick={() => setStatus(f.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium',
                status === f.value
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-100',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        {prescriptions.isPending ? (
          <LoadingState />
        ) : prescriptions.isError ? (
          <ErrorState
            message={prescriptions.error.message}
            onRetry={() => prescriptions.refetch()}
          />
        ) : (
          <PrescriptionList prescriptions={prescriptions.data} />
        )}
      </Card>
    </>
  );
}
