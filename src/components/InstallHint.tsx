// banner from 2nd visit, hidden once dismissed

import { isIOS } from "../lib/notifications"
import { Icon } from "./Icon"

interface BannerProps {
  canPrompt: boolean
  onInstall: () => void
  onDismiss: () => void
}

export function InstallBanner({ canPrompt, onInstall, onDismiss }: BannerProps) {
  const ios = isIOS()
  if (!ios && !canPrompt) return null
  return (
    <aside className="install-banner" aria-label="Install the app">
      <Icon name="download" />
      <p>{ios ? "Add to your home screen: tap Share, then “Add to Home Screen”." : "Install the app for quick, full-screen access."}</p>
      {canPrompt && (
        <button type="button" className="btn btn--primary btn--small" onClick={onInstall}>
          Install
        </button>
      )}
      <button type="button" className="icon-btn" onClick={onDismiss} aria-label="Dismiss install hint">
        <Icon name="close" />
      </button>
    </aside>
  )
}

export function InstallInstructions({ canPrompt, installed, onInstall }: { canPrompt: boolean; installed: boolean; onInstall: () => void }) {
  if (installed) return <p>You're using the installed app. ✓</p>
  return (
    <div className="install-help">
      {canPrompt && (
        <button type="button" className="btn btn--primary" onClick={onInstall}>
          <Icon name="download" /> Install now
        </button>
      )}
      <ul>
        <li>
          <strong>iPhone / iPad:</strong> open in Safari, tap Share, then “Add to Home Screen”.
        </li>
        <li>
          <strong>Android:</strong> tap “Install” when Chrome offers it, or menu ⋮ → “Add to Home screen”.
        </li>
        <li>
          <strong>Desktop:</strong> Chrome/Edge show an install icon in the address bar.
        </li>
      </ul>
    </div>
  )
}
