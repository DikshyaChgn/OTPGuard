import { useState } from 'react'
export default function LoginPage() {

    const [message, setMessage] = useState('')
    const [showPassword, setShowPassword] = useState(false)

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

    const data = await response.json()
    if (response.ok) {
  window.location.assign('/dashboard')
  return
}

setMessage(data.message || 'Login failed.')
  } catch {
    setMessage('Could not complete login. Try again.')
  }
}

return (

    <main className="mx-auto max-w-sm px-6 py-16 text-left">
      <h1 className="text-3xl font-bold">Log in to OTPGuard</h1>

      <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-1">
          Email
          <input
            className="rounded border px-3 py-2"
            type="email"
            name="email"
            autoComplete="username"
            required
          />
        </label>

        <label className="grid gap-1">
          Password
          <input
            className="rounded border px-3 py-2"
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            required
          />
        </label>

        <button
          type="button"
          className="justify-self-start text-sm underline"
          aria-controls="login-password"
          onClick={() => setShowPassword((visible) => !visible)}
        >
          {showPassword ? 'Hide password' : 'Show password'}
        </button>

        <a href="/forgot-password" className="justify-self-start text-sm underline">
          Forgot your password?
        </a>

        <label className="flex items-center gap-2">
          <input type="checkbox" name="remember" />
          Remember me
        </label>

        <button className="otp-primary rounded px-4 py-2" type="submit">
          Log in
        </button>
        {message && <p role="status">{message}</p>}
      </form>

      <p className="mt-4">
        New to OTPGuard? <a href="/signup" className="underline">Sign up</a>
      </p>
      <a href="/" className="mt-2 inline-block underline">Back to home</a>
    </main>
  )
}
