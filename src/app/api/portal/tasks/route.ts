import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { processStage4TaskEscalation } from '@/lib/ai-engine';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

// GET: Fetch tasks (filtered by role and department)
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    const whereClause: Record<string, unknown> = {};
    if (projectId) whereClause.projectId = projectId;

    if (user.role === 'STAFF') {
      // Show assigned tasks, reviewed tasks, or tasks in their department
      whereClause.OR = [
        { assignedStaffId: user.id },
        { currentReviewerId: user.id },
        { department: user.department },
      ];
    } else if (user.role === 'CLIENT') {
      // Show tasks for client projects only
      whereClause.project = { clientUserId: user.id };
    }

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: {
        assignedStaff: { select: { id: true, fullName: true, email: true } },
        currentReviewer: { select: { id: true, fullName: true, email: true } },
        project: { select: { id: true, title: true, projectCode: true, progressPct: true } },
        escalationLogs: {
          include: {
            fromStaff: { select: { fullName: true } },
            toStaff: { select: { fullName: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ success: true, tasks });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Create a new task (Manager / Super Admin)
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const { projectId, milestoneId, title, description, department, priority, assignedStaffId, dueDate } = body;

    if (!projectId || !title || !description) {
      return NextResponse.json({ error: 'Project, title, and description are required.' }, { status: 400 });
    }

    const task = await prisma.task.create({
      data: {
        projectId,
        milestoneId: milestoneId || null,
        title,
        description,
        department: department || 'DEVELOPER',
        priority: priority || 'MEDIUM',
        status: 'TODO',
        escalationLevel: 'JUNIOR',
        assignedStaffId: assignedStaffId || null,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
    });

    return NextResponse.json({ success: true, task, message: 'Task assigned successfully.' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH: Bottom-up Task Escalation and Status Transition
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await req.json();
    const { taskId, action, comment } = body;

    if (!taskId) {
      return NextResponse.json({ error: 'Task ID is required.' }, { status: 400 });
    }

    // Bottom-Up Escalation Trigger
    if (action === 'ESCALATE_OR_COMPLETE') {
      const updated = await processStage4TaskEscalation(taskId, user.id, comment);
      return NextResponse.json({
        success: true,
        task: updated,
        message: 'Task escalated to next hierarchical level & client progress updated.',
      });
    }

    // 1-Click Sync to Client Workspace
    if (action === 'SYNC_TO_CLIENT') {
      const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: { project: true },
      });
      if (!task || !task.projectId) {
        return NextResponse.json({ error: 'Task is not linked to an active project.' }, { status: 400 });
      }

      const allTasks = await prisma.task.findMany({
        where: { projectId: task.projectId },
      });
      const completedCount = allTasks.filter((t) => t.status === 'COMPLETED' || t.status === 'APPROVED').length;
      const progress = allTasks.length > 0 ? Math.min(100, Math.round((completedCount / allTasks.length) * 100)) : 0;

      const updatedProject = await prisma.project.update({
        where: { id: task.projectId },
        data: { progressPct: progress, updatedAt: new Date() },
      });

      return NextResponse.json({
        success: true,
        message: `Synced with Client Workspace! Delivery gauge advanced to ${progress}%.`,
        project: updatedProject,
      });
    }

    // Direct status, department delegation, or staff assignment (Drag & Drop support)
    const updateData: Record<string, unknown> = {};
    if (body.status) {
      updateData.status = body.status;
      if (body.status === 'COMPLETED') updateData.completedAt = new Date();
    }
    if (body.department) {
      updateData.department = body.department;
    }
    if (body.assignedStaffId !== undefined) {
      updateData.assignedStaffId = body.assignedStaffId;
    }
    if (body.priority) {
      updateData.priority = body.priority;
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        assignedStaff: { select: { fullName: true, email: true } },
        project: { select: { title: true, projectCode: true } },
      },
    });

    return NextResponse.json({
      success: true,
      task: updated,
      message: body.department
        ? `Task delegated to ${body.department} department.`
        : 'Task updated successfully.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
