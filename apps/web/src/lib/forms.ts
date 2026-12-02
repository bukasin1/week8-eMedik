import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError } from './api';

/** Maps API validation errors onto form fields; falls back to a toast. */
export function applyServerErrors<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
) {
  if (err instanceof ApiError && err.details && Object.keys(err.details).length) {
    for (const [field, messages] of Object.entries(err.details)) {
      setError(field as Path<T>, { type: 'server', message: messages[0] });
    }
    return;
  }
  toast.error(err instanceof Error ? err.message : 'Something went wrong');
}
