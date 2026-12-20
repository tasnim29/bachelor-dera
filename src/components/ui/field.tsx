import type { ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; name: string; hint?: string };

export function Field({ label, hint, name, className = "", ...input }: Props) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div>
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-describedby={hintId}
        className={`mt-1.5 block min-h-12 w-full rounded-lg border-2 border-ink/25 bg-white px-3.5 text-lg focus:border-peacock ${className}`}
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
    <p role="alert" className="font-semibold text-vermilion empty:hidden">
      {children}
    </p>
  );
}
