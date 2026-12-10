import React, { forwardRef, useId } from 'react';
import cx from './cx';

// Form controls with a real <label>, hint and error wired to the input.
//
//   <Field label="Email" hint="We never share it" error={errors.email}>
//     <Input type="email" value={email} onChange={...} />
//   </Field>
//
// Field passes id, aria-describedby and aria-invalid to its single child.

export const controlClass =
  'block w-full rounded-control border border-line-strong bg-surface text-ink placeholder:text-ink-3 ' +
  'text-sm px-3 shadow-card transition-colors duration-150 ease-out ' +
  'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 ' +
  'disabled:bg-raised disabled:text-ink-3 disabled:cursor-not-allowed ' +
  'aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/25';

export const Input = forwardRef(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(controlClass, 'h-10', className)} {...rest} />;
});

export const Textarea = forwardRef(function Textarea({ className, rows = 4, ...rest }, ref) {
  return <textarea ref={ref} rows={rows} className={cx(controlClass, 'py-2 leading-relaxed', className)} {...rest} />;
});

export const Select = forwardRef(function Select({ className, children, ...rest }, ref) {
  return <select ref={ref} className={cx(controlClass, 'h-10 pr-9', className)} {...rest}>{children}</select>;
});

export default function Field({ label, hint, error, required = false, optional = false, id: idProp, className, children }) {
  const autoId = useId();
  const id = idProp || children?.props?.id || autoId;
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const control = React.isValidElement(children)
    ? React.cloneElement(children, {
      id,
      required: children.props.required ?? required,
      'aria-describedby': cx(children.props['aria-describedby'], describedBy) || undefined,
      'aria-invalid': error ? true : children.props['aria-invalid']
    })
    : children;

  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
          {required && <span className="text-danger" aria-hidden="true"> *</span>}
          {optional && <span className="font-normal text-ink-3"> (optional)</span>}
        </label>
      )}
      {control}
      {hint && !error && <p id={hintId} className="text-xs text-ink-3">{hint}</p>}
      {error && <p id={errorId} className="text-xs text-danger" role="alert">{error}</p>}
    </div>
  );
}
