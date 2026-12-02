import { cn } from './cn.ts'

export function Table({
  dense = false,
  className,
  children,
}: {
  dense?: boolean
  className?: string
  children: React.ReactNode
}) {
  return <table className={cn('ov-table', dense && 'ov-table-dense', className)}>{children}</table>
}

export function TableEmpty({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="tl-table-empty">
        {message}
      </td>
    </tr>
  )
}
