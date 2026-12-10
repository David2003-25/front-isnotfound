import { useId, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react';

const control = 'w-full min-w-0 rounded-none border-0 border-b border-slate-300 bg-transparent px-0 py-2.5 text-[13px] text-slate-900 outline-none focus:border-[#004AC6] disabled:opacity-60';

export function DocumentInput({ label, className = '', id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const input = <input {...props} id={fieldId} className={`${control} ${className}`}/>;
  return label ? <div className="min-w-0">
    <label htmlFor={fieldId} className="block text-xs font-medium text-slate-700">{label}</label>
    {input}
  </div> : input;
}

export function DocumentSelect({ label, options, id, ...props }: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: readonly { value: string; label: string }[];
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <div className="min-w-0">
    <label htmlFor={fieldId} className="block text-xs font-medium text-slate-700">{label}</label>
    <select {...props} id={fieldId} className={control}>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  </div>;
}
