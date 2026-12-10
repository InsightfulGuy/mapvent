// shown before the browser prompt, since that one is basically one-shot

import { REMINDER_MINUTES } from "../lib/notifications"
import { Icon } from "./Icon"

interface Props {
  onYes: () => void
  onNotNow: () => void
}

export function NotificationExplainer({ onYes, onNotNow }: Props) {
  return (
    <div className="explainer">
      <div className="explainer__icon" aria-hidden="true">
        <Icon name="bell" size={32} />
      </div>
      <p className="explainer__lead">Want a heads-up {REMINDER_MINUTES} minutes before your event?</p>
      <ul className="explainer__points">
        <li>Only for events from your calendar.</li>
        <li>No ads, no tracking, you can turn it off any time.</li>
        <li>For now, reminders arrive while the app is open.</li>
      </ul>
      <div className="explainer__actions">
        <button type="button" className="btn btn--primary" onClick={onYes}>
          Yes, remind me
        </button>
        <button type="button" className="btn btn--ghost" onClick={onNotNow}>
          Not now
        </button>
      </div>
    </div>
  )
}
