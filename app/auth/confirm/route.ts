import { NextResponse, type NextRequest } from 'next/server'
import { serverClient } from '@/lib/supabase-server'

// Email links land here. Signup links go to the "confirmed" page; recovery links go to /reset, signed in.
export async function GET(req: NextRequest) {
  const token_hash = req.nextUrl.searchParams.get('token_hash')
  const type = req.nextUrl.searchParams.get('type') as any
  let ok = false
  if (token_hash && type) {
    const supabase = await serverClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    ok = !error
    if (ok && type === 'recovery') return NextResponse.redirect(new URL('/reset', req.url))
    await supabase.auth.signOut()
  }
  return NextResponse.redirect(new URL('/confirmed?status=' + (ok ? 'ok' : 'error'), req.url))
}
