import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';

// GET: Retrieve all users & staff with profiles and counts
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    if (!caller || (caller.role !== 'SUPER_ADMIN' && caller.role !== 'MANAGER' && caller.role !== 'STAFF')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    if (caller.role === 'STAFF') {
      const clients = await withDbRetry(() =>
        prisma.user.findMany({
          where: { role: 'CLIENT', isActive: true },
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            clientProfile: { select: { companyName: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      );
      return NextResponse.json({ success: true, users: clients });
    }

    const users = await withDbRetry(() =>
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
          staffProfile: {
            select: {
              department: true,
              designation: true,
              escalationLevel: true,
            },
          },
          clientProfile: {
            select: {
              companyName: true,
            },
          },
          _count: {
            select: {
              assignedTasks: true,
              clientProjects: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })
    );

    return NextResponse.json({ success: true, users });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error fetching portal users:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Create a new user or staff member directly
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    if (!caller || caller.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Only Super Administrators can create users and staff.' }, { status: 403 });
    }

    const body = await req.json();
    const fullName = (body.fullName || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = (body.password || '').trim();
    const role = (body.role || 'STAFF').toUpperCase();
    const department = (body.department || 'DEVELOPER').toUpperCase();
    const designation = (body.designation || 'Software Specialist').trim();
    const escalationLevel = (body.escalationLevel || 'JUNIOR').toUpperCase();
    const validEscalationLevels = ['JUNIOR', 'SENIOR_QA', 'DEPT_LEAD', 'MANAGER_ADMIN'];
    const safeEscalationLevel = validEscalationLevels.includes(escalationLevel)
      ? escalationLevel
      : role === 'MANAGER'
      ? 'DEPT_LEAD'
      : 'JUNIOR';

    const validDepartments = ['SALES', 'DEVELOPER', 'AI_TRADING', 'QA', 'MARKETING', 'SUPPORT', 'MANAGEMENT', 'HR', 'OPERATIONS', 'ACCOUNTS'];
    const safeDepartment = validDepartments.includes(department) ? department : 'DEVELOPER';

    if (!fullName || !email || !password) {
      return NextResponse.json({ error: 'Full name, email/username, and password are required.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters long.' }, { status: 400 });
    }

    // Check if email already exists
    const existing = await withDbRetry(() =>
      prisma.user.findFirst({
        where: { email },
      })
    );

    if (existing) {
      return NextResponse.json({ error: 'A user with this email or username already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    // Create user with appropriate profile
    const newUser = await withDbRetry(() =>
      prisma.user.create({
        data: {
          fullName,
          email,
          passwordHash,
          role: role as any,
          isActive: true,
          ...(role === 'STAFF' || role === 'MANAGER' || role === 'SUPER_ADMIN'
            ? {
                staffProfile: {
                  create: {
                    department: safeDepartment as any,
                    designation,
                    escalationLevel: safeEscalationLevel as any,
                  },
                },
              }
            : {
                clientProfile: {
                  create: {
                    companyName: body.companyName || 'Private Client',
                  },
                },
              }),
        },
        include: {
          staffProfile: true,
          clientProfile: true,
        },
      })
    );

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        role: newUser.role,
        isActive: newUser.isActive,
        staffProfile: newUser.staffProfile,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error creating portal user:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH: Update user status (suspend / activate), department, role, or password
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    if (!caller || caller.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Only Super Administrators can modify user accounts.' }, { status: 403 });
    }

    const body = await req.json();
    const { id, isActive, role, department, designation, escalationLevel, password, fullName } = body;

    if (!id) {
      return NextResponse.json({ error: 'User ID is required.' }, { status: 400 });
    }

    // Target user check
    const targetUser = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id },
        include: { staffProfile: true },
      })
    );

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    // Prevent suspending self
    if (caller.id === id && isActive === false) {
      return NextResponse.json({ error: 'You cannot suspend your own administrative account.' }, { status: 400 });
    }

    const updateData: any = {};
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (fullName) updateData.fullName = fullName.trim();
    if (role) updateData.role = role.toUpperCase();
    if (password && password.trim().length >= 6) {
      updateData.passwordHash = await hashPassword(password.trim());
    }

    const updatedUser = await withDbRetry(async () => {
      const u = await prisma.user.update({
        where: { id },
        data: updateData,
      });

      // Update staff profile if department or designation supplied
      if (department || designation || escalationLevel) {
        if (targetUser.staffProfile) {
          await prisma.staffProfile.update({
            where: { userId: id },
            data: {
              ...(department ? { department: department.toUpperCase() as any } : {}),
              ...(designation ? { designation: designation.trim() } : {}),
              ...(escalationLevel ? { escalationLevel: escalationLevel.toUpperCase() as any } : {}),
            },
          });
        } else if (u.role === 'STAFF' || u.role === 'MANAGER' || u.role === 'SUPER_ADMIN') {
          await prisma.staffProfile.create({
            data: {
              userId: id,
              department: (department || 'DEVELOPER').toUpperCase() as any,
              designation: designation || 'Software Specialist',
              escalationLevel: (escalationLevel || 'JUNIOR').toUpperCase() as any,
            },
          });
        }
      }

      return prisma.user.findUnique({
        where: { id },
        include: { staffProfile: true, clientProfile: true },
      });
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error updating portal user:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// DELETE: Delete a user and cascade their profile
export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    if (!caller || caller.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Only Super Administrators can delete user accounts.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'User ID is required.' }, { status: 400 });
    }

    // Safety checks
    if (caller.id === id) {
      return NextResponse.json({ error: 'You cannot delete your own account while logged in.' }, { status: 400 });
    }

    const targetUser = await withDbRetry(() => prisma.user.findUnique({ where: { id } }));
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    if (targetUser.email === 'superadmin@sapcod.com') {
      return NextResponse.json({ error: 'The primary system Super Administrator cannot be deleted.' }, { status: 400 });
    }

    // Delete related records safely before removing user
    await withDbRetry(async () => {
      // Unlink assigned tasks so foreign keys don't block
      await prisma.task.updateMany({
        where: { assignedStaffId: id },
        data: { assignedStaffId: null },
      });

      // Remove staff profile
      await prisma.staffProfile.deleteMany({
        where: { userId: id },
      });

      // Remove client profile
      await prisma.clientProfile.deleteMany({
        where: { userId: id },
      });

      // Delete the user
      await prisma.user.delete({
        where: { id },
      });
    });

    return NextResponse.json({ success: true, message: 'User deleted successfully.' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error deleting portal user:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
