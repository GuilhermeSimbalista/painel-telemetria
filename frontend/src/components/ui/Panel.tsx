import type { ReactNode } from 'react'
import './Panel.css'

interface PanelProps {
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export function Panel({ title, subtitle, actions, children, className = '' }: PanelProps) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel__header">
        <h2>{title}</h2>
        {subtitle && <span className="panel__subtitle">{subtitle}</span>}
        {actions && <div className="panel__actions">{actions}</div>}
      </header>
      {children}
    </section>
  )
}
