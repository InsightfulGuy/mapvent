import { permissionExplanation, type NotifyPermission } from "../lib/notifications"
import { Icon } from "./Icon"

const LABEL: Record<NotifyPermission, { text: string; symbol: string }> = {
  default: { text: "Not asked yet", symbol: "○" },
  granted: { text: "On", symbol: "✓" },
  denied: { text: "Blocked", symbol: "✕" },
  unsupported: { text: "Not supported here", symbol: "–" },
}

interface Props {
  permission: NotifyPermission
  onEnable?: () => void
}

export function NotificationStatus({ permission, onEnable }: Props) {
  const { text, symbol } = LABEL[permission]
  return (
    <div className={`notify-status notify-status--${permission}`}>
      <p className="notify-status__head">
        <Icon name="bell" size={18} />
        <span>
          Reminders: <strong>
            <span aria-hidden="true">{symbol} </span>
            {text}
          </strong>
        </span>
      </p>
      <p className="notify-status__text">{permissionExplanation(permission)}</p>
      {permission === "default" && onEnable && (
        <button type="button" className="btn btn--secondary" onClick={onEnable}>
          Turn on reminders
        </button>
      )}
    </div>
  )
}
