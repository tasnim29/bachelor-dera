import type { ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; name: string; hint?: string };

export function Field({ label, hint, name, className = "", ...input }: Props) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-describedby={hintId}
        className={`mt-1.5 block min-h-11 w-full rounded-control border border-control bg-surface px-3 text-base transition-shadow outline-none focus:border-accent focus:ring-3 focus:ring-accent/25 ${className}`}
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

export function FormError({ children }: { children?: string | null }) {
  return (
    <p role="alert" className="text-sm font-medium text-danger empty:hidden">
      {children}
    </p>
  );
}
