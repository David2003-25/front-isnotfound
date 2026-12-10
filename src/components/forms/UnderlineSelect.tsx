import { useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

interface UnderlineSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly { value: string; label: string }[];
}

export function UnderlineSelect({ label, options, id, required, className = '', ...props }: UnderlineSelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <div className="min-w-0">
      <label htmlFor={fieldId} className="block text-xs font-medium leading-4 text-slate-600">
        {label}{required && <span className="ml-0.5 text-rose-600" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <select {...props} id={fieldId} required={required}
          className={`block h-8 w-full min-w-0 appearance-none rounded-none border-0 border-b border-slate-300 bg-transparent py-1 pl-0 pr-6 text-[13px] leading-5 text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-0 focus:shadow-[0_1px_0_#2563eb] disabled:cursor-not-allowed disabled:border-dashed disabled:text-slate-500 ${className}`}>
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-slate-500" />
      </div>
    </div>
  );
}
