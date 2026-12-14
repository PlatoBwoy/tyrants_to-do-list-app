import Link from 'next/link'

export default function Confirmed({ searchParams }: { searchParams: { status?: string } }) {
  const ok = searchParams.status === 'ok'
  return (
    <main className="solo">
      <div className={'seal ' + (ok ? 'good' : 'bad')} aria-hidden>
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          {ok ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M6 6l12 12M18 6L6 18" />}
        </svg>
      </div>
      <h1>{ok ? 'Email confirmed' : 'This link has expired'}</h1>
      <p className="muted">
        {ok ? 'Your account is ready. Log in to create your first list.' : 'Confirmation links work once and expire after an hour. Log in to request a new one.'}
      </p>
      <Link className="primary wide" href="/login">{ok ? 'Continue to log in' : 'Back to log in'}</Link>
    </main>
  )
}
