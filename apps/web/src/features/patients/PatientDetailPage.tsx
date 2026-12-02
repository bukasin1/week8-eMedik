import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ClipboardList, FilePlus2, MessageSquare, Pill } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { AppointmentList } from '@/features/appointments/AppointmentList';
import { useAppointments } from '@/features/appointments/api';
import { useStartConversation } from '@/features/chat/api';
import { NewPrescriptionDialog } from '@/features/records/NewPrescriptionDialog';
import { NewReportDialog } from '@/features/records/NewReportDialog';
import { PrescriptionList } from '@/features/records/PrescriptionList';
import { ReportCard } from '@/features/records/ReportCard';
import { usePrescriptions, useReports } from '@/features/records/api';
import { ageFrom, formatDate, initials, titleCase } from '@/lib/utils';
import { usePatient } from './api';

export function PatientDetailPage() {
  const { patientId = '' } = useParams();
  const navigate = useNavigate();
  const patient = usePatient(patientId);
  const reports = useReports(patientId);
  const prescriptions = usePrescriptions({ patientId });
  const appointments = useAppointments({ patientId, when: 'upcoming' });
  const startConversation = useStartConversation();
  const [dialog, setDialog] = useState<'report' | 'prescription' | null>(null);

  if (patient.isPending) return <LoadingState />;
  if (patient.isError) return <ErrorState message={patient.error.message} />;
  const p = patient.data;

  return (
    <>
      <Link
        to="/app/patients"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" /> All patients
      </Link>
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-6 py-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-700">
              {initials(p.name)}
            </div>
            <div>
              <h1 className="text-xl font-semibold">{p.name}</h1>
              <p className="text-sm text-slate-500">
                {p.referenceId} · {titleCase(p.gender)} · {ageFrom(p.dateOfBirth)} yrs (born{' '}
                {formatDate(p.dateOfBirth)})
              </p>
              <p className="text-sm text-slate-500">
                {p.email} · {p.phone}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setDialog('report')}>
              <FilePlus2 /> Add report
            </Button>
            <Button variant="secondary" onClick={() => setDialog('prescription')}>
              <Pill /> Prescribe
            </Button>
            <Button
              loading={startConversation.isPending}
              onClick={() =>
                startConversation.mutate(p.id, {
                  onSuccess: (c) => navigate(`/app/messages/${c.id}`),
                })
              }
            >
              <MessageSquare /> Message
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>Medical reports</CardTitle>
            </CardHeader>
            <div className="divide-y divide-slate-100">
              {reports.isPending ? (
                <LoadingState />
              ) : reports.data?.length ? (
                reports.data.map((r) => <ReportCard key={r.id} report={r} />)
              ) : (
                <EmptyState icon={ClipboardList} title="No reports yet" />
              )}
            </div>
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming appointments</CardTitle>
            </CardHeader>
            {appointments.isPending ? (
              <LoadingState />
            ) : (
              <AppointmentList
                appointments={appointments.data ?? []}
                viewer="HOSPITAL"
                emptyTitle="Nothing scheduled"
              />
            )}
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Prescriptions</CardTitle>
            </CardHeader>
            {prescriptions.isPending ? (
              <LoadingState />
            ) : (
              <PrescriptionList prescriptions={prescriptions.data ?? []} canManage />
            )}
          </Card>
        </div>
      </div>

      <NewReportDialog
        key={`report-${p.id}`}
        patientId={p.id}
        patientName={p.name}
        open={dialog === 'report'}
        onOpenChange={(o) => setDialog(o ? 'report' : null)}
      />
      <NewPrescriptionDialog
        key={`prescription-${p.id}`}
        patientId={p.id}
        patientName={p.name}
        open={dialog === 'prescription'}
        onOpenChange={(o) => setDialog(o ? 'prescription' : null)}
      />
    </>
  );
}
