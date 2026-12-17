/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: '/web-development.php',
        destination: '/services/web-saas-development',
        permanent: true,
      },
      {
        source: '/program-development.php',
        destination: '/services/custom-core-software',
        permanent: true,
      },
      {
        source: '/ai-integration.php',
        destination: '/services/ai-integration-agents',
        permanent: true,
      },
      {
        source: '/auto-trading.php',
        destination: '/services/auto-trading-strategy',
        permanent: true,
      },
      {
        source: '/digital-marketing.php',
        destination: '/services/digital-marketing-branding',
        permanent: true,
      },
      {
        source: '/branding-solutions.php',
        destination: '/services/digital-marketing-branding',
        permanent: true,
      },
      {
        source: '/client/index.php',
        destination: '/portal/login',
        permanent: true,
      },
      {
        source: '/client/dashboard.php',
        destination: '/portal/client',
        permanent: true,
      },
      {
        source: '/admin/index.php',
        destination: '/portal/login',
        permanent: true,
      },
      {
        source: '/admin/dashboard.php',
        destination: '/portal/manager',
        permanent: true,
      },
      {
        source: '/quote.php',
        destination: '/#quote',
        permanent: true,
      },
      {
        source: '/contact.php',
        destination: '/#contact',
        permanent: true,
      },
      {
        source: '/faq.php',
        destination: '/#faq',
        permanent: true,
      },
      {
        source: '/about.php',
        destination: '/#about',
        permanent: true,
      },
      {
        source: '/privacy-policy.php',
        destination: '/privacy-policy',
        permanent: true,
      },
      {
        source: '/terms-of-service.php',
        destination: '/terms-of-service',
        permanent: true,
      },
      {
        source: '/cookie-policy.php',
        destination: '/cookie-policy',
        permanent: true,
      },
      {
        source: '/sitemap.php',
        destination: '/sitemap.xml',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    const raiaOrigin = (process.env.RAIA_DEMO_ORIGIN || 'http://127.0.0.1:3002').replace(/\/$/, '');
    return [
      {
        source: '/raia',
        destination: `${raiaOrigin}/raia`,
      },
      {
        source: '/raia/:path*',
        destination: `${raiaOrigin}/raia/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
