import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router';
import { registerHospitalSchema, type RegisterHospitalInput } from '@emedik/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/ui/form-field';
import { applyServerErrors } from '@/lib/forms';
import { AuthLayout } from './AuthLayout';
import { useRegisterHospital } from './api';

export function RegisterHospitalPage() {
  const navigate = useNavigate();
  const registerHospital = useRegisterHospital();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterHospitalInput>({ resolver: zodResolver(registerHospitalSchema) });

  const submit = (input: RegisterHospitalInput) =>
    registerHospital.mutate(input, {
      onSuccess: () => navigate('/app'),
      onError: (err) => applyServerErrors(err, setError),
    });

  return (
    <AuthLayout
      title="Register your hospital"
      subtitle="Manage patients, appointments, reports and prescriptions in one place."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <FormField label="Hospital name" error={errors.name?.message} className="sm:col-span-2">
          <Input autoComplete="organization" {...register('name')} />
        </FormField>
        <FormField label="Registration number" error={errors.registrationNumber?.message}>
          <Input {...register('registrationNumber')} />
        </FormField>
        <FormField label="Phone" error={errors.phone?.message}>
          <Input type="tel" autoComplete="tel" {...register('phone')} />
        </FormField>
        <FormField label="Address" error={errors.address?.message} className="sm:col-span-2">
          <Input autoComplete="street-address" {...register('address')} />
        </FormField>
        <FormField label="Email" error={errors.email?.message} className="sm:col-span-2">
          <Input type="email" autoComplete="email" {...register('email')} />
        </FormField>
        <FormField
          label="Password"
          error={errors.password?.message}
          hint="At least 8 characters with a letter and a number."
          className="sm:col-span-2"
        >
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </FormField>
        <Button type="submit" className="sm:col-span-2" loading={registerHospital.isPending}>
          Register hospital
        </Button>
      </form>
    </AuthLayout>
  );
}
