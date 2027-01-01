import { useEffect, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'
import { redirectToLogin } from './redirectToLogin.js'
import './OtpLogsPage.css'


function openDatePicker(event) {
  if (event.detail && navigator.userActivation?.isActive !== false) {
    event.currentTarget.showPicker?.()
  }
}

const initialFilters = {
  search: '',
  application_id: '',
  environment: '',
  status: '',
  from_date: '',
  to_date: '',
}

const statistics = [
  ['total_requests', 'Total requests'],
  ['sent', 'Sent'],
  ['verified', 'Verified'],
  ['failed', 'Failed'],
  ['expired', 'Expired'],
  ['blocked', 'Blocked'],
]

const statuses = [
  'sent',
  'simulated',
  'verified',
  'failed',
  'expired',
  'blocked',
  'pending',
  'unknown',
]

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(
    value.includes('T') ? value : value.replace(' ', 'T') + 'Z'
  )

  return date.toLocaleString('en-GB', {
    timeZone: 'Asia/Kathmandu',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function OtpLogsPage() {
  const [filters, setFilters] = useState(initialFilters)
  const [applications, setApplications] = useState([])
  const [summary, setSummary] = useState(null)
  const [logs, setLogs] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [applicationError, setApplicationError] = useState('')

  // Load available applications
  useEffect(() => {
    const controller = new AbortController()

    async function loadApplications() {
      try {
        const response = await fetch('/auth/applications', {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        if (response.status === 401) return redirectToLogin()

        if (response.status === 403) {
          return window.location.replace('/verify-email')
        }

        if (!response.ok) throw new Error()

        setApplications(await response.json())
      } catch (error) {
        if (error.name !== 'AbortError') {
          setApplicationError('Could not load application options.')
        }
      }
    }

    loadApplications()

    return () => controller.abort()
  }, [])

  // Retrieve OTP logs from the backend
  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
    setError('')

    async function loadLogs() {
      try {
        const params = new URLSearchParams()

        Object.entries(filters).forEach(([key, value]) => {
          if (value.trim()) {
            params.set(key, value.trim())
          }
        })

        params.set('page', page)

        const response = await fetch(
          `/auth/otp-logs?${params.toString()}`,
          {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          }
        )

        if (response.status === 401) return redirectToLogin()

        if (response.status === 403) {
          return window.location.replace('/verify-email')
        }

        if (!response.ok) throw new Error()

        const data = await response.json()

        setSummary(data.summary)
        setLogs(data.logs)
      } catch (error) {
        if (error.name !== 'AbortError') {
          setError('Could not load OTP logs. Please try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    const timer = setTimeout(loadLogs, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [filters, page])

  function updateFilter(name, value) {
    setFilters(previous => ({
      ...previous,
      [name]: value,
    }))

    setPage(1)
  }

  function clearFilters() {
    setFilters({ ...initialFilters })
    setPage(1)
  }

  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <PortalLayout currentPage="otp-logs">
     <div className="otp-logs-page">

      <nav className="otp-logs-breadcrumb" aria-label="Breadcrumb">
        <a href="/dashboard">Dashboard</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">OTP Logs</span>
      </nav>

      <header className="otp-logs-header">

          <h1>OTP Logs</h1>
          <p>
            Track OTP requests and verification activity
            across your applications.
          </p>
        </header>

        {/* Summary statistics */}
        <dl className="otp-logs-summary">
          {statistics.map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{summary?.[key] ?? '—'}</dd>
            </div>
          ))}
        </dl>

        {summary && (summary.pending > 0 || summary.unknown > 0) && (
          <p>
            Pending: {summary.pending} · Unknown: {summary.unknown}
          </p>
        )}

        {/* Filters */}
        <section className="otp-logs-filter-section">
          <h2>Filter logs</h2>

          <div className="otp-logs-filters">
            <input
              type="search"
              aria-label="Search OTP logs"
              placeholder="Search by phone or challenge ID"
              value={filters.search}
              onChange={e => updateFilter('search', e.target.value)}
            />

            <select
              aria-label="Application"
              value={filters.application_id}
              onChange={e =>
                updateFilter('application_id', e.target.value)
              }
            >
              <option value="">All applications</option>

              {applications.map(application => (
                <option key={application.id} value={application.id}>
                  {application.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Environment"
              value={filters.environment}
              onChange={e => updateFilter('environment', e.target.value)}
            >
              <option value="">All environments</option>
              <option value="sandbox">Sandbox</option>
              <option value="production">Production</option>
            </select>

            <select
              aria-label="Status"
              value={filters.status}
              onChange={e => updateFilter('status', e.target.value)}
            >
              <option value="">All statuses</option>

              {statuses.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>

            <input
              type="date"
              onClick={openDatePicker}
              aria-label="From date"
              value={filters.from_date}
              max={filters.to_date || undefined}
              onChange={e => updateFilter('from_date', e.target.value)}
            />

            <input
              type="date"
              onClick={openDatePicker}
              aria-label="To date"
              value={filters.to_date}
              min={filters.from_date || undefined}
              onChange={e => updateFilter('to_date', e.target.value)}
            />

            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Clear filters
            </button>
          </div>
        </section>

        {applicationError && <p role="alert">{applicationError}</p>}
        {error && <p role="alert">{error}</p>}
        {loading && <p role="status">Loading OTP logs...</p>}

        {/* Empty state */}
        {!loading && !error && logs?.data.length === 0 && (
          <section className="otp-logs-empty">
            <h2>
              {hasFilters ? 'No matching OTP logs' : 'No OTP logs yet'}
            </h2>

            <p>
              {hasFilters
                ? 'Try changing or clearing your filters.'
                : 'OTP requests and verification results will appear here once your app starts using the API.'}
            </p>

            {hasFilters ? (
              <button onClick={clearFilters}>Clear filters</button>
            ) : (
              <a href="/applications">View applications</a>
            )}
          </section>
        )}

        {/* OTP logs table */}
        {!loading && !error && logs?.data.length > 0 && (
          <section className="otp-logs-table-panel">
            <div className="otp-logs-table-scroll">

              <table className="otp-logs-table">
                <thead>
                  <tr>
                    <th>Challenge ID</th>
                    <th>Recipient</th>
                    <th>Application</th>
                    <th>Environment</th>
                    <th>Status</th>
                    <th>Failed attempts</th>
                    <th>Created at (NPT)</th>
                  </tr>
                </thead>

                <tbody>
                  {logs.data.map(log => (
                    <tr key={log.challenge_id}>
                      <td
                        className="otp-log-challenge-id"
                        title={log.challenge_id}
                      >
                        {log.challenge_id}
                      </td>
                      <td>{log.recipient}</td>
                      <td>{log.application_name}</td>

                      <td>
                      <span className={`otp-log-environment ${log.environment}`}>
                        {log.environment}
                      </span>
                    </td>

                      <td>
                        <span
                          className={`otp-log-status ${log.status}`}
                        >
                          {log.status}
                        </span>
                      </td>

                      <td>{log.failed_attempts}</td>
                      <td>{formatDate(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="otp-logs-pagination">
              <span>
                Showing {logs.from}–{logs.to} of {logs.total} records
              </span>

              <div>
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>

                <span>Page {page} of {logs.last_page}</span>

                <button
                  disabled={page >= logs.last_page}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </PortalLayout>
  )
}