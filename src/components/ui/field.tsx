import { useId, type ComponentProps } from "react";

type Shared = { label: string; name: string; hint?: string };

export const inputStyle =
  "block min-h-12 w-full rounded-control border-2 border-control bg-surface px-3 text-base transition-shadow outline-none focus:border-accent focus:ring-4 focus:ring-accent/20";

export function Field({ label, hint, name, className = "", ...input }: ComponentProps<"input"> & Shared) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-describedby={hintId}
        className={`mt-1.5 ${inputStyle} ${className}`}
        {...input}
      />
      {hint && (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectField({ label, name, children, ...select }: ComponentProps<"select"> & Shared) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <select id={id} name={name} className={`mt-1.5 ${inputStyle}`} {...select}>
        {children}
      </select>
    </div>
  );
}

export function FormError({ children }: { children?: string | null }) {
  return (
    <p role="alert" className="font-bold text-danger empty:hidden">
      {children}
    </p>
  );
}
