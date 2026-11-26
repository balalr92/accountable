import type { ComponentProps, ReactNode } from 'react'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

export function buttonClass(variant: ButtonVariant = 'secondary') {
  return `${styles.button} ${styles[variant]}`
}

interface Props extends ComponentProps<'button'> {
  variant?: ButtonVariant
  icon?: ReactNode
}

export function Button({
  variant = 'secondary',
  icon,
  children,
  className = '',
  type = 'button',
  ...props
}: Props) {
  return (
    <button type={type} className={`${buttonClass(variant)} ${className}`} {...props}>
      {icon}
      {children}
    </button>
  )
}
