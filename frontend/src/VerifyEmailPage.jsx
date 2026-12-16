import { useState } from 'react'
import { AuthPage } from './AuthPage.jsx'
import { redirectToLogin } from './redirectToLogin.js'

const headers = { Accept: 'application/json' }

export default function VerifyEmailPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const params = new URLSearchParams(window.location.search)
  const link = params.get('link') ?? ''
  const hasVerificationLink = /^\/email\/verify\/[0-9]+\/[a-f0-9]{40}\?/.test(link)

  async function verifyEmail() {
    setBusy(true)
    setError('')

    try {
      const response = await fetch('/auth' + link, { headers })
      if (response.status === 401) return redirectToLogin()

      if (response.status === 403) {
        setError('This link is invalid, expired, or belongs to another account. Sign in with the correct account or request a new link.')
        return
      }

      if (response.status === 429) {
        setError('Too many requests. Wait a minute and try again.')
        return
      }

      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error()

      window.location.replace('/dashboard')
    } catch {
      setError('Could not verify your email. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function resendEmail() {
    setBusy(true)
    setError('')
    setMessage('')

    try {
      const response = await postWithCsrf('/auth/email/verification-notification')

      if (response.status === 401) return redirectToLogin()
      if (response.status === 429) {
        setError('Too many requests. Wait a minute and try again.')
        return
      }
      if (!response.ok) throw new Error()

      const data = await response.json()
      if (data.email_verified) {
        window.location.replace('/dashboard')
        return
      }

      setMessage('A new verification link was sent to your signup email. Check your inbox or spam folder.')
    } catch {
      setError('Could not send a new verification link. Try again later.')
    } finally {
      setBusy(false)
    }
  }

  async function returnToLogin() {
    if (!window.confirm('Are you sure you want to log out and return to login?')) return

    setBusy(true)
    setError('')

    try {
      const response = await postWithCsrf('/auth/logout')
      if (!response.ok && response.status !== 401) throw new Error()
      window.location.replace(hasVerificationLink
        ? `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`
        : '/login')
    } catch {
      setError('Could not return to login. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthPage
      title="Verify your email"
      footer={(
        <button className="auth-signin-link cursor-pointer" type="button" onClick={returnToLogin} disabled={busy}>
          Log out
        </button>
      )}
    >
      <p className="mt-3! text-sm text-[#acb7c6]">
        {hasVerificationLink
          ? 'Confirm your email address to open the developer dashboard.'
          : 'Open the verification link sent to your signup email to access the developer portal.'}
      </p>
      <div className="auth-form">
        {hasVerificationLink && (
          <button className="auth-submit" type="button" onClick={verifyEmail} disabled={busy}>
            Verify email
          </button>
        )}
        {message && (
          <p role="status" className="border border-[#317761] bg-[#102b25] px-4 py-3 text-sm leading-relaxed text-[#a4e6cb]">
            {message}
          </p>
        )}
        <button className={hasVerificationLink ? 'auth-signin-link justify-self-start' : 'auth-submit'}
          type="button" onClick={resendEmail} disabled={busy}>
          Resend verification email
        </button>
        {(error || (!message && params.get('delivery') === 'failed')) && (
          <p className="auth-error" role="alert">
            {error || 'Your account was created, but the verification email could not be sent. Try resending it.'}
          </p>
        )}
      </div>
    </AuthPage>
  )
}

async function postWithCsrf(path) {
  const csrf = await fetch('/auth/csrf-token', { headers })
  if (!csrf.ok) throw new Error()
  const { token } = await csrf.json()

  return fetch(path, {
    method: 'POST',
    headers: { ...headers, 'X-CSRF-TOKEN': token },
  })
}
