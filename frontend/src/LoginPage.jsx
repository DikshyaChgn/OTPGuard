import { useState } from 'react'
import { AuthPage, PasswordVisibilityButton } from './AuthPage.jsx'

export default function LoginPage() {
  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const passwordReset = new URLSearchParams(window.location.search).get('password-reset') === 'success'

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    const form = new FormData(event.currentTarget)

    try {
      const csrfResponse = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })

      if (!csrfResponse.ok) {
        setMessage('Could not start the login session. Try again.')
        return
      }

      const { token } = await csrfResponse.json()

      const response = await fetch('/auth/login', {
        method: 'POST',
        redirect: 'manual',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
          remember: form.has('remember'),
        }),
      })

      if (response.type === 'opaqueredirect') {
        const account = await fetch('/auth/account', {
          headers: { Accept: 'application/json' },
          redirect: 'manual',
        })

        if (account.ok && account.headers.get('content-type')?.includes('application/json')) {
          redirectAfterLogin(await account.json())
          return
        }

        setMessage('The server redirected the login request. Refresh the page and try again.')
        return
      }

      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        redirectAfterLogin(await response.json())
        return
      }

      if (response.status === 429) {
        setMessage('Too many requests. Wait a minute and try again.')
      } else if (response.status === 419) {
        setMessage('Your session expired. Refresh the page and try again.')
      } else if (response.status < 500 && response.headers.get('content-type')?.includes('application/json')) {
        const data = await response.json()
        setMessage(data.message || 'Login failed.')
      } else {
        setMessage('The server could not complete login. Try again.')
      }
    } catch {
      setMessage('Could not complete login. Try again.')
    }
  }

  return (
    <AuthPage
      title="Log in to OTPGuard"
      footer={<>New to OTPGuard? <a href="/signup" className="auth-signin-link">Sign up</a></>}
    >
      {passwordReset && (
        <p role="status" className="mt-4! text-sm text-[#acdfc9]">
          Your password has been reset.
        </p>
      )}
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          Email address
          <input type="email" name="email" autoComplete="username" placeholder="you@example.com" required />
        </label>

        <div className="auth-field">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <label htmlFor="login-password">Password</label>
            <a href="/forgot-password" className="auth-signin-link">Forgot your password?</a>
          </div>
          <div className="auth-password">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
            <PasswordVisibilityButton visible={showPassword} onToggle={setShowPassword} fieldId="login-password" label="password" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="remember" />
            Remember me
          </label>
        </div>

        {message && <p role="alert" className="auth-error">{message}</p>}
        <button className="auth-submit" type="submit">Log in</button>
      </form>
    </AuthPage>
  )
}

function redirectAfterLogin({ role, email_verified: emailVerified }) {
  if (role === 'admin') {
    window.location.replace('/admin/dashboard')
    return
  }

  const next = new URLSearchParams(window.location.search).get('next') ?? ''
  const path = next.split(/[?#]/, 1)[0]

  if (path === '/verify-email' || emailVerified === false) {
    window.location.replace(path === '/verify-email' ? next : '/verify-email')
    return
  }

  const isPortalPage =
  path === '/dashboard' ||
  path === '/otp-logs' ||
  path === '/applications' ||
  path === '/applications/create' ||
  /^\/applications\/[0-9]+$/.test(path)

  window.location.replace(isPortalPage ? next : '/dashboard')
}
