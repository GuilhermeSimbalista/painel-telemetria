import './ShareBar.css'

export interface ShareItem {
  key: string
  label: string
  color: string
  share: number
}

interface ShareBarProps {
  items: ShareItem[]
  title: { share: number; text: string }
}

/** Quanto do período ficou em cada estado: destaque, barra empilhada e legenda com as porcentagens. */
export function ShareBar({ items, title }: ShareBarProps) {
  const percent = (share: number) => Math.round(share * 100)
  return (
    <div className="share-bar">
      <p className="share-bar__title">
        {percent(title.share)}%<span>{title.text}</span>
      </p>
      <div className="share-bar__stack" aria-hidden="true">
        {items.map((item) => (
          <span key={item.key} style={{ width: `${item.share * 100}%`, background: item.color }} />
        ))}
      </div>
      <ul className="share-bar__legend">
        {items.map((item) => (
          <li key={item.key}>
            <i style={{ background: item.color }} />
            {item.label}
            <b>{percent(item.share)}%</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
