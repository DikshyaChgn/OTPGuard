import { useState } from 'react'
import { AuthPage } from './AuthPage.jsx'

export default function PasswordRecoveryPage({ resetPassword = false, pathToken }) {
  const [feedback, setFeedback] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const params = new URLSearchParams(window.location.search)
  const token = pathToken ?? params.get('token')
  const endpoint = resetPassword ? '/reset-password' : '/forgot-password'

  async function handleSubmit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (resetPassword) fields.token = token

    setSubmitting(true)
    setFeedback(null)

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })
      if (!csrf.ok) throw new Error()
      const { token: csrfToken } = await csrf.json()
      const response = await fetch('/auth' + endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': csrfToken,
        },
        body: JSON.stringify(fields),
      })
      const data = await response.json()
      if (response.ok && resetPassword) {
        window.location.replace('/login?password-reset=success')
        return
      }

      const emailError = !response.ok ? data.errors?.email?.[0] : null
      setFeedback({
        field: emailError ? 'email' : null,
        text: emailError || data.message || 'Could not complete your request.',
        error: !response.ok,
      })
    } catch {
      setFeedback({ text: 'Could not complete your request. Try again.', error: true })
    } finally {
      setSubmitting(false)
    }
  }

  const emailError = feedback?.field === 'email' ? feedback.text : null
  const missingToken = resetPassword && !token

  return (
    <AuthPage
      title={resetPassword ? 'Reset your password' : 'Forgot your password?'}
      footer={<>Return to <a href="/login" className="auth-signin-link">log in</a></>}
    >
      {!resetPassword && (
        <p className="mt-3! text-sm text-[#acb7c6]">
          Enter the email address on your account to request a password reset link.
        </p>
      )}

      {missingToken && (
        <a className="auth-signin-link mt-4 inline-block" href="/forgot-password">
          Request a new reset link
        </a>
      )}

      {!missingToken && (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            Email address
            <input
              type="email"
              name="email"
              autoComplete="username"
              placeholder="you@example.com"
              defaultValue={params.get('email') ?? ''}
              required
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? 'recovery-email-error' : undefined}
              className={emailError ? 'border-[#ff9bad]!' : undefined}
              onChange={() => {
                if (emailError) setFeedback(null)
              }}
            />
          </label>
          {emailError && (
            <p id="recovery-email-error" className="auth-error" role="alert">{emailError}</p>
          )}
          {resetPassword && (
            <>
              <label className="auth-field">
                New password
                <input type="password" name="password" autoComplete="new-password"
                  placeholder="New password" minLength={8} required />
              </label>
              <label className="auth-field">
                Confirm new password
                <input type="password" name="password_confirmation" autoComplete="new-password"
                  placeholder="Confirm password" minLength={8} required />
              </label>
            </>
          )}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : resetPassword ? 'Reset password' : 'Send reset link'}
          </button>
        </form>
      )}

      {feedback && !emailError && (
        <p className={feedback.error ? 'auth-error mt-4!' : 'mt-4! text-sm text-[#acdfc9]'}
          role={feedback.error ? 'alert' : 'status'}>
          {feedback.text}
        </p>
      )}
    </AuthPage>
  )
}
