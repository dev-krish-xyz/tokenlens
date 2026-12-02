import Link from 'next/link'
import { cn } from './cn.ts'

export function Card({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn('ov-card', className)} {...rest}>
      {children}
    </section>
  )
}

export function CardHeader({
  title,
  action,
  children,
}: {
  title: React.ReactNode
  action?: { href: string; label: string }
  children?: React.ReactNode
}) {
  return (
    <div className="ov-panel-h">
      <div className="ov-panel-h-left">
        <h2>{title}</h2>
        {children}
      </div>
      {action && <Link href={action.href}>{action.label}</Link>}
    </div>
  )
}
