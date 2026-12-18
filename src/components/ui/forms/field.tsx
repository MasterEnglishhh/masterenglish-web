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
      <label
        htmlFor={fieldId}
        className="text-ink block text-sm font-extrabold"
      >
        {label}
        {required ? (
          <span className="text-danger ml-1" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {typeof children === "function"
        ? children({
            id: fieldId,
            "aria-invalid": Boolean(error),
            ...(describedBy ? { "aria-describedby": describedBy } : {}),
          })
        : children}
      {hint && (
        <p id={hintId} className="text-text-muted m-0 text-xs font-semibold">
          {hint}
        </p>
      )}
      {error && (
        <small
          id={errorId}
          role="alert"
          className="text-danger block text-[13px] font-bold"
        >
          {error}
        </small>
      )}
    </div>
  );
}
