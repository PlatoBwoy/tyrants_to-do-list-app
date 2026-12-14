import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque } from 'next/font/google'

const font = Bricolage_Grotesque({ subsets: ['latin'] })
export const metadata: Metadata = { title: 'Tick: lists that follow you', description: 'Simple to-do lists that sync across every device.' }
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className={font.className}>{children}</body></html>)
}
