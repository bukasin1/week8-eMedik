import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createPrescriptionSchema, type CreatePrescriptionInput } from '@emedik/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input, Textarea } from '@/components/ui/input';
import { applyServerErrors } from '@/lib/forms';
import { useCreatePrescription } from './api';

export function NewPrescriptionDialog({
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
  const create = useCreatePrescription();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreatePrescriptionInput>({
    resolver: zodResolver(createPrescriptionSchema),
    defaultValues: { patientId },
  });

  const submit = (input: CreatePrescriptionInput) =>
    create.mutate(input, {
      onSuccess: () => {
        toast.success('Prescription sent');
        reset();
        onOpenChange(false);
      },
      onError: (err) => applyServerErrors(err, setError),
    });

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New prescription"
      description={`For ${patientName}`}
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <FormField label="Drug" error={errors.drug?.message}>
          <Input placeholder="e.g. Amoxicillin 500mg" {...register('drug')} />
        </FormField>
        <FormField label="Dosage" error={errors.dosage?.message}>
          <Input
            placeholder="e.g. 1 capsule three times daily for 7 days"
            {...register('dosage')}
          />
        </FormField>
        <FormField label="Instructions (optional)" error={errors.instructions?.message}>
          <Textarea placeholder="e.g. Take after meals" {...register('instructions')} />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Send prescription
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
