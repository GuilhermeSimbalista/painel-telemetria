import './StatusBanner.css'

interface StatusBannerProps {
  tone: 'warning' | 'critical'
  message: string
}

export function StatusBanner({ tone, message }: StatusBannerProps) {
  return (
    <div className={`status-banner status-banner--${tone}`} role="alert">
      {message}
    </div>
  )
}
