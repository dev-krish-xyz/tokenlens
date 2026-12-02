import { cn } from './cn.ts'

export function Skeleton({
  width,
  height,
  className,
}: {
  width?: number | string
  height?: number | string
  className?: string
}) {
  return (
    <div
      className={cn('ov-skel', className)}
      style={{ ...(width != null ? { width } : {}), ...(height != null ? { height } : {}) }}
      aria-hidden
    />
  )
}
