import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const controlClass =
  'w-full min-h-[44px] rounded-input border border-ink/20 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/20';

export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
        {required && <span className="ml-1 text-danger" aria-hidden="true">*</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink/65">{hint}</span>
      ) : null}
    </label>
  );
}

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${controlClass} ${className}`} />;
}

export function TextArea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${controlClass} min-h-[96px] ${className}`} />;
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${controlClass} ${className}`} />;
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
      <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="flex h-5 w-5 items-center justify-center rounded border border-ink/45 bg-white peer-checked:border-pine peer-checked:bg-pine peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brass"
        >
          {checked && <span className="h-2.5 w-1.5 rotate-45 border-b-2 border-r-2 border-white" />}
        </span>
      </span>
      {label}
    </label>
  );
}

export function CheckboxTile({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="flex h-5 w-5 items-center justify-center rounded border border-ink/45 bg-white peer-checked:border-pine peer-checked:bg-pine peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brass"
      >
        {checked && <span className="h-2.5 w-1.5 rotate-45 border-b-2 border-r-2 border-white" />}
      </span>
    </label>
  );
}

export function FeedbackBanner({
  tone,
  children,
  onDismiss,
}: {
  tone: 'success' | 'error' | 'warning';
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const styles = {
    success: 'border-pine/30 bg-mint/60 text-ink',
    error: 'border-danger/40 bg-error-soft text-danger',
    warning: 'border-brass/50 bg-callout text-ink',
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start justify-between gap-3 rounded-input border px-4 py-3 text-sm ${styles}`}>
      <div className="min-w-0">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-mr-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-input text-lg leading-none hover:bg-ink/5"
        >
          ×
        </button>
      )}
    </div>
  );
}
