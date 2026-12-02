import { Link } from 'react-router';
import {
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  Pill,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/layout/Logo';
import { useSession } from '@/features/auth/api';

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'Appointments',
    body: 'Patients request visits; hospitals confirm, decline or complete them with a clear status workflow.',
  },
  {
    icon: ClipboardList,
    title: 'Medical reports',
    body: 'Vitals, blood group, genotype and screening results recorded by the hospital and visible to the patient.',
  },
  {
    icon: Pill,
    title: 'Prescriptions',
    body: 'Hospitals prescribe medication with dosage and instructions; patients always see what is active.',
  },
  {
    icon: MessageSquare,
    title: 'Real-time chat',
    body: 'Secure patient–hospital messaging over WebSockets with history and pagination.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-based access',
    body: 'Every record is scoped to its patient and hospital. httpOnly session cookies, hashed passwords.',
  },
  {
    icon: Stethoscope,
    title: 'Built for both sides',
    body: 'Separate, purpose-built workspaces for patients and hospital staff.',
  },
];

export function LandingPage() {
  const { data: user } = useSession();
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? (
            <Button asChild>
              <Link to="/app">Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/register/patient">Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </header>
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-24 text-center sm:px-6 sm:pt-24">
        <p className="mb-4 inline-flex rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700">
          Hospital & patient portal
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-6xl">
          Simpler interactions between hospitals and patients
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
          eMedik brings appointments, medical records, prescriptions and messaging into one place,
          for patients and for the hospitals that care for them.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link to="/register/patient">I&apos;m a patient</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link to="/register/hospital">Register a hospital</Link>
          </Button>
        </div>
        <p className="mt-4 text-sm text-slate-500">
          Just looking?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            Sign in with a demo account
          </Link>
          .
        </p>
      </section>
      <section className="border-t border-slate-100 bg-slate-50 py-20">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 inline-flex rounded-lg bg-brand-50 p-2.5 text-brand-600">
                <Icon className="size-5" aria-hidden />
              </div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-sm text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} eMedik. A portfolio project, not for real patient data.
      </footer>
    </div>
  );
}
