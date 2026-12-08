import React, { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import cx from './cx';
import Spinner from './Spinner';

// One button for the whole app.
//   variant: primary (one per view) | secondary | ghost | danger | link
//            brand | highlight | outline-night (marketing pages)
//   size:    sm | md | lg
// Pass `to` for an internal link, `href` for an external one; otherwise it
// renders a <button type="button">.
const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap ' +
  'transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ' +
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const variants = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover shadow-card',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-raised shadow-card',
  ghost: 'text-ink-2 hover:text-ink hover:bg-raised',
  danger: 'bg-danger text-white hover:bg-danger/90 dark:text-canvas shadow-card',
  link: 'text-accent hover:text-accent-hover underline-offset-4 hover:underline px-0 py-0 h-auto',
  // Marketing pages only. `brand`: the main call to action on paper sections
  // (turns highlighter yellow in dark mode). `highlight` / `outline-night`:
  // primary and secondary buttons placed on a night section.
  brand: 'bg-night text-night-ink hover:bg-night-2 shadow-card dark:bg-highlight dark:text-night dark:hover:bg-highlight/90',
  highlight: 'bg-highlight text-night hover:bg-highlight/90 shadow-card',
  'outline-night': 'border border-night-line text-night-ink hover:bg-night-2'
};

const sizes = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base'
};

const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', to, href, loading = false, icon: Icon, iconRight: IconRight, className, children, disabled, type = 'button', ...rest },
  ref
) {
  const classes = cx(base, variants[variant], variant !== 'link' && sizes[size], className);
  const iconSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  const content = (
    <>
      {loading ? <Spinner size="sm" /> : Icon && <Icon className={iconSize} aria-hidden="true" />}
      {children}
      {IconRight && !loading && <IconRight className={iconSize} aria-hidden="true" />}
    </>
  );

  if (to) {
    return <Link ref={ref} to={to} className={classes} aria-disabled={disabled || undefined} {...rest}>{content}</Link>;
  }
  if (href) {
    return <a ref={ref} href={href} className={classes} {...rest}>{content}</a>;
  }
  return (
    <button ref={ref} type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
});

export default Button;
