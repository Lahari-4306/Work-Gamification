'use client'

import { ButtonHTMLAttributes, forwardRef, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'accent'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  iconOnly?: boolean
  fullWidth?: boolean
}

const sizeStyles = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-5 py-2.5 text-base gap-2',
  lg: 'px-7 py-3.5 text-lg gap-2.5',
  xl: 'px-10 py-4.5 text-xl gap-3',
}

const variantStyles = {
  primary: 'bg-[var(--accent)] text-white hover:bg-sky-600 shadow-soft hover:shadow-glow',
  secondary: 'bg-white/80 text-[var(--text)] border border-[var(--glass-border)] hover:bg-white hover:border-sky-300/50 shadow-soft',
  ghost: 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--glass-border)]',
  outline: 'bg-transparent text-[var(--accent)] border-2 border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white shadow-soft',
  accent: 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-soft)] hover:bg-[var(--accent)] hover:text-white shadow-soft',
}

const iconSizeStyles = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
  xl: 'w-6 h-6',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    iconOnly = false,
    fullWidth = false,
    disabled,
    className = '',
    style,
    ...props
  }, ref) => {
    const isDisabled = disabled || loading

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={`
          inline-flex items-center justify-center font-medium rounded-xl
          transition-all duration-200 ease-out
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2
          disabled:opacity-50 disabled:cursor-not-allowed
          ${sizeStyles[size]}
          ${variantStyles[variant]}
          ${fullWidth ? 'w-full' : ''}
          ${iconOnly ? 'p-0 aspect-square' : ''}
          ${className}
        `}
        style={style}
        aria-busy={loading}
        aria-disabled={isDisabled}
        {...props}
      >
        {loading ? (
          <svg
            className={`animate-spin ${iconSizeStyles[size]}`}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          <>
            {leftIcon && (
              <span className="flex-shrink-0" aria-hidden="true">
                {leftIcon}
              </span>
            )}
            <span className={iconOnly ? 'sr-only' : ''}>{children}</span>
            {rightIcon && (
              <span className="flex-shrink-0" aria-hidden="true">
                {rightIcon}
              </span>
            )}
          </>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'

// Pre-configured button variants for common use cases
export const PrimaryButton = ({ children, ...props }: ButtonProps) => (
  <Button variant="primary" {...props}>{children}</Button>
)

export const SecondaryButton = ({ children, ...props }: ButtonProps) => (
  <Button variant="secondary" {...props}>{children}</Button>
)

export const GhostButton = ({ children, ...props }: ButtonProps) => (
  <Button variant="ghost" {...props}>{children}</Button>
)

export const OutlineButton = ({ children, ...props }: ButtonProps) => (
  <Button variant="outline" {...props}>{children}</Button>
)

export const AccentButton = ({ children, ...props }: ButtonProps) => (
  <Button variant="accent" {...props}>{children}</Button>
)

// Icon buttons
export const IconButton = ({
  children,
  variant = 'ghost',
  size = 'md',
  ...props
}: Omit<ButtonProps, 'iconOnly'>) => (
  <Button variant={variant} size={size} iconOnly {...props}>
    {children}
  </Button>
)