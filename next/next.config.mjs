/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Posts read their images while the site builds, never at runtime. Without
  // this, all of public/ is packed into their functions, near Vercel's limit.
  outputFileTracingExcludes: {
    "/blog/*": ["./public/**/*"],
    "/bits": ["./public/**/*"],
  },
}

export default nextConfig
