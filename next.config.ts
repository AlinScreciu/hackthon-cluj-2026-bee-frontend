import type { NextConfig } from 'next'
import { withSentryConfig } from '@sentry/nextjs'

const nextConfig: NextConfig = {
  // Hide the Next.js dev floating icon during demo recordings. Re-enable for
  // routine local dev by setting NEXT_PUBLIC_DEV_INDICATORS=true.
  devIndicators: process.env.NEXT_PUBLIC_DEV_INDICATORS === 'true'
    ? { position: 'bottom-left' }
    : false,

  // Allow CORS for Go API in production
  async headers() {
    return []
  },

  // Reverse-proxy PostHog through our own origin so ad-blockers don't drop
  // analytics. Set NEXT_PUBLIC_POSTHOG_HOST=/ingest to route through this.
  async rewrites() {
    return [
      { source: '/ingest/static/:path*', destination: 'https://eu-assets.i.posthog.com/static/:path*' },
      { source: '/ingest/:path*', destination: 'https://eu.i.posthog.com/:path*' },
      { source: '/ingest/flags', destination: 'https://eu.i.posthog.com/flags' },
    ]
  },
  // Required by the PostHog reverse-proxy rewrites above.
  skipTrailingSlashRedirect: true,
}

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN, // server-only; uploads source maps at build
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: '/monitoring', // tunnel Sentry through our origin (ad-blocker bypass)
})
