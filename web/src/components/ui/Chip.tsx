import { cn } from './cn.ts'

export type ChipTone = 'ok' | 'warn' | 'err' | 'neutral'

export function Chip({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: ChipTone
  className?: string
  children: React.ReactNode
}) {
  return <span className={cn('ov-chip', tone !== 'neutral' && tone, className)}>{children}</span>
}
