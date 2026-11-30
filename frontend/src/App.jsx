import SignupPage from './SignupPage.jsx'
import LoginPage from './LoginPage.jsx'
export default function App() {
  if (window.location.pathname === '/login') {
  return <LoginPage />
}
if (window.location.pathname === '/signup') {
  return <SignupPage />
}
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl font-bold">OTPGuard</h1>
      <p className="mt-4 text-lg">
        Send and verify one-time passwords through a single API built for Nepal.
      </p>
      <a href="/login" className="mt-6 inline-block underline">
        Log in
      </a>
      <a href="/signup" className="ml-4 underline">Sign up</a>
    </main>
  )
}