/**
 * Returns the canonical production site URL for outbound emails, payment links,
 * and portal invitations, falling back to https://sapcod.com instead of localhost.
 */
export function getSiteUrl(): string {
  const envUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || '').trim().replace(/\/$/, '');
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl;
  }
  return 'https://sapcod.com';
}
