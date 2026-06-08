'use client'
// Last-resort error boundary for the App Router. Reports uncaught render
// crashes to Sentry and shows a minimal fallback.
import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="ro">
      <body>
        <p>A apărut o eroare neașteptată. Reîncarcă pagina.</p>
      </body>
    </html>
  )
}
