import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Appointment, AppointmentStatus, CreateAppointmentInput } from '@emedik/shared';
import { api, qs } from '@/lib/api';

export interface AppointmentFilters {
  when?: 'upcoming' | 'past';
  status?: AppointmentStatus;
  patientId?: string;
}

export function useAppointments(filters: AppointmentFilters = {}) {
  return useQuery({
    queryKey: ['appointments', filters],
    queryFn: async () =>
      (await api.get<{ items: Appointment[] }>(`/appointments${qs({ ...filters })}`)).items,
    // The other party can change a status at any time; keep open lists reasonably fresh.
    refetchInterval: 15_000,
  });
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAppointmentInput) => api.post<Appointment>('/appointments', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['appointments'] }),
  });
}

export function useUpdateAppointmentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      api.patch<Appointment>(`/appointments/${id}/status`, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['hospital-stats'] });
    },
  });
}
