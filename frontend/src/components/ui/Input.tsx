import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-lg bg-[var(--c-input-bg)] border border-[var(--c-border)] px-4 text-sm text-[var(--c-text)] placeholder:text-[var(--c-text-muted)]',
        'transition-all focus:outline-none focus:border-[#19B8B5]/50 focus:ring-2 focus:ring-[#19B8B5]/12',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-lg bg-[var(--c-input-bg)] border border-[var(--c-border)] px-4 py-3 text-sm text-[var(--c-text)] placeholder:text-[var(--c-text-muted)] resize-none',
        'transition-all focus:outline-none focus:border-[#19B8B5]/50 focus:ring-2 focus:ring-[#19B8B5]/12',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function Label({ children, className, htmlFor }: { children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn('block text-xs font-medium text-[var(--c-text-2)] mb-2 tracking-wide', className)}>
      {children}
    </label>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="mt-1.5 text-xs text-[#EF4444]">{children}</p>;
}
