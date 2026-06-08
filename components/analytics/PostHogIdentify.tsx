'use client'
// Keeps PostHog + Sentry user identity in sync with the logged-in session.
// Identifies on login, resets on logout (driven by useMe() going empty after
// the logout handlers call queryClient.clear()).
import { useEffect, useRef } from 'react'
import { usePostHog } from 'posthog-js/react'
import * as Sentry from '@sentry/nextjs'
import { useMe } from '@/lib/api/queries'

export function PostHogIdentify() {
  const posthog = usePostHog()
  const { data } = useMe()
  const user = data?.user
  const identifiedId = useRef<string | null>(null)

  useEffect(() => {
    if (!posthog) return

    if (user && identifiedId.current !== user.id) {
      identifiedId.current = user.id
      // NOTE: never send cnp (PII). Role/county/locality are safe analytics dimensions.
      posthog.identify(user.id, {
        email: user.email,
        name: user.full_name,
        role: user.role,
        county: user.county,
        locality: user.locality,
      })
      posthog.group('role', user.role)
      Sentry.setUser({ id: user.id, email: user.email, username: user.full_name })
    }

    if (!user && identifiedId.current !== null) {
      identifiedId.current = null
      posthog.reset()
      Sentry.setUser(null)
    }
  }, [user, posthog])

  return null
}
