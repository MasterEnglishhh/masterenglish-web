import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface FieldRenderProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

export interface FieldProps {
  id?: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  className?: string;
  children: ReactNode | ((controlProps: FieldRenderProps) => ReactNode);
}

export function Field({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={fieldId} className="block text-sm font-extrabold text-ink">
        {label}
        {required ? <span className="ml-1 text-danger" aria-hidden="true">*</span> : null}
      </label>
      {typeof children === "function"
        ? children({
            id: fieldId,
            "aria-invalid": Boolean(error),
            ...(describedBy ? { "aria-describedby": describedBy } : {}),
          })
        : children}
      {hint && (
        <p id={hintId} className="m-0 text-xs font-semibold text-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <small id={errorId} role="alert" className="block text-[13px] font-bold text-danger">
          {error}
        </small>
      )}
    </div>
  );
}
