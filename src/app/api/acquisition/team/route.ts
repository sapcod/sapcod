import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth, recordAcquisitionAudit } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const [users, teams] = await Promise.all([
      prisma.acquisitionUser.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          role: true,
          phone: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
          teamId: true,
          team: { select: { id: true, name: true } },
          _count: {
            select: {
              assignedLeads: true,
              proposals: true,
              dailyActivities: true,
            },
          },
        },
      }),
      prisma.acquisitionTeam.findMany({
        include: {
          manager: { select: { id: true, fullName: true } },
          _count: { select: { members: true, leads: true } },
        },
      }),
    ]);

    return NextResponse.json({ success: true, users, teams });
  } catch (err: unknown) {
    console.error('Error fetching acquisition team:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req, ['SUPER_ADMIN', 'ACQUISITION_ADMIN']);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const body = await req.json();

    const username = (body.username || '').trim().toLowerCase();
    const email = (body.email || '').trim().toLowerCase();
    const fullName = (body.fullName || '').trim();
    const password = (body.password || '').trim();
    const role = (body.role || 'SALES_EXECUTIVE').toUpperCase();
    const phone = body.phone?.trim() || null;
    const teamId = body.teamId || null;

    if (!username || !email || !fullName || !password) {
      return NextResponse.json(
        { error: 'Username, email, full name, and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existing = await prisma.acquisitionUser.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'A user with this username or email already exists' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await prisma.acquisitionUser.create({
      data: {
        username,
        email,
        fullName,
        passwordHash,
        role: role as any,
        phone,
        teamId,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        phone: true,
        isActive: true,
        teamId: true,
      },
    });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'CREATE_USER',
      entity: 'USER',
      entityId: newUser.id,
      details: `Created user ${newUser.username} with role ${newUser.role}`,
    });

    return NextResponse.json({ success: true, user: newUser });
  } catch (err: unknown) {
    console.error('Error creating user:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req, ['SUPER_ADMIN', 'ACQUISITION_ADMIN']);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const body = await req.json();
    const { id, isActive, role, fullName, phone, teamId, newPassword } = body;

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Prevent deactivating own account
    if (id === caller.userId && isActive === false) {
      return NextResponse.json({ error: 'You cannot deactivate your own account' }, { status: 400 });
    }

    const updateData: any = {};
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (role !== undefined) updateData.role = role;
    if (fullName !== undefined) updateData.fullName = fullName.trim();
    if (phone !== undefined) updateData.phone = phone.trim();
    if (teamId !== undefined) updateData.teamId = teamId || null;
    if (newPassword && newPassword.trim().length >= 6) {
      updateData.passwordHash = await bcrypt.hash(newPassword.trim(), 10);
    }

    const updated = await prisma.acquisitionUser.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        teamId: true,
      },
    });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'UPDATE_USER',
      entity: 'USER',
      entityId: id,
      details: `Updated user profile/status for ${updated.username}`,
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (err: unknown) {
    console.error('Error updating user:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

