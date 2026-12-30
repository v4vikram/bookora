import Link from 'next/link'

interface Props {
  backHref: string
  title: string
  visible: boolean
  muted: boolean
  onToggleMute: () => void
  textHidden: boolean
  onToggleText: () => void
}

export function TopBar({ backHref, title, visible, muted, onToggleMute, textHidden, onToggleText }: Props) {
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.()
  }
  return (
    <div className="topbar">
      <Link className="brand" href={backHref} aria-label="Wapas jao">
        ‹ {visible ? title : 'Wapas'}
      </Link>
      <div className={`top-actions ${visible ? '' : 'topbar-hidden'}`}>
        <button onClick={onToggleText} title={textHidden ? 'Text dikhao' : 'Sirf scene dekho'}>
          {textHidden ? '📖' : '🎬'}
        </button>
        <button onClick={onToggleMute} title={muted ? 'Awaaz on' : 'Awaaz off'}>
          {muted ? '🔇' : '🔊'}
        </button>
        <button onClick={fullscreen} title="Fullscreen">
          ⛶
        </button>
      </div>
    </div>
  )
}
