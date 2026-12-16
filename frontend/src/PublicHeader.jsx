const developerLinks = [
  { href: '/developers/docs', title: 'Documentation', description: 'Start integrating OTPGuard', icon: '▤' },
  { href: '/developers/api-reference', title: 'API Reference', description: 'Request and response fields', icon: '›_' },
  { href: '/developers/sdks', title: 'SDKs & Packages', description: 'Client library availability', icon: '◇' },
  { href: '/developers/examples', title: 'Code Examples', description: 'Send and verify request examples', icon: '</>' },
]

function closeOnEscape(event) {
  const menu = event.currentTarget
  if (event.key === 'Escape' && menu.open) {
    event.preventDefault()
    menu.open = false
    menu.querySelector('summary')?.focus()
  }
}

function closeOnBlur(event) {
  const menu = event.currentTarget
  if (!menu.contains(event.relatedTarget)) menu.open = false
}

export default function PublicHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-white/20 bg-[#121826]">
      <nav aria-label="Main navigation" className="landing-width landing-nav">
        <a href="/" className="landing-brand">
          <svg aria-hidden="true" viewBox="0 0 24 28" fill="none" width="25" height="29">
            <path d="M12 1 22 5v8c0 6-4 11-10 14C6 24 2 19 2 13V5l10-4Z" />
            <path d="m7.5 13 3 3 6-6" />
          </svg>
          OTPGuard
        </a>
        <div className="landing-nav-links">
          <a href="/features">Features</a>
          <a href="/pricing">Pricing</a>
          <details className="developer-menu" onKeyDown={closeOnEscape} onBlur={closeOnBlur}>
            <summary>Developers <span aria-hidden="true">⌄</span></summary>
            <ul className="developer-menu-panel">
              {developerLinks.map(({ href, title, description, icon }) => (
                <li key={href}>
                  <a href={href}>
                    <span className="developer-menu-icon" aria-hidden="true">{icon}</span>
                    <span>
                      <strong>{title}</strong>
                      <small>{description}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
          <a href="/contact">Contact Us</a>
        </div>
        <div className="landing-account">
          <a className="landing-login" href="/login">Login</a>
          <a className="landing-button landing-signup" href="/signup">Sign Up</a>
        </div>
      </nav>
    </header>
  )
}
