export function AuthPage({ title, footer, children }) {
  return (
    <div className="auth-page">
      <header className="auth-header">
        <a href="/" className="auth-brand">
          <span aria-hidden="true" className="auth-shield">✓</span>
          OTPGuard
        </a>
        <a href="/" className="auth-home">
          <span aria-hidden="true">← </span>Back to homepage
        </a>
      </header>

      <main className="auth-main">
        <section aria-labelledby="auth-heading" className="auth-card">
          <h1 id="auth-heading" className="auth-title">
            {title}
          </h1>

          {children}
          <p className="auth-signin">{footer}</p>
        </section>
      </main>
    </div>
  )
}

export function PasswordVisibilityButton({ visible, onToggle, fieldId, label }) {
  return (
    <button
      type="button"
      className="auth-toggle"
      aria-label={visible ? `Hide ${label}` : `Show ${label}`}
      aria-controls={fieldId}
      onClick={() => onToggle((current) => !current)}
    >
      <span aria-hidden="true" className="auth-eye">
        <span className="auth-pupil" />
        {visible && <span className="auth-eye-slash" />}
      </span>
    </button>
  )
}
