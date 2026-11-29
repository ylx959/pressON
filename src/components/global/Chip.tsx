import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** Filter chip (design-system §12.6): black when pressed, muted gray otherwise. */
export function Chip({
  pressed,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-caption font-medium transition-colors duration-140 [&_svg]:size-3.5',
        pressed ? 'bg-surface-inverse text-text-inverse' : 'bg-surface-subtle text-text-secondary-on-subtle hover:text-text-primary',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Segmented control for mutually exclusive views. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md bg-surface-subtle p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-7 rounded-[5px] px-3 text-caption font-medium transition-[background-color,color,box-shadow] duration-200',
            value === o.value
              ? 'bg-surface-raised text-text-primary inset-shadow-hairline'
              : 'text-text-secondary-on-subtle hover:text-text-primary',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
