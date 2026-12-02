import { Pill } from 'lucide-react';
import { toast } from 'sonner';
import type { Prescription } from '@emedik/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/states';
import { formatDate } from '@/lib/utils';
import { useUpdatePrescriptionStatus } from './api';

export function PrescriptionList({
  prescriptions,
  canManage = false,
}: {
  prescriptions: Prescription[];
  canManage?: boolean;
}) {
  const update = useUpdatePrescriptionStatus();
  if (!prescriptions.length) {
    return <EmptyState icon={Pill} title="No prescriptions yet" />;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {prescriptions.map((p) => (
        <li
          key={p.id}
          className="flex items-start justify-between gap-4 px-5 py-4"
          data-testid="prescription-row"
        >
          <div className="flex gap-3">
            <div className="mt-0.5 rounded-lg bg-brand-50 p-2 text-brand-600">
              <Pill className="size-4" aria-hidden />
            </div>
            <div>
              <p className="font-medium">{p.drug}</p>
              <p className="text-sm text-slate-600">{p.dosage}</p>
              {p.instructions && <p className="mt-1 text-sm text-slate-500">{p.instructions}</p>}
              <p className="mt-1 text-xs text-slate-400">
                Prescribed {formatDate(p.createdAt)} · {p.hospital.name}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <Badge tone={p.status === 'ACTIVE' ? 'success' : 'neutral'}>
              {p.status === 'ACTIVE' ? 'Active' : 'Completed'}
            </Badge>
            {canManage && p.status === 'ACTIVE' && (
              <Button
                size="sm"
                variant="ghost"
                disabled={update.isPending}
                onClick={() =>
                  update.mutate(
                    { id: p.id, status: 'COMPLETED' },
                    { onSuccess: () => toast.success('Prescription marked as completed') },
                  )
                }
              >
                Mark completed
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
