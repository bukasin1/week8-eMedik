import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router';
import { loginSchema, type LoginInput } from '@emedik/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/ui/form-field';
import { ApiError } from '@/lib/api';
import { AuthLayout } from './AuthLayout';
import { useLogin } from './api';

const DEMO_ACCOUNTS = [
  { label: 'Demo patient', email: 'demo.patient@emedik.dev' },
  { label: 'Demo hospital', email: 'demo.hospital@emedik.dev' },
];
const DEMO_PASSWORD = 'Password123';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const submit = (input: LoginInput) =>
    login.mutate(input, {
      onSuccess: () => navigate((location.state as { from?: string })?.from ?? '/app'),
    });

  const serverError =
    login.error instanceof ApiError
      ? login.error.message
      : login.error
        ? 'Something went wrong'
        : null;

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your patient or hospital account."
      footer={
        <>
          New to eMedik?{' '}
          <Link to="/register/patient" className="font-medium text-brand-700 hover:underline">
            Register as a patient
          </Link>{' '}
          or{' '}
          <Link to="/register/hospital" className="font-medium text-brand-700 hover:underline">
            a hospital
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {serverError}
          </div>
        )}
        <FormField label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" {...register('email')} />
        </FormField>
        <FormField label="Password" error={errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register('password')} />
        </FormField>
        <Button type="submit" className="w-full" loading={login.isPending}>
          Sign in
        </Button>
      </form>

      <div className="mt-8 rounded-lg border border-dashed border-slate-300 p-4">
        <p className="mb-3 text-xs font-medium tracking-wide text-slate-500 uppercase">
          Try it with a demo account
        </p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <Button
              key={account.email}
              variant="secondary"
              size="sm"
              disabled={login.isPending}
              onClick={() => submit({ email: account.email, password: DEMO_PASSWORD })}
            >
              {account.label}
            </Button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
