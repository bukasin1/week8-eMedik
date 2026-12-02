import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router';
import { GENDERS, registerPatientSchema } from '@emedik/shared';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { FormField } from '@/components/ui/form-field';
import { applyServerErrors } from '@/lib/forms';
import { titleCase } from '@/lib/utils';
import { AuthLayout } from './AuthLayout';
import { useHospitals, useRegisterPatient } from './api';

type FormValues = z.input<typeof registerPatientSchema>;

export function RegisterPatientPage() {
  const navigate = useNavigate();
  const hospitals = useHospitals();
  const registerPatient = useRegisterPatient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(registerPatientSchema) });

  const submit = (values: FormValues) =>
    registerPatient.mutate(registerPatientSchema.parse(values), {
      onSuccess: () => navigate('/app'),
      onError: (err) => applyServerErrors(err, setError),
    });

  return (
    <AuthLayout
      title="Create a patient account"
      subtitle="Register with your hospital to manage appointments and records."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <FormField label="Full name" error={errors.name?.message} className="sm:col-span-2">
          <Input autoComplete="name" {...register('name')} />
        </FormField>
        <FormField label="Email" error={errors.email?.message} className="sm:col-span-2">
          <Input type="email" autoComplete="email" {...register('email')} />
        </FormField>
        <FormField label="Date of birth" error={errors.dateOfBirth?.message}>
          <Input type="date" {...register('dateOfBirth')} />
        </FormField>
        <FormField label="Gender" error={errors.gender?.message}>
          <Select defaultValue="" {...register('gender')}>
            <option value="" disabled>
              Select…
            </option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {titleCase(g)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Phone" error={errors.phone?.message}>
          <Input type="tel" autoComplete="tel" {...register('phone')} />
        </FormField>
        <FormField label="Hospital" error={errors.hospitalId?.message}>
          <Select defaultValue="" disabled={hospitals.isPending} {...register('hospitalId')}>
            <option value="" disabled>
              {hospitals.isPending ? 'Loading…' : 'Select…'}
            </option>
            {hospitals.data?.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Password"
          error={errors.password?.message}
          hint="At least 8 characters with a letter and a number."
          className="sm:col-span-2"
        >
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </FormField>
        <Button type="submit" className="sm:col-span-2" loading={registerPatient.isPending}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
