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
        <strong>A small map of my own.</strong> Mapvent is a map for Zürich without the extras of a big maps app: the map, public transport
        directions, and the events I put in my calendar. No account, no ads, no Google.
      </p>

      <h3 className="section-title">Your calendar on the map</h3>
      <p>
        Share an event from your calendar app to Mapvent (Android, with the app installed), or import a calendar file (.ics) under Upcoming.
        If the event has a location, it shows up as a pin with directions and a reminder before it starts.
      </p>

      <h3 className="section-title">Sample events</h3>
      <p>
        The "Sample events" switch shows invented events, so the map isn't empty when you try the app without your own calendar. Names,
        descriptions, venues, prices and accessibility values are made up. The pins sit at real public places in Zürich. The dates move
        along with the current week.
      </p>

      <h3 className="section-title">Your data</h3>
      <p>
        Your calendar events stay in this browser
        {storageAvailable ? "." : ", but storage is blocked here, so they'll be forgotten when you close the page."} Your location is only
        used when you tap "locate me" or ask for directions, and is never stored.
      </p>
      <p>
        Two things go to <a href="https://transport.opendata.ch/privacy.html">transport.opendata.ch</a>: the location text of an imported
        event (to find it on the map), and, when you ask for directions, your start point (rounded to about 100 m) and the destination. Their
        server keeps request logs for 30 days.
      </p>
      <button type="button" className="btn btn--ghost" onClick={onClearData}>
        Clear my data
      </button>

      <h3 className="section-title">Reminders</h3>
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
        By Tristan · <a href="https://insightfulguy.github.io/">insightfulguy.github.io</a>
      </p>
    </div>
  )
}
