import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/portal/', '/admin/', '/api/'],
      },
      {
        userAgent: ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot'],
        allow: '/',
        disallow: ['/portal/', '/admin/', '/api/'],
      },
    ],
    sitemap: 'https://sapcod.com/sitemap.xml',
  };
}
