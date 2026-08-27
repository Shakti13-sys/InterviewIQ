import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Badge({
  children,
  className,
  color = 'default',
}: {
  children: ReactNode;
  className?: string;
  color?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'attention' | 'critical' | 'behavioral';
}) {
  const colors: Record<string, string> = {
    default: 'bg-[var(--c-hover-overlay)] text-[var(--c-text-2)] border-[var(--c-border)]',
    primary: 'bg-[#19B8B5]/12 text-[#19B8B5] border-[#19B8B5]/25',
    secondary: 'bg-[#67E8F9]/10 text-[#67E8F9] border-[#67E8F9]/20',
    success: 'bg-[#6EE7B7]/10 text-[#6EE7B7] border-[#6EE7B7]/20',
    warning: 'bg-[#FBBF24]/10 text-[#FBBF24] border-[#FBBF24]/20',
    attention: 'bg-[#FB923C]/10 text-[#FB923C] border-[#FB923C]/20',
    critical: 'bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/20',
    behavioral: 'bg-[#A78BFA]/10 text-[#A78BFA] border-[#A78BFA]/20',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-medium',
        colors[color],
        className,
      )}
    >
      {children}
    </span>
  );
}
