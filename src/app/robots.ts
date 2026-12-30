import { MetadataRoute } from 'next';

const DISALLOW_PATHS = [
  '/portal/',
  '/admin/',
  '/api/',
  '/acquisition/',
  '/checkout/',
  '/partner/dashboard',
  '/partner/login',
  '/partner/register',
  '/embed/',
  '/lp/',
  '/ads',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/llms.txt', '/llms-full.txt'],
        disallow: DISALLOW_PATHS,
      },
      {
        userAgent: [
          'Googlebot',
          'Bingbot',
          'BingPreview',
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'Claude-SearchBot',
          'Claude-User',
          'Google-Extended',
          'Applebot',
          'Applebot-Extended',
          'Amazonbot',
          'DuckAssistBot',
          'Meta-ExternalAgent',
        ],
        allow: ['/', '/llms.txt', '/llms-full.txt'],
        disallow: DISALLOW_PATHS,
      },
    ],
    host: 'https://sapcod.com',
    sitemap: 'https://sapcod.com/sitemap.xml',
  };
}
