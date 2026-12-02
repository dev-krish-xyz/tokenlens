export function PageHeader({
  title,
  sub,
  children,
}: {
  title: string
  sub?: React.ReactNode
  /** Right-aligned actions: range pickers, primary buttons. */
  children?: React.ReactNode
}) {
  return (
    <header className="pg-head">
      <div>
        <h1 className="pg-title">{title}</h1>
        {sub && <p className="pg-sub">{sub}</p>}
      </div>
      {children && <div className="pg-actions">{children}</div>}
    </header>
  )
}
