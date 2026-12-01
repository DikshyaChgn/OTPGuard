import SignupPage from './SignupPage.jsx'
import LoginPage from './LoginPage.jsx'
import ApplicationsPage from './ApplicationsPage.jsx'
import CreateApplicationPage from './CreateApplicationPage.jsx'
import ApplicationDetailsPage from './ApplicationDetailsPage.jsx'
import DashboardPage from './DashboardPage.jsx'
import PasswordRecoveryPage from './PasswordRecoveryPage.jsx'
export default function App() {
  if (window.location.pathname === '/login') {
  return <LoginPage />
}
if (window.location.pathname === '/signup') {
  return <SignupPage />
}
  if (window.location.pathname === '/applications') {
    return <ApplicationsPage />
  }
  if (window.location.pathname === '/applications/create') {
    return <CreateApplicationPage />
  }
  const applicationMatch = window.location.pathname.match(/^\/applications\/([0-9]+)$/)
  if (applicationMatch) {
    return <ApplicationDetailsPage id={applicationMatch[1]} />
  }
  if (window.location.pathname === '/dashboard') {
    return <DashboardPage />
  }
  if (window.location.pathname === '/forgot-password') {
    return <PasswordRecoveryPage />
  }
  if (window.location.pathname === '/reset-password') {
    return <PasswordRecoveryPage resetPassword />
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
      <a href="/signup" className="otp-primary ml-4 inline-block rounded px-4 py-2">Sign up</a>
    </main>
  )
}
