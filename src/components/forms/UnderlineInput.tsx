import { useId, type ComponentPropsWithRef } from 'react';

interface UnderlineInputProps extends ComponentPropsWithRef<'input'> {
  label?: string;
  counter?: number;
}

export function UnderlineInput({ label, counter, id, required, value, className = '', ...props }: UnderlineInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const input = <input
        {...props}
        id={inputId}
        value={value}
        required={required}
        className={`block h-8 w-full min-w-0 rounded-none border-0 border-b border-slate-300 bg-transparent px-0 py-1 text-[13px] leading-5 text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-0 focus:shadow-[0_1px_0_#2563eb] aria-invalid:!border-rose-500 aria-invalid:focus:!shadow-[0_1px_0_#f43f5e] disabled:cursor-not-allowed disabled:border-dashed disabled:text-slate-500 ${className}`}
      />;

  if (!label) return input;

  return <div className="min-w-0">
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={inputId} className="text-xs font-medium leading-4 text-slate-600">
        {label}{required && <span className="ml-0.5 text-rose-600" aria-hidden="true">*</span>}
      </label>
      {counter !== undefined && (
        <span className="shrink-0 text-xs tabular-nums text-slate-500">{String(value ?? '').length}/{counter}</span>
      )}
    </div>
    {input}
  </div>;
}
