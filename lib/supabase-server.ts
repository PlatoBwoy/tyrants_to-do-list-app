
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

export async function serverClient() {
  const store = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              store.set(name, value, options)
            })
          } catch {
            // Cookie writes are not allowed in some Server Components.
          }
        },
      },
    }
  )
}
