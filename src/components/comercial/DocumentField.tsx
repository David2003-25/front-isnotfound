import { useId, type ComponentPropsWithRef } from 'react';
import { UnderlineSelect } from '../forms/UnderlineSelect';
import type { SingleSelectProps } from '../ui/SingleSelect';

const control = 'w-full min-w-0 rounded-none border-0 border-b border-slate-300 bg-transparent px-0 py-2.5 text-[13px] text-slate-900 outline-none focus:border-[#004AC6] disabled:opacity-60';

export function DocumentInput({ label, className = '', id, ...props }: ComponentPropsWithRef<'input'> & { label?: string }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const input = <input {...props} id={fieldId} className={`${control} ${className}`}/>;
  return label ? <div className="min-w-0">
    <label htmlFor={fieldId} className="block text-xs font-medium text-slate-700">{label}</label>
    {input}
  </div> : input;
}

export function DocumentSelect({ className = '', ...props }: SingleSelectProps & { label: string }) {
  return <UnderlineSelect {...props} className={`h-10 ${className}`}/>;
}
