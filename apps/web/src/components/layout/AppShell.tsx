import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import {
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Pill,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@emedik/shared';
import { useLogout, useUser } from '@/features/auth/api';
import { cn, initials } from '@/lib/utils';
import { Logo } from './Logo';

const NAV: Record<Role, { to: string; label: string; icon: LucideIcon }[]> = {
  PATIENT: [
    { to: '/app/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/app/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/app/records', label: 'Medical records', icon: ClipboardList },
    { to: '/app/prescriptions', label: 'Prescriptions', icon: Pill },
    { to: '/app/messages', label: 'Messages', icon: MessageSquare },
  ],
  HOSPITAL: [
    { to: '/app/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/app/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/app/patients', label: 'Patients', icon: Users },
    { to: '/app/messages', label: 'Messages', icon: MessageSquare },
  ],
};

export function AppShell() {
  const user = useUser();
  const logout = useLogout();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const name = user.role === 'PATIENT' ? user.patient.name : user.hospital.name;
  const subtitle = user.role === 'PATIENT' ? user.patient.hospital.name : 'Hospital account';

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo />
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="size-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main">
        {NAV[user.role].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )
            }
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
            {initials(name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-slate-500">{subtitle}</p>
          </div>
          <button
            onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/login') })}
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white lg:block">
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/80 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <Logo />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
