import type { AnchorHTMLAttributes } from 'react'
import { href } from '@/lib/useHashPath'
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonStyles'

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string
  variant?: ButtonVariant
  size?: ButtonSize
}

export function LinkButton({ to, variant = 'secondary', size = 'md', className, ...props }: Props) {
  return <a href={href(to)} className={buttonClasses(variant, className, size)} {...props} />
}
