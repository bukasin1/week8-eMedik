import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { APPOINTMENT_STATUSES, type AppointmentStatus } from '@emedik/shared';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingState, PageHeader } from '@/components/ui/states';
import { useUser } from '@/features/auth/api';
import { cn, titleCase } from '@/lib/utils';
import { AppointmentList } from './AppointmentList';
import { BookAppointmentDialog } from './BookAppointmentDialog';
import { useAppointments } from './api';

const TABS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
] as const;

export function AppointmentsPage() {
  const user = useUser();
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const [status, setStatus] = useState<AppointmentStatus | ''>('');
  const [booking, setBooking] = useState(false);
  const appointments = useAppointments({ when, status: status || undefined });

  return (
    <>
      <PageHeader
        title="Appointments"
        description={
          user.role === 'PATIENT'
            ? 'Request visits and keep track of your schedule.'
            : 'Review requests and manage your schedule.'
        }
        actions={
          user.role === 'PATIENT' && (
            <Button onClick={() => setBooking(true)}>
              <CalendarPlus /> Book appointment
            </Button>
          )
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                role="tab"
                aria-selected={when === tab.value}
                onClick={() => setWhen(tab.value)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  when === tab.value ? 'bg-white shadow-sm' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus | '')}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm"
            >
              <option value="">All</option>
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {appointments.isPending ? (
          <LoadingState />
        ) : appointments.isError ? (
          <ErrorState message={appointments.error.message} onRetry={() => appointments.refetch()} />
        ) : (
          <AppointmentList
            appointments={appointments.data}
            viewer={user.role}
            emptyTitle={when === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'}
            emptyDescription={
              user.role === 'PATIENT' && when === 'upcoming'
                ? 'Book an appointment and your hospital will confirm it.'
                : undefined
            }
          />
        )}
      </Card>
      {user.role === 'PATIENT' && (
        <BookAppointmentDialog
          open={booking}
          onOpenChange={setBooking}
          hospitalName={user.patient.hospital.name}
        />
      )}
    </>
  );
}
