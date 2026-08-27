import { type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CardProps extends HTMLMotionProps<'div'> {
  hover?: boolean;
  glass?: boolean;
  children: ReactNode;
}

export function Card({ hover, glass, className, children, ...props }: CardProps) {
  return (
    <motion.div
      className={cn(
        'rounded-xl border border-[var(--c-border-subtle)] shadow-card',
        glass ? 'glass-teal' : 'bg-[var(--c-card)]',
        hover && 'transition-colors hover:border-[var(--c-border-strong)]',
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
