import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/components/layout/Logo';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 to-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="w-fit">
          <Logo inverted />
        </Link>
        <div className="max-w-md">
          <p className="text-3xl leading-tight font-semibold">
            Healthcare that keeps patients and hospitals on the same page.
          </p>
          <p className="mt-4 text-brand-100">
            Book appointments, view medical reports and prescriptions, and message your care team in
            real time.
          </p>
        </div>
        <p className="text-sm text-brand-200">© {new Date().getFullYear()} eMedik</p>
        <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-white/5" />
      </aside>
      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-block lg:hidden">
            <Logo />
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 mb-8 text-sm text-slate-500">{subtitle}</p>
          {children}
          <div className="mt-8 text-center text-sm text-slate-600">{footer}</div>
        </div>
      </main>
    </div>
  );
}
