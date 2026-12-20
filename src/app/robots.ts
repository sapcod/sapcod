import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/portal/', '/admin/', '/api/', '/acquisition/', '/checkout/gateway'],
      },
      {
        userAgent: ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot'],
        allow: '/',
        disallow: ['/portal/', '/admin/', '/api/', '/acquisition/', '/checkout/gateway'],
      },
    ],
    sitemap: 'https://sapcod.com/sitemap.xml',
  };
}
