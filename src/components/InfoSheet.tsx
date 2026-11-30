import type { NotifyPermission } from "../lib/notifications"
import { storageAvailable } from "../lib/storage"
import { ATTRIBUTION } from "../lib/transit"
import { InstallInstructions } from "./InstallHint"
import { NotificationStatus } from "./NotificationStatus"

interface Props {
  permission: NotifyPermission
  canPrompt: boolean
  installed: boolean
  onInstall: () => void
  onEnableNotifications: () => void
  onClearData: () => void
}

export function InfoSheet({ permission, canPrompt, installed, onInstall, onEnableNotifications, onClearData }: Props) {
  return (
    <div className="info">
      <p>
        <strong>What can I do tonight near me?</strong> Mapvent puts events in Zürich on one map, with public transport directions built in, so finding something takes seconds, not ten websites.
      </p>

      <h3 className="section-title">Demo data</h3>
      <p>
        All events are <strong>invented</strong> for this portfolio project: names, descriptions, venue names, prices and accessibility values. The pins sit at
        real public places in Zürich only to show a believable map. Dates move along with the current week so there's always something on.
      </p>

      <h3 className="section-title">Your data</h3>
      <p>
        No account, no tracking. Your location is only used on your device. My evening and saved venues are stored in this browser
        {storageAvailable ? "." : ", but storage is blocked here, so they'll be forgotten when you close the page."}
      </p>
      <p>
        When you ask for directions, your start point (rounded to about 100 m) and the destination are sent to{" "}
        <a href="https://transport.opendata.ch/privacy.html">transport.opendata.ch</a> to find connections. Their server keeps request
        logs for 30 days. Nothing is sent before you tap "How to get there".
      </p>
      <button type="button" className="btn btn--ghost" onClick={onClearData}>
        Clear my data
      </button>

      <h3 className="section-title">Notifications</h3>
      <NotificationStatus permission={permission} onEnable={onEnableNotifications} />

      <h3 className="section-title">Add to home screen</h3>
      <InstallInstructions canPrompt={canPrompt} installed={installed} onInstall={onInstall} />

      <h3 className="section-title">Credits</h3>
      <p>
        Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors. Map tiles:{" "}
        <a href="https://openfreemap.org">OpenFreeMap</a>. Map library: <a href="https://maplibre.org">MapLibre</a>.
      </p>
      <p>
        <a href={ATTRIBUTION.url}>{ATTRIBUTION.text}</a>, via <a href="https://transport.opendata.ch">transport.opendata.ch</a>.
      </p>
      <p>
        A portfolio project by Tristan · <a href="https://insightfulguy.github.io/">insightfulguy.github.io</a>
      </p>
    </div>
  )
}
