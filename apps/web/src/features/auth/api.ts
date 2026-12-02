import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  HospitalSummary,
  LoginInput,
  RegisterHospitalInput,
  RegisterPatientInput,
  SessionUser,
} from '@emedik/shared';
import { api, ApiError } from '@/lib/api';
import { disconnectSocket } from '@/lib/socket';

export const sessionKey = ['session'] as const;

export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: async () => {
      try {
        return (await api.get<{ user: SessionUser }>('/auth/me')).user;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: Infinity,
  });
}

/** Returns the signed-in user; only use beneath <RequireAuth>. */
export function useUser(): SessionUser {
  const { data } = useSession();
  if (!data) throw new Error('useUser called outside an authenticated route');
  return data;
}

function useSessionMutation<TInput>(path: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => api.post<{ user: SessionUser }>(path, input),
    onSuccess: ({ user }) => {
      queryClient.clear();
      queryClient.setQueryData(sessionKey, user);
    },
  });
}

export const useLogin = () => useSessionMutation<LoginInput>('/auth/login');
export const useRegisterPatient = () =>
  useSessionMutation<RegisterPatientInput>('/auth/register/patient');
export const useRegisterHospital = () =>
  useSessionMutation<RegisterHospitalInput>('/auth/register/hospital');

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    onSuccess: () => {
      disconnectSocket();
      queryClient.clear();
      queryClient.setQueryData(sessionKey, null);
    },
  });
}

export function useHospitals() {
  return useQuery({
    queryKey: ['hospitals'],
    queryFn: async () => (await api.get<{ items: HospitalSummary[] }>('/hospitals')).items,
  });
}
