import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/portal/super-admin', '/portal/manager', '/portal/staff', '/api/portal/'],
      },
    ],
    sitemap: 'https://sapcod.com/sitemap.xml',
  };
}
