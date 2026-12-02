import { CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import {
  APPOINTMENT_TRANSITIONS,
  type Appointment,
  type AppointmentStatus,
  type Role,
} from '@emedik/shared';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/states';
import { formatDay, formatTime } from '@/lib/utils';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import { useUpdateAppointmentStatus } from './api';

const ACTION_LABELS: Record<
  AppointmentStatus,
  { label: string; variant: 'primary' | 'secondary' | 'danger' }
> = {
  CONFIRMED: { label: 'Confirm', variant: 'primary' },
  COMPLETED: { label: 'Mark completed', variant: 'secondary' },
  DECLINED: { label: 'Decline', variant: 'secondary' },
  CANCELLED: { label: 'Cancel', variant: 'secondary' },
  PENDING: { label: 'Reopen', variant: 'secondary' },
};

export function AppointmentList({
  appointments,
  viewer,
  emptyTitle = 'No appointments',
  emptyDescription,
}: {
  appointments: Appointment[];
  viewer: Role;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const update = useUpdateAppointmentStatus();

  if (!appointments.length) {
    return <EmptyState icon={CalendarDays} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <ul className="@container divide-y divide-slate-100">
      {appointments.map((a) => {
        const actions = APPOINTMENT_TRANSITIONS[viewer][a.status] ?? [];
        const isEnded = new Date(a.endsAt) < new Date();
        return (
          <li
            key={a.id}
            className="flex flex-col gap-3 px-5 py-4 @xl:flex-row @xl:items-center @xl:justify-between"
            data-testid="appointment-row"
          >
            <div className="flex gap-4">
              <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-slate-50 py-2 text-center">
                <span className="text-xs font-medium text-slate-500 uppercase">
                  {new Date(a.startsAt).toLocaleString('en', { month: 'short' })}
                </span>
                <span className="text-lg leading-none font-semibold">
                  {new Date(a.startsAt).getDate()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{a.reason}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {formatDay(a.startsAt)} · {formatTime(a.startsAt)} – {formatTime(a.endsAt)}
                </p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {viewer === 'HOSPITAL'
                    ? `${a.patient.name} · ${a.patient.referenceId}`
                    : a.hospital.name}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 @xl:justify-end">
              <AppointmentStatusBadge status={a.status} />
              {actions
                .filter((to) => to !== 'COMPLETED' || isEnded || viewer === 'HOSPITAL')
                .map((to) => (
                  <Button
                    key={to}
                    size="sm"
                    variant={ACTION_LABELS[to].variant}
                    disabled={update.isPending}
                    onClick={() =>
                      update.mutate(
                        { id: a.id, status: to },
                        {
                          onSuccess: () => toast.success(`Appointment ${to.toLowerCase()}`),
                          onError: (err) => toast.error(err.message),
                        },
                      )
                    }
                  >
                    {ACTION_LABELS[to].label}
                  </Button>
                ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
