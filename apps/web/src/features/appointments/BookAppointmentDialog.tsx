import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { applyServerErrors } from '@/lib/forms';
import { useCreateAppointment } from './api';

const DURATIONS = [15, 30, 45, 60] as const;

const formSchema = z
  .object({
    reason: z.string().trim().min(1, 'Tell the hospital why you are coming in').max(500),
    date: z.string().min(1, 'Pick a date'),
    time: z.string().min(1, 'Pick a time'),
    duration: z.coerce.number().int().positive(),
  })
  .refine((v) => new Date(`${v.date}T${v.time}`) > new Date(), {
    message: 'Appointment must be in the future',
    path: ['time'],
  });
type FormValues = z.input<typeof formSchema>;

export function BookAppointmentDialog({
  open,
  onOpenChange,
  hospitalName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hospitalName: string;
}) {
  const create = useCreateAppointment();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { duration: 30 } });

  const submit = (values: FormValues) => {
    const parsed = formSchema.parse(values);
    const startsAt = new Date(`${parsed.date}T${parsed.time}`);
    const endsAt = new Date(startsAt.getTime() + parsed.duration * 60_000);
    create.mutate(
      { reason: parsed.reason, startsAt, endsAt },
      {
        onSuccess: () => {
          toast.success('Appointment requested. The hospital will confirm shortly.');
          reset();
          onOpenChange(false);
        },
        onError: (err) =>
          applyServerErrors(err, (field, error) => {
            const target = field === 'startsAt' || field === 'endsAt' ? 'time' : 'reason';
            setError(target, error);
          }),
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Book an appointment"
      description={`Request a visit at ${hospitalName}.`}
    >
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-3" noValidate>
        <FormField
          label="Reason for visit"
          error={errors.reason?.message}
          className="sm:col-span-3"
        >
          <Textarea placeholder="e.g. Recurring headaches" {...register('reason')} />
        </FormField>
        <FormField label="Date" error={errors.date?.message}>
          <Input type="date" min={new Date().toISOString().slice(0, 10)} {...register('date')} />
        </FormField>
        <FormField label="Time" error={errors.time?.message}>
          <Input type="time" step={900} {...register('time')} />
        </FormField>
        <FormField label="Duration" error={errors.duration?.message}>
          <Select {...register('duration')}>
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d} min
              </option>
            ))}
          </Select>
        </FormField>
        <div className="flex justify-end gap-2 sm:col-span-3">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Request appointment
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
