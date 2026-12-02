import { useQuery } from '@tanstack/react-query';
import type { HospitalStats, PatientListItem } from '@emedik/shared';
import { api, qs } from '@/lib/api';

export function usePatients(search: string) {
  return useQuery({
    queryKey: ['patients', { search }],
    queryFn: async () =>
      (await api.get<{ items: PatientListItem[] }>(`/patients${qs({ search })}`)).items,
    placeholderData: (prev) => prev,
  });
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: ['patients', id],
    queryFn: () => api.get<PatientListItem>(`/patients/${id}`),
  });
}

export function useHospitalStats() {
  return useQuery({
    queryKey: ['hospital-stats'],
    queryFn: () => api.get<HospitalStats>('/hospitals/me/stats'),
  });
}
