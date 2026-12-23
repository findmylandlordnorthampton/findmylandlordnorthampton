/** @type {import('next').NextConfig} */
const nextConfig = {
  // The API routes read data/processed/*.json with readFileSync at runtime; make sure
  // those files ship with the serverless functions when deployed (e.g. on Vercel)
  outputFileTracingIncludes: {
    '/api/**': ['./data/processed/*.json'],
  },
  async redirects() {
    return [
      // The Biggest landlords page used to live at /top-owners
      { source: '/top-owners', destination: '/biggest-landlords', permanent: true },
    ]
  },
};

export default nextConfig;
