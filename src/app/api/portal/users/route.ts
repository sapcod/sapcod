import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { ensureAcquisitionSystemReady } from '@/lib/acquisition-bootstrap';

// GET: Retrieve all users & staff (or filtered by role, plus optional lead/quote candidates)
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    if (!caller || (caller.role !== 'SUPER_ADMIN' && caller.role !== 'MANAGER' && caller.role !== 'STAFF')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const roleFilter = searchParams.get('role')?.toUpperCase();
    const includeCandidates = searchParams.get('includeCandidates') === 'true';

    let users: any[] = [];

    if (caller.role === 'STAFF' || roleFilter === 'CLIENT') {
      users = await withDbRetry(() =>
        prisma.user.findMany({
          where: {
            role: 'CLIENT',
            ...(caller.role === 'STAFF' ? { isActive: true } : {}),
          },
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            role: true,
            isActive: true,
            lastLogin: true,
            createdAt: true,
            clientProfile: {
              select: {
                companyName: true,
                designation: true,
                industry: true,
                websiteUrl: true,
                billingAddress: true,
              },
            },
            _count: {
              select: {
                clientProjects: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        })
      );
    } else {
      const whereClause: Record<string, unknown> = {};
      if (roleFilter && ['SUPER_ADMIN', 'MANAGER', 'STAFF', 'CLIENT'].includes(roleFilter)) {
        whereClause.role = roleFilter;
      }

      users = await withDbRetry(() =>
        prisma.user.findMany({
          where: whereClause,
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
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
                designation: true,
                industry: true,
                websiteUrl: true,
                billingAddress: true,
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
    }

    let candidates: Array<{
      key: string;
      fullName: string;
      email: string;
      phone: string | null;
      companyName: string | null;
      source: string;
    }> = [];

    if (includeCandidates) {
      const existingEmails = new Set(users.map((u) => String(u.email || '').toLowerCase()));
      const seenCandidateEmails = new Set<string>();

      const addCandidate = (item: {
        fullName?: string | null;
        email?: string | null;
        phone?: string | null;
        companyName?: string | null;
        source: string;
      }) => {
        const cleanEmail = String(item.email || '').trim().toLowerCase();
        if (!cleanEmail || !cleanEmail.includes('@')) return;
        if (existingEmails.has(cleanEmail) || seenCandidateEmails.has(cleanEmail)) return;
        seenCandidateEmails.add(cleanEmail);
        candidates.push({
          key: cleanEmail,
          fullName: String(item.fullName || cleanEmail.split('@')[0]).trim(),
          email: cleanEmail,
          phone: item.phone ? String(item.phone).trim() : null,
          companyName: item.companyName ? String(item.companyName).trim() : null,
          source: item.source,
        });
      };

      const [quotes, customerLeads, inquiries, appointments] = await Promise.allSettled([
        prisma.quotation.findMany({
          select: { fullName: true, email: true, phone: true, companyName: true, quoteRef: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        prisma.customerLead.findMany({
          where: { email: { not: null } },
          select: { fullName: true, email: true, mobile: true, companyName: true, source: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        prisma.contactInquiry.findMany({
          select: { name: true, email: true, phone: true, subject: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        prisma.appointment.findMany({
          select: { clientName: true, email: true, phone: true, companyName: true, appointmentRef: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
      ]);

      if (quotes.status === 'fulfilled') {
        quotes.value.forEach((q) =>
          addCandidate({
            fullName: q.fullName,
            email: q.email,
            phone: q.phone,
            companyName: q.companyName,
            source: `Quote ${q.quoteRef}`,
          })
        );
      }
      if (customerLeads.status === 'fulfilled') {
        customerLeads.value.forEach((l) =>
          addCandidate({
            fullName: l.fullName,
            email: l.email,
            phone: l.mobile,
            companyName: l.companyName,
            source: `CRM (${l.source})`,
          })
        );
      }
      if (inquiries.status === 'fulfilled') {
        inquiries.value.forEach((i) =>
          addCandidate({
            fullName: i.name,
            email: i.email,
            phone: i.phone,
            companyName: null,
            source: 'Contact Inquiry',
          })
        );
      }
      if (appointments.status === 'fulfilled') {
        appointments.value.forEach((a) =>
          addCandidate({
            fullName: a.clientName,
            email: a.email,
            phone: a.phone,
            companyName: a.companyName,
            source: `Meeting ${a.appointmentRef}`,
          })
        );
      }

      try {
        await ensureAcquisitionSystemReady();
        const acqLeads = await prisma.acquisitionLead.findMany({
          where: { email: { not: null } },
          select: { name: true, email: true, phone: true, companyOrChannel: true, leadCustomId: true, status: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });
        acqLeads.forEach((al) =>
          addCandidate({
            fullName: al.name,
            email: al.email,
            phone: al.phone,
            companyName: al.companyOrChannel,
            source: `Acquisition ${al.leadCustomId} (${al.status})`,
          })
        );
      } catch {
        // Acquisition system optional here
      }
    }

    return NextResponse.json({
      success: true,
      users,
      ...(includeCandidates ? { candidates } : {}),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error fetching portal users:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Create a new user or staff member directly (SUPER_ADMIN for any role; MANAGER/STAFF for CLIENT onboarding)
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    if (!caller || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(caller.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const fullName = (body.fullName || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const rawPassword = (body.password || '').trim();
    const role = (body.role || 'STAFF').toUpperCase();
    const phone = body.phone ? String(body.phone).trim() : null;
    const companyName = body.companyName ? String(body.companyName).trim() : null;
    const department = (body.department || 'DEVELOPER').toUpperCase();
    const designation = (body.designation || 'Software Specialist').trim();
    const escalationLevel = (body.escalationLevel || 'JUNIOR').toUpperCase();

    if (role !== 'CLIENT' && caller.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Only Super Administrators can create staff, manager, or admin accounts.' },
        { status: 403 }
      );
    }

    const validRoles = ['CLIENT', 'STAFF', 'MANAGER', 'SUPER_ADMIN'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: 'Invalid user role specified.' }, { status: 400 });
    }

    const validEscalationLevels = ['JUNIOR', 'SENIOR_QA', 'DEPT_LEAD', 'MANAGER_ADMIN'];
    const safeEscalationLevel = validEscalationLevels.includes(escalationLevel)
      ? escalationLevel
      : role === 'MANAGER'
      ? 'DEPT_LEAD'
      : 'JUNIOR';

    const validDepartments = ['SALES', 'DEVELOPER', 'AI_TRADING', 'QA', 'MARKETING', 'SUPPORT', 'MANAGEMENT', 'HR', 'OPERATIONS', 'ACCOUNTS'];
    const safeDepartment = validDepartments.includes(department) ? department : 'DEVELOPER';

    const autoGeneratedPassword =
      role === 'CLIENT' && !rawPassword
        ? `SapCod#${crypto.randomBytes(4).toString('hex')}`
        : '';
    const password = rawPassword || autoGeneratedPassword;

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
        include: { staffProfile: true, clientProfile: true },
      })
    );

    if (existing) {
      if (body.returnExistingIfClient && existing.role === 'CLIENT') {
        return NextResponse.json({
          success: true,
          existing: true,
          user: {
            id: existing.id,
            email: existing.email,
            fullName: existing.fullName,
            phone: existing.phone,
            role: existing.role,
            isActive: existing.isActive,
            clientProfile: existing.clientProfile,
          },
        });
      }
      return NextResponse.json({ error: 'A user with this email or username already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    // Create user with appropriate profile
    const newUser = await withDbRetry(() =>
      prisma.user.create({
        data: {
          fullName,
          email,
          phone,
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
                    companyName: companyName || 'Private Client',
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
      temporaryPassword: autoGeneratedPassword || undefined,
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        phone: newUser.phone,
        role: newUser.role,
        isActive: newUser.isActive,
        staffProfile: newUser.staffProfile,
        clientProfile: newUser.clientProfile,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error creating portal user:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH: Update user status (suspend / activate), department, role, client profile, or password
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    if (!caller || !['SUPER_ADMIN', 'MANAGER'].includes(caller.role)) {
      return NextResponse.json({ error: 'Only Administrators or Managers can modify user accounts.' }, { status: 403 });
    }

    const body = await req.json();
    const id = body.id || body.userId;
    const {
      isActive,
      role,
      department,
      designation,
      escalationLevel,
      password,
      fullName,
      phone,
      companyName,
      industry,
      websiteUrl,
      billingAddress,
    } = body;

    if (!id) {
      return NextResponse.json({ error: 'User ID is required.' }, { status: 400 });
    }

    // Target user check
    const targetUser = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id },
        include: { staffProfile: true, clientProfile: true },
      })
    );

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    if (caller.role !== 'SUPER_ADMIN' && targetUser.role !== 'CLIENT') {
      return NextResponse.json({ error: 'Only Super Administrators can modify staff/admin accounts.' }, { status: 403 });
    }

    // Prevent suspending self
    if (caller.id === id && isActive === false) {
      return NextResponse.json({ error: 'You cannot suspend your own administrative account.' }, { status: 400 });
    }

    const updateData: any = {};
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (fullName) updateData.fullName = fullName.trim();
    if (phone !== undefined) updateData.phone = phone ? String(phone).trim() : null;
    if (role && caller.role === 'SUPER_ADMIN') updateData.role = role.toUpperCase();
    if (password && password.trim().length >= 6) {
      updateData.passwordHash = await hashPassword(password.trim());
    }

    const updatedUser = await withDbRetry(async () => {
      const u = await prisma.user.update({
        where: { id },
        data: updateData,
      });

      // Update client profile if client fields supplied
      if (
        u.role === 'CLIENT' &&
        (companyName !== undefined ||
          designation !== undefined ||
          industry !== undefined ||
          websiteUrl !== undefined ||
          billingAddress !== undefined)
      ) {
        const cpData: any = {};
        if (companyName !== undefined) cpData.companyName = companyName ? String(companyName).trim() : null;
        if (designation !== undefined) cpData.designation = designation ? String(designation).trim() : null;
        if (industry !== undefined) cpData.industry = industry ? String(industry).trim() : null;
        if (websiteUrl !== undefined) cpData.websiteUrl = websiteUrl ? String(websiteUrl).trim() : null;
        if (billingAddress !== undefined) cpData.billingAddress = billingAddress ? String(billingAddress).trim() : null;

        if (targetUser.clientProfile) {
          await prisma.clientProfile.update({
            where: { userId: id },
            data: cpData,
          });
        } else {
          await prisma.clientProfile.create({
            data: { userId: id, ...cpData },
          });
        }
      }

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
