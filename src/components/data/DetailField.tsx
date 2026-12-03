import type { ReactNode } from 'react';

export function DetailField({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium text-on-surface-variant">{label}</p>
      <p className="break-words text-sm text-on-surface">{value == null || value === '' ? '—' : value}</p>
    </div>
  );
}
