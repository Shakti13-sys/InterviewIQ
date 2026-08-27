import { type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-[#19B8B5] text-[#07141D] font-semibold hover:bg-[#2BCDCB] shadow-[0_2px_16px_-2px_rgba(25,184,181,0.25)]',
  secondary:
    'bg-[#67E8F9]/10 text-[#67E8F9] border border-[#67E8F9]/20 hover:bg-[#67E8F9]/15',
  ghost: 'text-[var(--c-text-2)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)]',
  outline:
    'border border-[var(--c-border)] text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] hover:border-[var(--c-border-strong)]',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3.5 text-[13px] rounded-lg gap-1.5',
  md: 'h-10 px-5 text-sm rounded-lg gap-2',
  lg: 'h-12 px-6 text-sm rounded-xl gap-2.5',
};

export function Button({ variant = 'primary', size = 'md', className, children, ...props }: ButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors focus-ring disabled:opacity-40 disabled:pointer-events-none select-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
