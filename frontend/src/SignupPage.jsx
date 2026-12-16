import { useState } from 'react'
import { AuthPage, PasswordVisibilityButton } from './AuthPage.jsx'

export default function SignupPage() {
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    const form = event.currentTarget
    const fields = new FormData(form)
    setMessage('')
    if (fields.get('password') !== fields.get('password_confirmation')) {
      setErrors({ password_confirmation: ['The passwords do not match.'] })
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      const csrfResponse = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })

      if (!csrfResponse.ok) {
        setMessage('Could not start signup. Try again.')
        return
      }

      const { token } = await csrfResponse.json()
      const response = await fetch('/auth/signup', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        body: JSON.stringify(Object.fromEntries(fields)),
      })

      if (response.status === 201) {
        const notice = await response.json().catch(() => null)
        window.location.replace(notice?.verification_email_sent === false
          ? '/verify-email?delivery=failed'
          : '/verify-email')
        return
      }

      const data = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : null

      if (response.status === 422 && data?.errors && Object.keys(data.errors).length) {
        setErrors(data.errors)
        return
      }

      if (response.status === 429) {
        setMessage('Too many requests. Wait a minute and try again.')
      } else if (response.status === 419) {
        setMessage('Your session expired. Refresh the page and try again.')
      } else if (response.redirected) {
        setMessage('Signup was redirected. If you are signed in, open your dashboard or log out first.')
      } else {
        setMessage(response.status < 500 && data?.message
          ? data.message
          : 'The server could not complete signup. Try again.')
      }
    } catch {
      setMessage('Could not complete signup. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function fieldProps(name) {
    return {
      'aria-invalid': Boolean(errors[name]?.length),
      'aria-describedby': errors[name]?.length ? `signup-error-${name}` : undefined,
      onChange: () => setErrors((current) => {
        const updated = { ...current }
        delete updated[name]
        if (name === 'password') delete updated.password_confirmation
        return updated
      }),
    }
  }

  return (
    <AuthPage
      title="Create an account"
      footer={<>Already have an account? <a href="/login" className="auth-signin-link">Log in</a></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="signup-name">Full name</label>
          <input id="signup-name" name="name" autoComplete="name" placeholder="Full name" {...fieldProps('name')} required />
          <FieldError name="name" errors={errors} />
        </div>

        <div className="auth-field">
          <label htmlFor="signup-email">Email address</label>
          <input
            id="signup-email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...fieldProps('email')}
            required
          />
          <FieldError name="email" errors={errors} />
        </div>

        <div className="auth-field">
          <label htmlFor="signup-phone">Phone number</label>
          <input
            id="signup-phone"
            type="tel"
            name="phone_number"
            autoComplete="tel"
            placeholder="+97798XXXXXXXX"
            {...fieldProps('phone_number')}
            required
          />
          <FieldError name="phone_number" errors={errors} />
        </div>

        <div className="auth-field">
          <label htmlFor="signup-password">Password</label>
          <div className="auth-password">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              {...fieldProps('password')}
              autoComplete="new-password"
              placeholder="Password"
              minLength={8}
              required
            />
            <PasswordVisibilityButton visible={showPassword} onToggle={setShowPassword} fieldId="signup-password" label="password" />
          </div>
          <FieldError name="password" errors={errors} />
        </div>

        <div className="auth-field">
          <label htmlFor="signup-password-confirmation">Confirm password</label>
          <div className="auth-password">
            <input
              id="signup-password-confirmation"
              type={showConfirmation ? 'text' : 'password'}
              name="password_confirmation"
              {...fieldProps('password_confirmation')}
              autoComplete="new-password"
              placeholder="Confirm password"
              required
            />
            <PasswordVisibilityButton visible={showConfirmation} onToggle={setShowConfirmation} fieldId="signup-password-confirmation" label="password confirmation" />
          </div>
          <FieldError name="password_confirmation" errors={errors} />
        </div>

        <button
          className="auth-submit"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        {message && <p role="alert" className="auth-error">{message}</p>}
      </form>
    </AuthPage>
  )
}

function FieldError({ name, errors }) {
  const error = errors[name]?.[0]

  return error ? (
    <p id={`signup-error-${name}`} role="alert" className="auth-error">{error}</p>
  ) : null
}
