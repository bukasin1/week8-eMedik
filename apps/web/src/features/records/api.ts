import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateMedicalReportInput,
  CreatePrescriptionInput,
  MedicalReport,
  Prescription,
  PrescriptionStatus,
} from '@emedik/shared';
import { api, qs } from '@/lib/api';

export function useReports(patientId?: string) {
  return useQuery({
    queryKey: ['reports', { patientId }],
    queryFn: async () =>
      (await api.get<{ items: MedicalReport[] }>(`/reports${qs({ patientId })}`)).items,
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMedicalReportInput) => api.post<MedicalReport>('/reports', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reports'] }),
  });
}

export function usePrescriptions(
  filters: { patientId?: string; status?: PrescriptionStatus } = {},
) {
  return useQuery({
    queryKey: ['prescriptions', filters],
    queryFn: async () =>
      (await api.get<{ items: Prescription[] }>(`/prescriptions${qs({ ...filters })}`)).items,
  });
}

function useInvalidatePrescriptions() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['prescriptions'] });
    void queryClient.invalidateQueries({ queryKey: ['hospital-stats'] });
  };
}

export function useCreatePrescription() {
  const invalidate = useInvalidatePrescriptions();
  return useMutation({
    mutationFn: (input: CreatePrescriptionInput) => api.post<Prescription>('/prescriptions', input),
    onSuccess: invalidate,
  });
}

export function useUpdatePrescriptionStatus() {
  const invalidate = useInvalidatePrescriptions();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PrescriptionStatus }) =>
      api.patch<Prescription>(`/prescriptions/${id}/status`, { status }),
    onSuccess: invalidate,
  });
}
