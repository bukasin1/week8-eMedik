import { cn } from '@/lib/utils';

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect
          width="32"
          height="32"
          rx="8"
          className={inverted ? 'fill-white' : 'fill-brand-600'}
        />
        <path
          d="M13 7h6v6h6v6h-6v6h-6v-6H7v-6h6z"
          className={inverted ? 'fill-brand-700' : 'fill-white'}
        />
      </svg>
      <span
        className={cn(
          'text-lg font-semibold tracking-tight',
          inverted ? 'text-white' : 'text-slate-900',
        )}
      >
        eMedik
      </span>
    </span>
  );
}
