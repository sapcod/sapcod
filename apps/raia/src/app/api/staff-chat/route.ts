import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { buildChatHistoryExcelBuffer, buildChatHistoryTxt } from "@/lib/hr-and-chat";
import { normalizeHierarchyRole } from "@/lib/crm-auto-assign";
import {
  buildAttachmentPayload,
  isAllowedAttachmentKey,
  MAX_CHAT_SUPPORT_ATTACHMENT_BYTES,
} from "@/lib/chat-attachments";
import { signStaffProfileImageUrl } from "@/lib/client-profile-image";

const CHAT_ONLINE_TTL_MS = 25_000;

function formatLastOnlineStatus(
  chatOnline: boolean,
  lastChatSeenAt: Date | null | undefined,
  nowMs = Date.now()
): { isOnline: boolean; lastOnlineAt: string | null; lastOnlineLabel: string } {
  if (!lastChatSeenAt) {
    return {
      isOnline: false,
      lastOnlineAt: null,
      lastOnlineLabel: "Never opened chat",
    };
  }
  const diffMs = Math.max(0, nowMs - lastChatSeenAt.getTime());
  const isOnline = Boolean(chatOnline && diffMs <= CHAT_ONLINE_TTL_MS);
  if (isOnline) {
    return {
      isOnline: true,
      lastOnlineAt: lastChatSeenAt.toISOString(),
      lastOnlineLabel: "Online in chat",
    };
  }
  const mins = Math.floor(diffMs / 60_000);
  let relative: string;
  if (mins < 1) {
    relative = "just now";
  } else if (mins < 60) {
    relative = `${mins}m ago`;
  } else if (mins < 1440) {
    relative = `${Math.floor(mins / 60)}h ago`;
  } else {
    relative = lastChatSeenAt.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return {
    isOnline: false,
    lastOnlineAt: lastChatSeenAt.toISOString(),
    lastOnlineLabel: `Last online ${relative}`,
  };
}

const createGroupSchema = z.object({
  action: z.literal("create_group"),
  name: z.string().trim().min(2, "Group name must be at least 2 characters.").max(100),
  description: z.string().trim().max(400).optional().or(z.literal("")),
  memberIds: z.array(z.string().min(1)).default([]),
});

const startDirectSchema = z.object({
  action: z.literal("start_direct"),
  targetStaffId: z.string().min(1),
});

const sendMessageSchema = z
  .object({
    action: z.literal("send_message"),
    groupId: z.string().min(1),
    body: z.string().trim().max(4000).optional().default(""),
    attachmentStorageKey: z.string().trim().max(500).optional().nullable(),
    attachmentFileName: z.string().trim().max(260).optional().nullable(),
    attachmentMimeType: z.string().trim().max(180).optional().nullable(),
    attachmentSizeBytes: z
      .number()
      .int()
      .min(1)
      .max(MAX_CHAT_SUPPORT_ATTACHMENT_BYTES)
      .optional()
      .nullable(),
  })
  .refine((d) => Boolean(d.body.trim() || d.attachmentStorageKey), {
    message: "Enter a message or attach a file (max 5 MB).",
  });

const patchGroupSchema = z.object({
  action: z.enum(["mark_read", "update_group", "archive_group"]),
  groupId: z.string().min(1),
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional().nullable(),
  memberIds: z.array(z.string().min(1)).optional(),
  isArchived: z.boolean().optional(),
});

function isManagerRole(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export async function GET(req: NextRequest) {
  try {
    const actor = await requireAdmin("VIEWER");
    const isAdmin = isManagerRole(actor.role);

    const groupId = req.nextUrl.searchParams.get("groupId");
    const format = (req.nextUrl.searchParams.get("format") || "json").toLowerCase();
    const search = req.nextUrl.searchParams.get("search")?.trim() || "";
    const fromDate = req.nextUrl.searchParams.get("from")?.trim() || "";
    const toDate = req.nextUrl.searchParams.get("to")?.trim() || "";
    const senderFilter = req.nextUrl.searchParams.get("senderId")?.trim() || "";

    const [me, allStaff, rawGroups] = await Promise.all([
      prisma.adminUser.findUnique({
        where: { id: actor.adminId },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          staffLevel: true,
          department: true,
          designation: true,
          profileImageKey: true,
        },
      }),
      prisma.adminUser.findMany({
        where: { deletedAt: null, isActive: true },
        orderBy: [{ staffLevel: "desc" }, { fullName: "asc" }],
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          staffLevel: true,
          hierarchyRole: true,
          department: true,
          designation: true,
          profileImageKey: true,
          chatOnline: true,
          lastChatSeenAt: true,
        },
      }),
      prisma.staffChatGroup.findMany({
        where: {
          isArchived: false,
          ...(isAdmin
            ? {
                OR: [
                  { groupType: "GROUP" },
                  { members: { some: { staffId: actor.adminId } } },
                ],
              }
            : {
                members: { some: { staffId: actor.adminId } },
              }),
        },
        orderBy: { updatedAt: "desc" },
        include: {
          createdBy: { select: { id: true, fullName: true } },
          members: {
            include: {
              staff: {
                select: {
                  id: true,
                  fullName: true,
                  role: true,
                  staffLevel: true,
                  department: true,
                  designation: true,
                  profileImageKey: true,
                  chatOnline: true,
                  lastChatSeenAt: true,
                },
              },
            },
          },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: {
              sender: { select: { id: true, fullName: true } },
            },
          },
        },
      }),
    ]);

    const nowMs = Date.now();
    const groups = await Promise.all(
      rawGroups.map(async (g) => {
        const myMembership = g.members.find((m) => m.staffId === actor.adminId);
        const unreadCount = myMembership
          ? await prisma.staffChatMessage.count({
              where: {
                groupId: g.id,
                senderId: { not: actor.adminId },
                ...(myMembership.lastReadAt ? { createdAt: { gt: myMembership.lastReadAt } } : {}),
              },
            })
          : 0;
        const otherMember =
          g.groupType === "DIRECT"
            ? g.members.find((m) => m.staffId !== actor.adminId)?.staff
            : null;
        const displayName =
          g.groupType === "DIRECT" && otherMember ? otherMember.fullName : g.name;
        const lastMsg = g.messages[0] || null;
        const peerPresence = otherMember
          ? formatLastOnlineStatus(otherMember.chatOnline, otherMember.lastChatSeenAt, nowMs)
          : null;

        return {
          id: g.id,
          name: displayName,
          rawName: g.name,
          description: g.description,
          groupType: g.groupType,
          createdById: g.createdById,
          createdByName: g.createdBy.fullName,
          unreadCount,
          updatedAt: g.updatedAt,
          memberCount: g.members.length,
          peerAvatarUrl: otherMember
            ? signStaffProfileImageUrl(otherMember.profileImageKey)
            : null,
          peerPresence,
          members: g.members.map((m) => ({
            staffId: m.staff.id,
            fullName: m.staff.fullName,
            role: m.staff.role,
            staffLevel: m.staff.staffLevel,
            department: m.staff.department,
            designation: m.staff.designation,
            profileImageUrl: signStaffProfileImageUrl(m.staff.profileImageKey),
            ...formatLastOnlineStatus(m.staff.chatOnline, m.staff.lastChatSeenAt, nowMs),
          })),
          lastMessage: lastMsg
            ? {
                body:
                  lastMsg.body ||
                  (lastMsg.attachmentFileName
                    ? `Attachment: ${lastMsg.attachmentFileName}`
                    : ""),
                senderName: lastMsg.sender.fullName,
                createdAt: lastMsg.createdAt,
              }
            : null,
        };
      })
    );

    const activeGroup =
      (groupId ? groups.find((g) => g.id === groupId) : groups[0]) || null;

    let messages: Array<{
      id: string;
      groupId: string;
      senderId: string;
      senderName: string;
      senderRole: string;
      senderLevel: number;
      senderDepartment: string;
      body: string;
      messageType: string;
      attachment: ReturnType<typeof buildAttachmentPayload>;
      attachmentSummary: string | null;
      createdAt: Date;
    }> = [];

    if (activeGroup) {
      const dateFilter: { gte?: Date; lte?: Date } = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
        dateFilter.gte = new Date(`${fromDate}T00:00:00.000+05:30`);
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
        dateFilter.lte = new Date(`${toDate}T23:59:59.999+05:30`);
      }

      const rawMessages = await prisma.staffChatMessage.findMany({
        where: {
          groupId: activeGroup.id,
          ...(search ? { body: { contains: search } } : {}),
          ...(senderFilter && senderFilter !== "ALL" ? { senderId: senderFilter } : {}),
          ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {}),
        },
        orderBy: { createdAt: "asc" },
        take: format === "txt" || format === "xlsx" ? 5000 : 400,
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              role: true,
              staffLevel: true,
              department: true,
            },
          },
        },
      });

      messages = rawMessages.map((m) => ({
        id: m.id,
        groupId: m.groupId,
        senderId: m.senderId,
        senderName: m.sender.fullName,
        senderRole: m.sender.role,
        senderLevel: m.sender.staffLevel,
        senderDepartment: m.sender.department,
        body: m.body,
        messageType: m.messageType,
        attachment: buildAttachmentPayload(m),
        attachmentSummary: m.attachmentFileName
          ? `[Attachment: ${m.attachmentFileName} (${Math.max(1, Math.round((m.attachmentSizeBytes ?? 0) / 1024))} KB)]`
          : null,
        createdAt: m.createdAt,
      }));
    }

    if ((format === "txt" || format === "xlsx") && activeGroup) {
      const exportRows = messages.map((m) => ({
        createdAt: m.createdAt,
        senderName: m.senderName,
        senderRole: `${m.senderRole} (L${m.senderLevel})`,
        senderDepartment: m.senderDepartment,
        messageType: m.messageType,
        body: [m.body, m.attachmentSummary].filter(Boolean).join(" "),
      }));
      const safeName = activeGroup.name.replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 40);

      if (format === "txt") {
        const txt = buildChatHistoryTxt(activeGroup.name, exportRows);
        return new NextResponse(txt, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Content-Disposition": `attachment; filename="Chat_${safeName}_History.txt"`,
            "Cache-Control": "no-store",
          },
        });
      }

      const xlsxBuf = buildChatHistoryExcelBuffer(activeGroup.name, exportRows);
      return new NextResponse(new Uint8Array(xlsxBuf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="Chat_${safeName}_History.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json({
      me: me
        ? {
            ...me,
            profileImageUrl: signStaffProfileImageUrl(me.profileImageKey),
            isAdmin,
          }
        : null,
      staffDirectory: allStaff.map((s) => ({
        ...s,
        profileImageUrl: signStaffProfileImageUrl(s.profileImageKey),
        hierarchyRole: normalizeHierarchyRole(s),
        ...formatLastOnlineStatus(s.chatOnline, s.lastChatSeenAt, nowMs),
      })),
      groups,
      activeGroupId: activeGroup?.id ?? null,
      messages,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/staff-chat error:", err);
    return NextResponse.json({ error: "Failed to load staff chat" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const actor = await requireAdmin("VIEWER");
    const rawBodyText = await req.text().catch(() => "");
    let raw: Record<string, unknown> = {};
    if (rawBodyText) {
      try {
        raw = JSON.parse(rawBodyText) as Record<string, unknown>;
      } catch {
        raw = {};
      }
    }

    if (raw.action === "presence") {
      const isOnline = Boolean(raw.isOnline);
      await prisma.adminUser.update({
        where: { id: actor.adminId },
        data: {
          chatOnline: isOnline,
          lastChatSeenAt: new Date(),
        },
      });
      return NextResponse.json({ success: true, isOnline });
    }

    if (raw.action === "create_group") {
      if (!isManagerRole(actor.role)) {
        return NextResponse.json(
          { error: "Only Admin can create discussion groups." },
          { status: 403 }
        );
      }
      const parsed = createGroupSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid group details." },
          { status: 400 }
        );
      }
      const memberSet = new Set([actor.adminId, ...parsed.data.memberIds]);
      const validMembers = await prisma.adminUser.findMany({
        where: { id: { in: Array.from(memberSet) }, deletedAt: null },
        select: { id: true, fullName: true },
      });

      const created = await prisma.staffChatGroup.create({
        data: {
          name: parsed.data.name,
          description: parsed.data.description || null,
          groupType: "GROUP",
          createdById: actor.adminId,
          members: {
            create: validMembers.map((m) => ({
              staffId: m.id,
              role: m.id === actor.adminId ? "ADMIN" : "MEMBER",
              lastReadAt: m.id === actor.adminId ? new Date() : null,
            })),
          },
          messages: {
            create: {
              senderId: actor.adminId,
              messageType: "SYSTEM",
              body: `Group "${parsed.data.name}" created with ${validMembers.length} member(s).`,
            },
          },
        },
      });

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: actor.adminId,
        actorEmail: actor.email,
        action: "STAFF_CHAT_GROUP_CREATED",
        entityType: "StaffChatGroup",
        entityId: created.id,
        details: { groupName: created.name, memberCount: validMembers.length },
      });

      return NextResponse.json({ success: true, groupId: created.id }, { status: 201 });
    }

    if (raw.action === "start_direct") {
      const parsed = startDirectSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: "Target staff member required." }, { status: 400 });
      }
      if (parsed.data.targetStaffId === actor.adminId) {
        return NextResponse.json({ error: "Cannot start direct chat with yourself." }, { status: 400 });
      }
      const target = await prisma.adminUser.findFirst({
        where: { id: parsed.data.targetStaffId, deletedAt: null, isActive: true },
        select: { id: true, fullName: true },
      });
      if (!target) {
        return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
      }

      // Check existing 1-on-1 direct chat between both IDs
      const existingDirects = await prisma.staffChatGroup.findMany({
        where: {
          groupType: "DIRECT",
          isArchived: false,
          AND: [
            { members: { some: { staffId: actor.adminId } } },
            { members: { some: { staffId: target.id } } },
          ],
        },
        select: { id: true },
      });
      if (existingDirects[0]) {
        return NextResponse.json({ success: true, groupId: existingDirects[0].id });
      }

      const created = await prisma.staffChatGroup.create({
        data: {
          name: `Direct: ${actor.fullName} & ${target.fullName}`,
          groupType: "DIRECT",
          createdById: actor.adminId,
          members: {
            create: [
              { staffId: actor.adminId, role: "MEMBER", lastReadAt: new Date() },
              { staffId: target.id, role: "MEMBER" },
            ],
          },
        },
      });

      return NextResponse.json({ success: true, groupId: created.id }, { status: 201 });
    }

    if (raw.action === "send_message") {
      const parsed = sendMessageSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid message." },
          { status: 400 }
        );
      }

      const group = await prisma.staffChatGroup.findFirst({
        where: { id: parsed.data.groupId, isArchived: false },
        include: { members: true },
      });
      if (!group) {
        return NextResponse.json({ error: "Chat group not found." }, { status: 404 });
      }
      const isMember = group.members.some((m) => m.staffId === actor.adminId);
      if (!isMember && !isManagerRole(actor.role)) {
        return NextResponse.json(
          { error: "You are not a member of this discussion group." },
          { status: 403 }
        );
      }

      if (!isMember) {
        await prisma.staffChatMember.create({
          data: {
            groupId: group.id,
            staffId: actor.adminId,
            role: "ADMIN",
            lastReadAt: new Date(),
          },
        });
      } else {
        await prisma.staffChatMember.update({
          where: { groupId_staffId: { groupId: group.id, staffId: actor.adminId } },
          data: { lastReadAt: new Date() },
        });
      }

      const attachmentKey = parsed.data.attachmentStorageKey?.trim() || null;
      if (attachmentKey && !isAllowedAttachmentKey(attachmentKey, "chat-attachments/")) {
        return NextResponse.json(
          { error: "Invalid attachment reference. Re-upload file (max 5 MB)." },
          { status: 400 }
        );
      }

      const message = await prisma.staffChatMessage.create({
        data: {
          groupId: group.id,
          senderId: actor.adminId,
          body: parsed.data.body.trim(),
          messageType: "TEXT",
          attachmentStorageKey: attachmentKey,
          attachmentFileName: attachmentKey ? parsed.data.attachmentFileName ?? "attachment" : null,
          attachmentMimeType: attachmentKey ? parsed.data.attachmentMimeType ?? "application/octet-stream" : null,
          attachmentSizeBytes: attachmentKey ? parsed.data.attachmentSizeBytes ?? null : null,
        },
      });

      await prisma.staffChatGroup.update({
        where: { id: group.id },
        data: { updatedAt: new Date() },
      });

      return NextResponse.json({ success: true, messageId: message.id }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported chat action." }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/staff-chat error:", err);
    return NextResponse.json({ error: "Chat request failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const actor = await requireAdmin("VIEWER");
    const parsed = patchGroupSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid chat update payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.action === "mark_read") {
      await prisma.staffChatMember.updateMany({
        where: { groupId: d.groupId, staffId: actor.adminId },
        data: { lastReadAt: new Date() },
      });
      return NextResponse.json({ success: true });
    }

    if (!isManagerRole(actor.role)) {
      return NextResponse.json(
        { error: "Only Admin can modify or archive chat groups." },
        { status: 403 }
      );
    }

    if (d.action === "archive_group") {
      await prisma.staffChatGroup.update({
        where: { id: d.groupId },
        data: { isArchived: d.isArchived !== false },
      });
      return NextResponse.json({ success: true });
    }

    if (d.action === "update_group") {
      await prisma.staffChatGroup.update({
        where: { id: d.groupId },
        data: {
          ...(d.name ? { name: d.name } : {}),
          ...(d.description !== undefined ? { description: d.description || null } : {}),
        },
      });

      if (Array.isArray(d.memberIds)) {
        const nextSet = new Set([actor.adminId, ...d.memberIds]);
        await prisma.staffChatMember.deleteMany({
          where: { groupId: d.groupId, staffId: { notIn: Array.from(nextSet) } },
        });
        const existing = await prisma.staffChatMember.findMany({
          where: { groupId: d.groupId },
          select: { staffId: true },
        });
        const existingSet = new Set(existing.map((e) => e.staffId));
        const toAdd = Array.from(nextSet).filter((id) => !existingSet.has(id));
        if (toAdd.length > 0) {
          await prisma.staffChatMember.createMany({
            data: toAdd.map((staffId) => ({
              groupId: d.groupId,
              staffId,
              role: staffId === actor.adminId ? "ADMIN" : "MEMBER",
            })),
          });
        }
        await prisma.staffChatMessage.create({
          data: {
            groupId: d.groupId,
            senderId: actor.adminId,
            messageType: "SYSTEM",
            body: `Admin updated group members (${nextSet.size} total member(s)).`,
          },
        });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported chat action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/staff-chat error:", err);
    return NextResponse.json({ error: "Chat update failed" }, { status: 500 });
  }
}
