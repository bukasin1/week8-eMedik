import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import type { z } from 'zod';
import { BLOOD_GROUPS, GENOTYPES, TEST_RESULTS, createMedicalReportSchema } from '@emedik/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { applyServerErrors } from '@/lib/forms';
import { titleCase } from '@/lib/utils';
import { useCreateReport } from './api';

type FormValues = z.input<typeof createMedicalReportSchema>;

export function NewReportDialog({
  patientId,
  patientName,
  open,
  onOpenChange,
}: {
  patientId: string;
  patientName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useCreateReport();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createMedicalReportSchema),
    defaultValues: { patientId, hivStatus: 'UNKNOWN', hepatitisStatus: 'UNKNOWN' },
  });

  const submit = (values: FormValues) =>
    create.mutate(createMedicalReportSchema.parse(values), {
      onSuccess: () => {
        toast.success('Medical report saved');
        reset();
        onOpenChange(false);
      },
      onError: (err) => applyServerErrors(err, setError),
    });

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New medical report"
      description={`For ${patientName}`}
    >
      <form onSubmit={handleSubmit(submit)} className="grid grid-cols-2 gap-4" noValidate>
        <FormField label="Weight (kg)" error={errors.weightKg?.message}>
          <Input type="number" step="0.1" inputMode="decimal" {...register('weightKg')} />
        </FormField>
        <FormField label="Height (cm)" error={errors.heightCm?.message}>
          <Input type="number" step="0.1" inputMode="decimal" {...register('heightCm')} />
        </FormField>
        <FormField label="Blood group" error={errors.bloodGroup?.message}>
          <Select defaultValue="" {...register('bloodGroup')}>
            <option value="" disabled>
              Select…
            </option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Genotype" error={errors.genotype?.message}>
          <Select defaultValue="" {...register('genotype')}>
            <option value="" disabled>
              Select…
            </option>
            {GENOTYPES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Blood pressure"
          error={errors.bloodPressure?.message}
          hint="e.g. 120/80"
          className="col-span-2"
        >
          <Input placeholder="120/80" {...register('bloodPressure')} />
        </FormField>
        <FormField label="HIV status" error={errors.hivStatus?.message}>
          <Select {...register('hivStatus')}>
            {TEST_RESULTS.map((r) => (
              <option key={r} value={r}>
                {titleCase(r)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Hepatitis status" error={errors.hepatitisStatus?.message}>
          <Select {...register('hepatitisStatus')}>
            {TEST_RESULTS.map((r) => (
              <option key={r} value={r}>
                {titleCase(r)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Clinical notes" error={errors.notes?.message} className="col-span-2">
          <Textarea {...register('notes')} />
        </FormField>
        <div className="col-span-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Save report
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
