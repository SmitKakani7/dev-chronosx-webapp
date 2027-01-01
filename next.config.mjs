/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: [
    '**.devtunnels.ms',
    '192.168.0.153',
    'localhost',
    '127.0.0.1',
    '*.ngrok-free.dev',
    'oops-swinger-splashy.ngrok-free.dev',
  ],
  distDir: process.env.NEXT_DIST_DIR || '.next',
  compress: true,
  httpAgentOptions: {
    keepAlive: false,
  },
  sassOptions: {
    silenceDeprecations: ['legacy-js-api', 'import'],
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
  generateBuildId: async () => {
    return process.env.BUILD_ID || `deploy-${Date.now()}`;
  },
  experimental: {
    optimizePackageImports: [
      'framer-motion',
      'lightweight-charts',
      'react-apexcharts',
      'apexcharts',
      'technicalindicators',
      '@supabase/supabase-js',
      'react-phone-number-input',
    ],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    // 75 is the default; 90 is for large hero photos, where 75 looks soft.
    qualities: [75, 90],
  },
  async headers() {
    const coopHeaders = [
      {
        key: 'Cross-Origin-Opener-Policy',
        value: 'same-origin-allow-popups',
      },
    ];
    return [
      { source: '/onboarding', headers: coopHeaders },
      { source: '/:lang/onboarding', headers: coopHeaders },
      { source: '/steper', headers: coopHeaders },
      { source: '/:lang/steper', headers: coopHeaders },
    ];
  },
  async rewrites() {
    const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'https://thirsty-spoiler-cartel.ngrok-free.dev').replace(/\/+$/, '');
    return [
      {
        source: '/api/v1/chart/:path*',
        destination: `${backendUrl}/api/v1/chart/:path`,
      },
    ];
  },
};

export default nextConfig;

