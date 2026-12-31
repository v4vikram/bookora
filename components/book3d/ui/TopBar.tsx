import Link from 'next/link'

interface Props {
  backHref: string
  title: string
  visible: boolean
  muted: boolean
  onToggleMute: () => void
  textHidden: boolean
  onToggleText: () => void
  /** the reader is walking around in the story */
  exploring: boolean
  /** switch between watching and walking; undefined = this story has no walkable world */
  onExplore?: () => void
  onAvatar: () => void
}

export function TopBar({ backHref, title, visible, muted, onToggleMute, textHidden, onToggleText, exploring, onExplore, onAvatar }: Props) {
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
        {onExplore && (
          <button className="mode-btn" onClick={onExplore} aria-label={exploring ? 'Kahani dekho' : 'Kahani mein utro'}>
            {exploring ? (
              '📖 Kahani'
            ) : (
              <>
                🚶 <span className="wide">Kahani mein </span>utro
              </>
            )}
          </button>
        )}
        {exploring ? (
          <button onClick={onAvatar} title="Avatar badlo">
            🎭
          </button>
        ) : (
          <button onClick={onToggleText} title={textHidden ? 'Text dikhao' : 'Sirf scene dekho'}>
            {textHidden ? '📖' : '🎬'}
          </button>
        )}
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
