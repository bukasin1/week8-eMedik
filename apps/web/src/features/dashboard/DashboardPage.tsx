import { useState } from 'react';
import { Link } from 'react-router';
import {
  CalendarClock,
  CalendarPlus,
  ClipboardList,
  HeartPulse,
  Hourglass,
  Pill,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/states';
import { useUser } from '@/features/auth/api';
import { AppointmentList } from '@/features/appointments/AppointmentList';
import { BookAppointmentDialog } from '@/features/appointments/BookAppointmentDialog';
import { useAppointments } from '@/features/appointments/api';
import { useHospitalStats } from '@/features/patients/api';
import { PrescriptionList } from '@/features/records/PrescriptionList';
import { ReportCard } from '@/features/records/ReportCard';
import { usePrescriptions, useReports } from '@/features/records/api';
import { StatCard } from './StatCard';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export function DashboardPage() {
  const user = useUser();
  return user.role === 'PATIENT' ? (
    <PatientDashboard
      name={user.patient.name}
      referenceId={user.patient.referenceId}
      hospitalName={user.patient.hospital.name}
    />
  ) : (
    <HospitalDashboard name={user.hospital.name} />
  );
}

function PatientDashboard({
  name,
  referenceId,
  hospitalName,
}: {
  name: string;
  referenceId: string;
  hospitalName: string;
}) {
  const [booking, setBooking] = useState(false);
  const appointments = useAppointments({ when: 'upcoming' });
  const prescriptions = usePrescriptions({ status: 'ACTIVE' });
  const reports = useReports();
  const latest = reports.data?.[0];

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${name.split(' ')[0]}`}
        description={`Patient ID ${referenceId} · ${hospitalName}`}
        actions={
          <Button onClick={() => setBooking(true)}>
            <CalendarPlus /> Book appointment
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Upcoming appointments</CardTitle>
            <Link
              to="/app/appointments"
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          {appointments.isPending ? (
            <LoadingState />
          ) : (
            <AppointmentList
              appointments={(appointments.data ?? []).slice(0, 4)}
              viewer="PATIENT"
              emptyTitle="No upcoming appointments"
              emptyDescription="Book a visit and your hospital will confirm it."
            />
          )}
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Active prescriptions</CardTitle>
            <Link
              to="/app/prescriptions"
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          {prescriptions.isPending ? (
            <LoadingState />
          ) : (
            <PrescriptionList prescriptions={prescriptions.data ?? []} />
          )}
        </Card>
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HeartPulse className="size-4 text-brand-600" /> Latest medical report
            </CardTitle>
            <Link to="/app/records" className="text-sm font-medium text-brand-700 hover:underline">
              All records
            </Link>
          </CardHeader>
          {reports.isPending ? (
            <LoadingState />
          ) : latest ? (
            <ReportCard report={latest} />
          ) : (
            <EmptyState icon={ClipboardList} title="No reports yet" />
          )}
        </Card>
      </div>
      <BookAppointmentDialog open={booking} onOpenChange={setBooking} hospitalName={hospitalName} />
    </>
  );
}

function HospitalDashboard({ name }: { name: string }) {
  const stats = useHospitalStats();
  const pending = useAppointments({ status: 'PENDING', when: 'upcoming' });
  const confirmed = useAppointments({ status: 'CONFIRMED', when: 'upcoming' });

  return (
    <>
      <PageHeader title={greeting()} description={name} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Patients" value={stats.data?.patients ?? '–'} icon={Users} />
        <StatCard
          label="Pending requests"
          value={stats.data?.pendingAppointments ?? '–'}
          icon={Hourglass}
        />
        <StatCard
          label="Appointments today"
          value={stats.data?.todaysAppointments ?? '–'}
          icon={CalendarClock}
        />
        <StatCard
          label="Active prescriptions"
          value={stats.data?.activePrescriptions ?? '–'}
          icon={Pill}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Requests awaiting review</CardTitle>
          </CardHeader>
          {pending.isPending ? (
            <LoadingState />
          ) : (
            <AppointmentList
              appointments={pending.data ?? []}
              viewer="HOSPITAL"
              emptyTitle="You're all caught up"
            />
          )}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Confirmed schedule</CardTitle>
            <Link
              to="/app/appointments"
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          {confirmed.isPending ? (
            <LoadingState />
          ) : (
            <AppointmentList
              appointments={(confirmed.data ?? []).slice(0, 5)}
              viewer="HOSPITAL"
              emptyTitle="Nothing scheduled"
            />
          )}
        </Card>
      </div>
    </>
  );
}
