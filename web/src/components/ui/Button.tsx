'use client'

import { cn } from './cn.ts'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  loading?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn('tl-btn', `tl-btn-${variant}`, `tl-btn-${size}`, className)}
      disabled={disabled || loading}
      data-loading={loading || undefined}
      {...rest}
    >
      {children}
    </button>
  )
}
