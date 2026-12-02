import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Search, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/ui/states';
import { ageFrom, initials, titleCase } from '@/lib/utils';
import { usePatients } from './api';

export function PatientsPage() {
  const [search, setSearch] = useState('');
  const deferred = useDeferredValue(search.trim());
  const patients = usePatients(deferred);

  return (
    <>
      <PageHeader title="Patients" description="Everyone registered with your hospital." />
      <Card>
        <div className="border-b border-slate-100 px-5 py-3">
          <div className="relative max-w-sm">
            <Search
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <Input
              type="search"
              placeholder="Search by name, reference or email"
              aria-label="Search patients"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {patients.isPending ? (
          <LoadingState />
        ) : patients.isError ? (
          <ErrorState message={patients.error.message} onRetry={() => patients.refetch()} />
        ) : patients.data.length ? (
          <ul className="divide-y divide-slate-100">
            {patients.data.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/app/patients/${p.id}`}
                  className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                    {initials(p.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="truncate text-sm text-slate-500">
                      {p.referenceId} · {titleCase(p.gender)} · {ageFrom(p.dateOfBirth)} yrs
                    </p>
                  </div>
                  <span className="hidden text-sm text-slate-500 md:block">{p.email}</span>
                  <ChevronRight className="size-4 text-slate-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Users}
            title={deferred ? 'No matching patients' : 'No patients yet'}
            description={
              deferred
                ? 'Try a different search.'
                : 'Patients appear here once they register with your hospital.'
            }
          />
        )}
      </Card>
    </>
  );
}
