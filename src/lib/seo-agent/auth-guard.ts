import { getCurrentUser, TokenPayload } from '@/lib/auth';
import { seoQuery } from '@/lib/seo-db';

export type SeoUser = TokenPayload & { id: string };

export async function requireSeoUser(
  allowedRoles: ('CLIENT' | 'STAFF' | 'MANAGER' | 'SUPER_ADMIN')[]
): Promise<{ user: SeoUser } | { error: string; status: number }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'Unauthorized: Please sign in', status: 401 };
  }
  if (!allowedRoles.includes(user.role)) {
    return { error: 'Forbidden: Insufficient permissions', status: 403 };
  }
  return { user };
}

export async function assertSeoClientAccess(
  user: SeoUser,
  clientId: number
): Promise<boolean> {
  if (user.role === 'SUPER_ADMIN' || user.role === 'MANAGER') {
    return true;
  }
  if (user.role === 'STAFF') {
    const rows = await seoQuery<{ id: number }>(
      `SELECT id FROM seo_clients WHERE id = ? AND (assigned_staff_id = ? OR assigned_staff_id = ?) LIMIT 1`,
      [clientId, user.id, user.email]
    );
    return rows.length > 0;
  }
  if (user.role === 'CLIENT') {
    const rows = await seoQuery<{ id: number }>(
      `SELECT id FROM seo_clients WHERE id = ? AND (organization_id = ? OR organization_id = ?) LIMIT 1`,
      [clientId, user.id, user.email]
    );
    return rows.length > 0;
  }
  return false;
}
