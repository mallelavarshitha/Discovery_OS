/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: '/knowledge', destination: '/dashboard/knowledge', permanent: false },
      { source: '/ideas', destination: '/dashboard/ideas', permanent: false },
      { source: '/gaps', destination: '/dashboard/gaps', permanent: false },
      { source: '/hypotheses', destination: '/dashboard/hypotheses', permanent: false },
      { source: '/experiments', destination: '/dashboard/experiments', permanent: false },
      { source: '/patents', destination: '/dashboard/patents', permanent: false },
      { source: '/projects', destination: '/dashboard', permanent: false },
      { source: '/settings', destination: '/dashboard/settings', permanent: false },
    ];
  },
};

export default nextConfig;
