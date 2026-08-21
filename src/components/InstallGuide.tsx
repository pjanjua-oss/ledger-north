/**
 * First-run install guide for iPhone.
 *
 * iOS has no install prompt — Safari never fires `beforeinstallprompt`, and
 * Apple allows no way for a link to install an app. Add to Home Screen is the
 * only route, and someone who has just been sent a link has no reason to know
 * that. So this is deliberately a full-screen, unmissable set of instructions
 * rather than a dismissible strip: whoever receives the app gets told exactly
 * what to do, once.
 *
 * It also explains *why* it matters, because on iOS installing is not cosmetic
 * — an uninstalled site loses its stored data after seven idle days.
 */

interface Props {
  onDismiss: () => void
}

function ShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v13M8 6.5 12 2.5l4 4" />
      <path d="M6 11H4.5v10.5h15V11H18" />
    </svg>
  )
}

export function InstallGuide({ onDismiss }: Props) {
  return (
    <div className="install-guide">
      <div className="install-card">
        <img className="install-logo" src="/icons/icon-192.png" alt="" width={64} height={64} />
        <h2>Add Expense Tracker to your Home Screen</h2>
        <p className="tiny muted">
          It then opens like a normal app — full screen, works with no signal, and your
          expenses stay on this phone.
        </p>

        <ol className="install-steps">
          <li>
            <span className="step-n">1</span>
            <span>
              Tap the <b>Share</b> button <span className="share-chip"><ShareIcon /></span> at the
              bottom of Safari
            </span>
          </li>
          <li>
            <span className="step-n">2</span>
            <span>
              Scroll down and tap <b>Add to Home Screen</b>
            </span>
          </li>
          <li>
            <span className="step-n">3</span>
            <span>
              Tap <b>Add</b>, then open it from the new icon
            </span>
          </li>
        </ol>

        <p className="tiny warn-note">
          Worth doing: until you add it, iPhone deletes anything you record here after seven
          days without a visit.
        </p>

        <button type="button" className="btn ghost block" onClick={onDismiss}>
          I'll do it later — let me look around first
        </button>
      </div>
    </div>
  )
}
