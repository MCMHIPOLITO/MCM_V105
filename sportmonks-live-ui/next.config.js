/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    forceSwcTransforms: true
  },
  // Ensure no image optimization issues on Vercel without domains
  images: { unoptimized: true }
};
module.exports = nextConfig;
