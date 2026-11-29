import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-surface-inverse text-text-inverse hover:opacity-[0.82] disabled:opacity-40',
  secondary:
    'bg-surface-panel text-text-primary inset-shadow-default hover:inset-shadow-strong disabled:text-text-tertiary',
  ghost: 'text-text-primary hover:bg-surface-subtle disabled:text-text-tertiary',
  danger: 'bg-danger-bg text-danger-fg hover:inset-shadow-default disabled:opacity-40',
};

const SIZES: Record<Size, string> = {
  sm: 'h-7 px-2.5 text-caption gap-1.5',
  md: 'h-8 px-3 text-body-sm gap-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap transition-[opacity,background-color,box-shadow] duration-140 ease-out disabled:cursor-not-allowed [&_svg]:size-4 [&_svg]:shrink-0',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});

export function IconButton({
  label,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-icon-default inset-shadow-default transition-shadow duration-140 hover:inset-shadow-strong disabled:opacity-40 [&_svg]:size-4',
        className,
      )}
      {...props}
    />
  );
}
