import { ReactNode } from 'react';

const variants = {
  default: 'bg-[var(--secondary)] text-[var(--primary)]',
  accent: 'bg-emerald-100 text-emerald-800',
  blue: 'bg-blue-100 text-blue-800',
  yellow: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-800',
};

export function Badge({ children, variant = 'default' }: { children: ReactNode; variant?: keyof typeof variants }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-[Outfit] ${variants[variant]}`}>
      {children}
    </span>
  );
}
