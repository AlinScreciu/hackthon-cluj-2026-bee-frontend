// Client-side instrumentation — Next.js loads exactly ONE of these, so both
// PostHog (product analytics) and Sentry (error tracking) initialise here.
import posthog from 'posthog-js'
import * as Sentry from '@sentry/nextjs'

// PostHog — only init when a key is configured so local dev without analytics
// keys doesn't throw. EU Cloud (Frankfurt) keeps Romanian PII in-region.
const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY
if (posthogKey) {
  posthog.init(posthogKey, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com',
    ui_host: 'https://eu.posthog.com',
    defaults: '2025-05-24',
    capture_pageview: false, // captured manually in PostHogPageView to avoid double counts
    capture_pageleave: true,
    person_profiles: 'identified_only', // GDPR: only logged-in users get a person profile
    session_recording: {
      maskAllInputs: true, // never record CNP / OTP / password fields
      maskTextSelector: '*', // mask all rendered text — Romanian PII safety
    },
  })
}

// Sentry (client). DSN absent → SDK stays inert. PostHog owns session replay,
// so Sentry replay is disabled to preserve the free-tier quota.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  enabled: process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_SENTRY_DEBUG === 'true',
})

// Required by Sentry to trace App Router client-side navigations (Next.js 15.3+).
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
