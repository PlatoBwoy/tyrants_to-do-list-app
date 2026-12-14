'use client'
import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Reset() {
  const router = useRouter()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault(); setError('')
    if (pw.length < 8) return setError('Use a password with at least 8 characters.')
    if (pw !== pw2) return setError('The two passwords don’t match.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setError(error.message)
    router.replace('/'); router.refresh()
  }

  return (
    <main className="solo">
      <div className="card-in">
        <h1>Choose a new password</h1>
        <p className="muted">You’ll be logged in as soon as it’s saved.</p>
        <form onSubmit={submit} noValidate>
          <label>New password<input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
          <label>Confirm password<input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary wide" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
        </form>
      </div>
    </main>
  )
}
