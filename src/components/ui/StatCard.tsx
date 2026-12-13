import { ReactNode } from 'react';

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}

export function StatCard({ icon, label, value, sub, color = 'bg-[var(--primary)]' }: StatCardProps) {
  return (
    <div className="bg-[var(--card)] rounded-2xl p-5 shadow-sm border border-[var(--border)] flex items-start gap-4">
      <div className={`${color} text-white rounded-xl p-3 flex-shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-[var(--muted-foreground)] font-medium">{label}</p>
        <p className="text-2xl font-bold font-[Outfit] text-[var(--foreground)] leading-tight">{value}</p>
        {sub && <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
