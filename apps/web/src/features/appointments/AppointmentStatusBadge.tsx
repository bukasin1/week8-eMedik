import type { AppointmentStatus } from '@emedik/shared';
import { Badge } from '@/components/ui/badge';
import { titleCase } from '@/lib/utils';

const TONES = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  COMPLETED: 'success',
  DECLINED: 'danger',
  CANCELLED: 'neutral',
} as const;

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  return <Badge tone={TONES[status]}>{titleCase(status)}</Badge>;
}
