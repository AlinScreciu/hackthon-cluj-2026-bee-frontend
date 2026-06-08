'use client'
// Captures exactly one $pageview per App Router navigation. Paired with
// capture_pageview:false in instrumentation-client.ts to avoid double counts.
// MUST be rendered inside a <Suspense> boundary — useSearchParams without one
// breaks `next build`.
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { usePostHog } from 'posthog-js/react'

export function PostHogPageView() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const posthog = usePostHog()

  useEffect(() => {
    if (!pathname || !posthog) return
    let url = window.origin + pathname
    const qs = searchParams.toString()
    if (qs) url += `?${qs}`
    posthog.capture('$pageview', { $current_url: url })
  }, [pathname, searchParams, posthog])

  return null
}
