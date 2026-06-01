import type { NextConfig } from 'next'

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
}

export default nextConfig
