'use client'
import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const router = useRouter()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault(); setError('')
    if (!email.trim() || !password) return setError('Enter your email and password.')
    if (mode === 'up' && password.length < 8) return setError('Use a password with at least 8 characters.')
    setBusy(true)
    if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      setBusy(false)
      if (error) return setError(/confirm/i.test(error.message) ? 'Confirm your email first. Check your inbox for the link we sent.' : 'That email and password don’t match an account.')
      router.replace('/'); router.refresh()
    } else {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
      setBusy(false)
      if (error) return setError(/registered|exists/i.test(error.message) ? 'An account with this email already exists. Log in instead.' : error.message)
      if (data.user && data.user.identities?.length === 0) return setError('An account with this email already exists. Log in instead.')
      if (!data.session) return setSent(true)
      router.replace('/'); router.refresh()
    }
  }
  async function sendReset(e: FormEvent) {
    e.preventDefault(); setError(''); setInfo('')
    if (!email.trim()) return setError('Enter the email you signed up with.')
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim())
    setBusy(false)
    if (error) return setError(error.message)
    setInfo('If an account exists for that email, a reset link is on its way.')
  }
  async function resend() {
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() })
    setInfo(error ? error.message : 'Sent again. It can take a minute to arrive.')
  }

  return (
    <div className="auth">
      <aside className="brand" aria-hidden>
        <div className="logo"><span className="mark">✓</span>Tick</div>
        <div>
          <h2>Get the small things done.</h2>
          <p>Lists that follow you from your phone to your laptop and back.</p>
          <div className="peek">
            <b>Launch week</b><small>2 open</small>
            <div className="pi done"><i />Book the venue</div>
            <div className="pi"><i />Send invites</div>
            <div className="pi"><i />Order name tags <em>Fri</em></div>
          </div>
        </div>
      </aside>
      <main className="panel">
        {forgot ? (
          <div className="card-in">
            <h1>Reset your password</h1>
            <p className="muted">Enter your email and we’ll send a link to choose a new password.</p>
            <form onSubmit={sendReset} noValidate>
              <label>Email<input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} /></label>
              {error && <p className="error" role="alert">{error}</p>}
              {info && <p className="notice" role="status">{info}</p>}
              <button className="primary wide" disabled={busy}>{busy ? 'One moment…' : 'Send reset link'}</button>
            </form>
            <button className="link" onClick={() => { setForgot(false); setError(''); setInfo('') }}>Back to log in</button>
          </div>
        ) : sent ? (
          <div className="card-in">
            <div className="seal good" aria-hidden><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7l8 6 8-6" /></svg></div>
            <h1>Check your inbox</h1>
            <p className="muted">We sent a confirmation link to <b>{email}</b>. Open it to activate your account.</p>
            {info && <p className="notice" role="status">{info}</p>}
            <button className="ghost" onClick={resend}>Resend the email</button>
            <button className="ghost" onClick={() => { setSent(false); setMode('in'); setInfo('') }}>Back to log in</button>
          </div>
        ) : (
          <div className="card-in">
            <h1>{mode === 'in' ? 'Welcome back' : 'Create your account'}</h1>
            <p className="muted">{mode === 'in' ? 'Log in to pick up where you left off.' : 'Free, and ready in under a minute.'}</p>
            <form onSubmit={submit} noValidate>
              <label>Email<input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} /></label>
              <label>Password
                <span className="pw">
                  <input type={show ? 'text' : 'password'} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} placeholder={mode === 'up' ? 'At least 8 characters' : 'Your password'} value={password} onChange={e => setPassword(e.target.value)} />
                  <button type="button" className="ghost" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
                </span>
              </label>
              {mode === 'in' && <button type="button" className="link" style={{ justifySelf: 'start' }} onClick={() => { setForgot(true); setError('') }}>Forgot password?</button>}
              {error && <p className="error" role="alert">{error}</p>}
              <button className="primary wide" disabled={busy}>{busy ? 'One moment…' : mode === 'in' ? 'Log in' : 'Create account'}</button>
            </form>
            <p className="swap">{mode === 'in' ? 'New to Tick?' : 'Already have an account?'}{' '}
              <button className="link" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError('') }}>{mode === 'in' ? 'Create an account' : 'Log in'}</button>
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
