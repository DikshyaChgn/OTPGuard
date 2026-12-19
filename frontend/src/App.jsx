import VerifyEmailPage from './VerifyEmailPage.jsx'
import AdminDashboardPage from './AdminDashboardPage.jsx'
import PublicInfoPage from './PublicInfoPage.jsx'
import LandingPage from './LandingPage.jsx'
import SignupPage from './SignupPage.jsx'
import LoginPage from './LoginPage.jsx'
import ApplicationsPage from './ApplicationsPage.jsx'
import CreateApplicationPage from './CreateApplicationPage.jsx'
import ApplicationDetailsPage from './ApplicationDetailsPage.jsx'
import DashboardPage from './DashboardPage.jsx'
import PasswordRecoveryPage from './PasswordRecoveryPage.jsx'
import OtpLogsPage from './OtpLogsPage.jsx'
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
  if (window.location.pathname === '/admin/dashboard') {
    return <AdminDashboardPage />
  }
  if (window.location.pathname === '/dashboard') {
    return <DashboardPage />
  }
  if (window.location.pathname === '/verify-email') {
    return <VerifyEmailPage />
  }
  if (window.location.pathname === '/forgot-password') {
    return <PasswordRecoveryPage />
  }
  const resetMatch = window.location.pathname.match(/^\/reset-password(?:\/([^/]+))?$/)
  if (resetMatch) {
    return <PasswordRecoveryPage resetPassword pathToken={resetMatch[1]} />
  }
  if (window.location.pathname === '/otp-logs') {
  return <OtpLogsPage />
}

  return <PublicInfoPage pathname={window.location.pathname} fallback={<LandingPage />} />
}
