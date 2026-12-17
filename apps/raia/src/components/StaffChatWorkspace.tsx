"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Send,
  Settings2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  ChatAttachmentBubble,
  PendingAttachmentChip,
  type MessageAttachmentDTO,
  type UploadedPendingAttachment,
} from "@/components/ChatAttachmentView";

interface ChatStaffMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
  staffLevel: number;
  hierarchyRole: string;
  department: string;
  designation: string | null;
  profileImageUrl?: string | null;
  isOnline?: boolean;
  lastOnlineAt?: string | null;
  lastOnlineLabel?: string;
}

interface ChatGroup {
  id: string;
  name: string;
  rawName: string;
  description: string | null;
  groupType: "GROUP" | "DIRECT";
  createdById: string;
  createdByName: string;
  unreadCount: number;
  updatedAt: string;
  memberCount: number;
  peerAvatarUrl?: string | null;
  peerPresence?: {
    isOnline: boolean;
    lastOnlineAt: string | null;
    lastOnlineLabel: string;
  } | null;
  members: Array<{
    staffId: string;
    fullName: string;
    role: string;
    staffLevel: number;
    department: string;
    designation: string | null;
    profileImageUrl?: string | null;
    isOnline?: boolean;
    lastOnlineAt?: string | null;
    lastOnlineLabel?: string;
  }>;
  lastMessage: {
    body: string;
    senderName: string;
    createdAt: string;
  } | null;
}

interface ChatMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderLevel: number;
  senderDepartment: string;
  body: string;
  messageType: "TEXT" | "SYSTEM";
  attachment?: MessageAttachmentDTO | null;
  createdAt: string;
}

interface MeInfo {
  id: string;
  fullName: string;
  email: string;
  role: string;
  staffLevel: number;
  department: string;
  isAdmin: boolean;
}

export function StaffChatWorkspace() {
  const [me, setMe] = useState<MeInfo | null>(null);
  const [staffDirectory, setStaffDirectory] = useState<ChatStaffMember[]>([]);
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [msgText, setMsgText] = useState("");
  const [pendingAttachment, setPendingAttachment] =
    useState<UploadedPendingAttachment | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // History Search & Date Filters
  const [showFilters, setShowFilters] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [senderFilter, setSenderFilter] = useState("ALL");
  const [sidebarQuery, setSidebarQuery] = useState("");

  // Admin Create / Edit Group Modal
  const [groupModalMode, setGroupModalMode] = useState<"create" | "edit" | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prevMsgCountRef = useRef(0);

  const loadChat = useCallback(
    async (explicitGroupId?: string) => {
      try {
        const gid = explicitGroupId ?? selectedGroupId;
        const qs = new URLSearchParams();
        if (gid) qs.set("groupId", gid);
        if (historySearch.trim()) qs.set("search", historySearch.trim());
        if (fromDate) qs.set("from", fromDate);
        if (toDate) qs.set("to", toDate);
        if (senderFilter && senderFilter !== "ALL") qs.set("senderId", senderFilter);

        const res = await fetch(`/api/staff-chat?${qs.toString()}`, { cache: "no-store" });
        const j = await res.json();
        if (!res.ok) {
          setErr(j.error || "Could not load chat.");
          return;
        }
        setMe(j.me || null);
        setStaffDirectory(j.staffDirectory || []);
        setGroups(j.groups || []);
        if (!gid && j.activeGroupId) {
          setSelectedGroupId(j.activeGroupId);
        }
        setMessages(j.messages || []);
      } catch {
        setErr("Network error loading chat.");
      } finally {
        setLoading(false);
      }
    },
    [selectedGroupId, historySearch, fromDate, toDate, senderFilter]
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void loadChat();
    }, 0);
    return () => clearTimeout(id);
  }, [loadChat]);

  useEffect(() => {
    const id = setInterval(() => {
      void loadChat();
    }, 4500);
    return () => clearInterval(id);
  }, [loadChat]);

  // Strict Staff-Chat-Only Online Presence: only active while viewing /staff/chat or /admin/chat.
  useEffect(() => {
    const pingPresence = (isOnline: boolean, beacon = false) => {
      const payload = JSON.stringify({ action: "presence", isOnline });
      if (
        beacon &&
        typeof navigator !== "undefined" &&
        typeof navigator.sendBeacon === "function"
      ) {
        navigator.sendBeacon(
          "/api/staff-chat",
          new Blob([payload], { type: "application/json" })
        );
        return;
      }
      void fetch("/api/staff-chat", {
        method: "POST",
        keepalive: !isOnline,
        headers: { "Content-Type": "application/json" },
        body: payload,
      }).catch(() => null);
    };

    const initiallyVisible =
      typeof document === "undefined" || document.visibilityState === "visible";
    pingPresence(initiallyVisible);

    const intervalId = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        pingPresence(true);
      }
    }, 12000);

    const handleVisibility = () => {
      pingPresence(document.visibilityState === "visible");
    };
    const handleUnload = () => {
      pingPresence(false, true);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handleUnload);
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handleUnload);
      window.removeEventListener("beforeunload", handleUnload);
      pingPresence(false, false);
    };
  }, []);

  useEffect(() => {
    if (messages.length > prevMsgCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  const markRead = async (gid: string) => {
    await fetch("/api/staff-chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", groupId: gid }),
    }).catch(() => null);
  };

  const handleSelectGroup = (gid: string) => {
    prevMsgCountRef.current = 0;
    setSelectedGroupId(gid);
    void markRead(gid);
    void loadChat(gid);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr(null);
    if (file.size > 5 * 1024 * 1024) {
      setErr("File exceeds the 5 MB limit for Staff Chat attachments.");
      return;
    }
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/staff-chat/attachment", {
        method: "POST",
        body: fd,
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Could not upload attachment.");
      } else if (j.attachment) {
        setPendingAttachment(j.attachment as UploadedPendingAttachment);
      }
    } catch {
      setErr("Network error while uploading attachment.");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const draft = msgText.trim();
    if (!activeGroup || (!draft && !pendingAttachment) || sending || uploadingFile) return;
    setSending(true);
    setErr(null);
    const attached = pendingAttachment;
    setMsgText("");
    setPendingAttachment(null);
    try {
      const res = await fetch("/api/staff-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_message",
          groupId: activeGroup.id,
          body: draft,
          attachmentStorageKey: attached?.storageKey ?? null,
          attachmentFileName: attached?.fileName ?? null,
          attachmentMimeType: attached?.mimeType ?? null,
          attachmentSizeBytes: attached?.sizeBytes ?? null,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Could not send message.");
        setMsgText(draft);
        setPendingAttachment(attached);
      } else {
        await loadChat(activeGroup.id);
      }
    } finally {
      setSending(false);
    }
  };

  const handleStartDirect = async (targetStaffId: string) => {
    setErr(null);
    const res = await fetch("/api/staff-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start_direct", targetStaffId }),
    });
    const j = await res.json();
    if (!res.ok) {
      setErr(j.error || "Could not open direct message.");
    } else if (j.groupId) {
      prevMsgCountRef.current = 0;
      setSelectedGroupId(j.groupId);
      await loadChat(j.groupId);
    }
  };

  const openCreateGroupModal = () => {
    setGroupModalMode("create");
    setGroupName("");
    setGroupDesc("");
    setSelectedMembers(staffDirectory.map((s) => s.id));
  };

  const openEditGroupModal = () => {
    if (!activeGroup || activeGroup.groupType !== "GROUP") return;
    setGroupModalMode("edit");
    setGroupName(activeGroup.rawName);
    setGroupDesc(activeGroup.description || "");
    setSelectedMembers(activeGroup.members.map((m) => m.staffId));
  };

  const saveGroupModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setNotice(null);
    if (groupModalMode === "create") {
      const res = await fetch("/api/staff-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_group",
          name: groupName,
          description: groupDesc,
          memberIds: selectedMembers,
        }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Could not create group.");
      else {
        setNotice(`Discussion group "${groupName}" created.`);
        setGroupModalMode(null);
        setSelectedGroupId(j.groupId);
        await loadChat(j.groupId);
      }
    } else if (groupModalMode === "edit" && activeGroup) {
      const res = await fetch("/api/staff-chat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_group",
          groupId: activeGroup.id,
          name: groupName,
          description: groupDesc,
          memberIds: selectedMembers,
        }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Could not update group.");
      else {
        setNotice(`Updated group "${groupName}".`);
        setGroupModalMode(null);
        await loadChat(activeGroup.id);
      }
    }
  };

  const handleArchiveGroup = async () => {
    if (!activeGroup || !window.confirm(`Archive chat group "${activeGroup.name}"?`)) return;
    const res = await fetch("/api/staff-chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "archive_group",
        groupId: activeGroup.id,
        isArchived: true,
      }),
    });
    if (res.ok) {
      setNotice(`Archived "${activeGroup.name}".`);
      setSelectedGroupId("");
      await loadChat("");
    }
  };

  const toggleMemberSelection = (id: string) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const exportParams = useMemo(() => {
    const qs = new URLSearchParams();
    if (activeGroup) qs.set("groupId", activeGroup.id);
    if (historySearch.trim()) qs.set("search", historySearch.trim());
    if (fromDate) qs.set("from", fromDate);
    if (toDate) qs.set("to", toDate);
    if (senderFilter && senderFilter !== "ALL") qs.set("senderId", senderFilter);
    return qs;
  }, [activeGroup, historySearch, fromDate, toDate, senderFilter]);

  const filteredGroups = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    return groups.filter((g) => !q || g.name.toLowerCase().includes(q));
  }, [groups, sidebarQuery]);

  const directPeers = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    return staffDirectory.filter(
      (s) =>
        s.id !== me?.id &&
        (!q ||
          s.fullName.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q))
    );
  }, [staffDirectory, me?.id, sidebarQuery]);

  const discussionGroups = filteredGroups.filter((g) => g.groupType === "GROUP");
  const directThreads = filteredGroups.filter((g) => g.groupType === "DIRECT");

  return (
    <div className="space-y-4">
      {notice && (
        <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2 text-xs font-bold text-[#084853]">
          {notice}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2 text-xs font-bold text-[#E11D48]">
          {err}
        </div>
      )}

      <div className="grid min-h-[620px] overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-sm lg:grid-cols-12">
        {/* LEFT PANE: Admin Groups + Direct Team Threads */}
        <div className="flex flex-col border-b border-[#E2ECEF] bg-[#F4FAFB] lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="space-y-2.5 border-b border-[#E2ECEF] bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold tracking-wide text-[#0F172A] uppercase">
                Channels &amp; Staff
              </p>
              {me?.isAdmin ? (
                <button
                  type="button"
                  onClick={openCreateGroupModal}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B5D6B] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                >
                  <Plus className="h-3.5 w-3.5" /> New Group
                </button>
              ) : (
                <span className="rounded-full bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                  Admin creates groups
                </span>
              )}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
              <input
                value={sidebarQuery}
                onChange={(e) => setSidebarQuery(e.target.value)}
                placeholder="Search groups or staff..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-[540px] flex-1 space-y-4 overflow-y-auto p-3">
            {/* Admin-Created Discussion Groups */}
            <div>
              <p className="mb-1.5 px-1 text-[10px] font-extrabold tracking-wider text-[#64748B] uppercase">
                Discussion Groups ({discussionGroups.length})
              </p>
              {discussionGroups.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E2ECEF] bg-white p-3 text-[11px] text-[#64748B]">
                  {me?.isAdmin
                    ? 'No discussion groups yet. Click "+ New Group" above to create one for your team.'
                    : "No discussion groups assigned yet. Admin will add you to team groups."}
                </p>
              ) : (
                <div className="space-y-1">
                  {discussionGroups.map((g) => {
                    const active = g.id === selectedGroupId;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleSelectGroup(g.id)}
                        className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                          active
                            ? "bg-[#0B5D6B] text-white shadow-xs"
                            : "bg-white text-[#0F172A] ring-1 ring-[#E2ECEF]/70 hover:bg-[#F4FAFB]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Users className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#E6F7FA]" : "text-[#0B5D6B]"}`} />
                            <p className="truncate text-xs font-bold">{g.name}</p>
                          </div>
                          <p
                            className={`mt-0.5 truncate text-[10.5px] ${
                              active ? "text-[#E6F7FA]" : "text-[#64748B]"
                            }`}
                          >
                            {g.lastMessage
                              ? `${g.lastMessage.senderName}: ${g.lastMessage.body}`
                              : `${g.memberCount} member(s)`}
                          </p>
                        </div>
                        {g.unreadCount > 0 && (
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                              active ? "bg-white text-[#0B5D6B]" : "bg-[#0B5D6B] text-white"
                            }`}
                          >
                            {g.unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Direct Chats */}
            {directThreads.length > 0 && (
              <div>
                <p className="mb-1.5 px-1 text-[10px] font-extrabold tracking-wider text-[#64748B] uppercase">
                  Direct Chats ({directThreads.length})
                </p>
                <div className="space-y-1">
                  {directThreads.map((g) => {
                    const active = g.id === selectedGroupId;
                    const peerOnline = Boolean(g.peerPresence?.isOnline);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleSelectGroup(g.id)}
                        className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                          active
                            ? "bg-[#0B5D6B] text-white"
                            : "bg-white text-[#0F172A] ring-1 ring-[#E2ECEF]/70 hover:bg-[#F4FAFB]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <div className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6F7FA] text-[9px] font-extrabold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                              {g.peerAvatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={g.peerAvatarUrl}
                                  alt={g.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                g.name.slice(0, 2).toUpperCase()
                              )}
                              <span
                                className={`absolute right-0 bottom-0 h-2 w-2 rounded-full ring-1 ring-white ${
                                  peerOnline ? "bg-[#059669]" : "bg-[#E2ECEF]"
                                }`}
                              />
                            </div>
                            <p className="truncate text-xs font-bold">{g.name}</p>
                            <span
                              className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                peerOnline
                                  ? active
                                    ? "bg-white/20 text-white"
                                    : "bg-[#ECFDF5] text-[#059669] ring-1 ring-[#059669]/30"
                                  : active
                                    ? "bg-white/15 text-[#E6F7FA]"
                                    : "bg-[#F4FAFB] text-[#475569]"
                              }`}
                            >
                              {peerOnline ? "Online" : "Offline"}
                            </span>
                          </div>
                          <p
                            className={`mt-0.5 truncate text-[10px] ${
                              active ? "text-[#E6F7FA]" : "text-[#64748B]"
                            }`}
                          >
                            {g.lastMessage
                              ? g.lastMessage.body
                              : g.peerPresence?.lastOnlineLabel || "Direct conversation"}
                          </p>
                        </div>
                        {g.unreadCount > 0 && (
                          <span className="rounded-full bg-[#E11D48] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                            {g.unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Start 1-to-1 Staff Chat */}
            <div>
              <div className="mb-1.5 flex items-center justify-between px-1">
                <p className="text-[10px] font-extrabold tracking-wider text-[#64748B] uppercase">
                  Team Status ({directPeers.filter((p) => p.isOnline).length}/{directPeers.length} Online)
                </p>
              </div>
              <div className="space-y-1.5">
                {directPeers.map((peer) => {
                  const isPeerOnline = Boolean(peer.isOnline);
                  return (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => void handleStartDirect(peer.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                        isPeerOnline
                          ? "border-[#E2ECEF] bg-[#E6F7FA]/40 hover:bg-[#D2F0F6]"
                          : "border-[#E2ECEF]/80 bg-white hover:border-[#E2ECEF] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6F7FA] text-[10px] font-extrabold text-[#0B5D6B]">
                            {peer.profileImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={peer.profileImageUrl}
                                alt={peer.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              peer.fullName.slice(0, 2).toUpperCase()
                            )}
                            <span
                              className={`absolute right-0 bottom-0 h-2 w-2 rounded-full ring-1 ring-white ${
                                isPeerOnline ? "bg-[#059669]" : "bg-[#E2ECEF]"
                              }`}
                            />
                          </div>
                          <p className="truncate font-bold text-[#0F172A]">{peer.fullName}</p>
                        </div>
                        <p className="mt-0.5 truncate text-[10px] text-[#64748B]">
                          {peer.designation || peer.hierarchyRole.replace(/_/g, " ")} ·{" "}
                          {peer.department}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-[10px] font-semibold ${
                            isPeerOnline ? "text-[#059669]" : "text-[#64748B]"
                          }`}
                        >
                          {isPeerOnline
                            ? "Online in Staff Chat"
                            : peer.lastOnlineLabel || "Offline"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                            isPeerOnline
                              ? "bg-[#ECFDF5] text-[#059669] ring-1 ring-[#059669]/30"
                              : "bg-[#F4FAFB] text-[#64748B]"
                          }`}
                        >
                          {isPeerOnline ? "Online" : "Offline"}
                        </span>
                        <span className="rounded-lg bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                          Chat
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Active Conversation, History Filter, Export & Composer */}
        <div className="flex flex-col lg:col-span-8">
          {!activeGroup ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="h-10 w-10 text-[#0B5D6B]/50" />
              <p className="mt-3 text-sm font-bold text-[#0F172A]">
                {loading
                  ? "Loading team chat..."
                  : "Select a discussion group or start a direct chat"}
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#64748B]">
                {me?.isAdmin
                  ? "Create official team discussion groups or click any staff member on the left to discuss, review full history, and export transcripts."
                  : "Join Admin-created discussion groups or message colleagues directly. You can search and download your chat history anytime."}
              </p>
            </div>
          ) : (
            <>
              {/* Active Chat Header + History / Download Controls */}
              <div className="border-b border-[#E2ECEF] bg-white p-3.5 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {activeGroup.groupType === "DIRECT" && activeGroup.peerAvatarUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activeGroup.peerAvatarUrl}
                          alt={activeGroup.name}
                          className="h-7 w-7 rounded-full object-cover ring-1 ring-[#E2ECEF]"
                        />
                      )}
                      <h2 className="text-sm font-extrabold text-[#0F172A]">
                        {activeGroup.name}
                      </h2>
                      <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                        {activeGroup.groupType === "GROUP"
                          ? `${activeGroup.members.filter((m) => m.isOnline).length}/${activeGroup.memberCount} Online`
                          : "Direct Message"}
                      </span>
                      {activeGroup.groupType === "DIRECT" && activeGroup.peerPresence && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            activeGroup.peerPresence.isOnline
                              ? "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]"
                              : "bg-[#F4FAFB] text-[#475569]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              activeGroup.peerPresence.isOnline
                                ? "bg-[#0B5D6B]"
                                : "bg-[#64748B]"
                            }`}
                          />
                          {activeGroup.peerPresence.isOnline
                            ? "Online in Chat"
                            : `Offline · ${activeGroup.peerPresence.lastOnlineLabel}`}
                        </span>
                      )}
                    </div>
                    {activeGroup.description && (
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {activeGroup.description}
                      </p>
                    )}
                    {activeGroup.groupType === "GROUP" && activeGroup.members.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {activeGroup.members.map((m) => (
                          <span
                            key={m.staffId}
                            title={m.lastOnlineLabel || (m.isOnline ? "Online" : "Offline")}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              m.isOnline
                                ? "bg-[#ECFDF5] text-[#059669] ring-1 ring-[#059669]/30"
                                : "bg-[#F4FAFB] text-[#64748B] ring-1 ring-[#E2ECEF]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                m.isOnline ? "bg-[#059669]" : "bg-[#E2ECEF]"
                              }`}
                            />
                            {m.fullName}
                            {!m.isOnline && m.lastOnlineLabel ? (
                              <span className="text-[9px] text-[#64748B]">
                                ({m.lastOnlineLabel})
                              </span>
                            ) : null}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setShowFilters((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-bold ${
                        showFilters
                          ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B]"
                          : "border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      <Filter className="h-3 w-3" /> History Filter
                    </button>
                    <a
                      href={`/api/staff-chat?${exportParams.toString()}&format=txt`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
                    >
                      <FileText className="h-3 w-3 text-[#475569]" /> Download TXT
                    </a>
                    <a
                      href={`/api/staff-chat?${exportParams.toString()}&format=xlsx`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                    >
                      <FileSpreadsheet className="h-3 w-3" /> Excel History
                    </a>
                    {me?.isAdmin && activeGroup.groupType === "GROUP" && (
                      <>
                        <button
                          type="button"
                          onClick={openEditGroupModal}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
                        >
                          <Settings2 className="h-3 w-3" /> Members
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleArchiveGroup()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                          title="Archive discussion group"
                        >
                          <Archive className="h-3 w-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* History Filter Strip */}
                {showFilters && (
                  <div className="mt-3 grid gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2.5 text-xs sm:grid-cols-5">
                    <input
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      placeholder="Keyword in messages..."
                      className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 sm:col-span-2"
                    />
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="rounded-lg border border-[#E2ECEF] bg-white px-2 py-1.5"
                    />
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="rounded-lg border border-[#E2ECEF] bg-white px-2 py-1.5"
                    />
                    <div className="flex gap-1.5">
                      <select
                        value={senderFilter}
                        onChange={(e) => setSenderFilter(e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-[#E2ECEF] bg-white px-2 py-1.5"
                      >
                        <option value="ALL">All Senders</option>
                        {activeGroup.members.map((m) => (
                          <option key={m.staffId} value={m.staffId}>
                            {m.fullName}
                          </option>
                        ))}
                      </select>
                      {(historySearch || fromDate || toDate || senderFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setHistorySearch("");
                            setFromDate("");
                            setToDate("");
                            setSenderFilter("ALL");
                          }}
                          className="rounded-lg border border-[#E2ECEF] bg-white px-2 py-1 text-[11px] font-bold text-[#475569]"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Chronological Messages Feed */}
              <div className="max-h-[430px] flex-1 space-y-2.5 overflow-y-auto bg-[#f6f9f7] p-4">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-[#64748B]">
                    No messages match the current view. Start the discussion below!
                  </p>
                ) : (
                  messages.map((m) => {
                    if (m.messageType === "SYSTEM") {
                      return (
                        <div key={m.id} className="flex justify-center">
                          <span className="rounded-full border border-[#E2ECEF] bg-white px-3 py-1 text-[10px] font-semibold text-[#64748B]">
                            {m.body} ·{" "}
                            {new Date(m.createdAt).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>
                      );
                    }
                    const isMine = m.senderId === me?.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                            isMine
                              ? "rounded-br-sm bg-[#0B5D6B] text-white"
                              : "rounded-bl-sm border border-[#E2ECEF] bg-white text-[#0F172A]"
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between gap-3">
                            <span
                              className={`text-[10.5px] font-extrabold ${
                                isMine ? "text-[#E6F7FA]" : "text-[#0B5D6B]"
                              }`}
                            >
                              {isMine ? "You" : m.senderName} ·{" "}
                              {m.senderRole === "SUPER_ADMIN" || m.senderRole === "ADMIN"
                                ? "Admin"
                                : `L${m.senderLevel}`}
                            </span>
                            <span
                              className={`text-[9.5px] ${
                                isMine ? "text-[#E6F7FA]/80" : "text-[#64748B]"
                              }`}
                            >
                              {new Date(m.createdAt).toLocaleString("en-IN", {
                                timeZone: "Asia/Kolkata",
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          {m.body && <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>}
                          {m.attachment && (
                            <ChatAttachmentBubble
                              attachment={m.attachment}
                              tone={isMine ? "emerald" : "light"}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSend}
                className="space-y-2 border-t border-[#E2ECEF] bg-white p-3"
              >
                {pendingAttachment && (
                  <PendingAttachmentChip
                    attachment={pendingAttachment}
                    onClear={() => setPendingAttachment(null)}
                  />
                )}
                <div className="flex items-end gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx"
                    onChange={(e) => void handleFileSelect(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingFile || sending}
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach file (max 5 MB)"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 text-xs font-bold text-[#475569] hover:border-[#084853] hover:bg-[#E6F7FA] hover:text-[#084853] disabled:opacity-50"
                  >
                    {uploadingFile ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Paperclip className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">
                      {uploadingFile ? "Uploading..." : "Attach (5MB)"}
                    </span>
                  </button>
                  <textarea
                    rows={2}
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder={`Message ${activeGroup.name}... (Press Enter to send, Shift+Enter for new line)`}
                    className="flex-1 resize-none rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={
                      sending ||
                      uploadingFile ||
                      (!msgText.trim() && !pendingAttachment)
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> Send
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Admin Group Create / Edit Modal */}
      {groupModalMode && me?.isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <form
            onSubmit={saveGroupModal}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  {groupModalMode === "create"
                    ? "Create Team Discussion Group (Admin)"
                    : "Manage Group Name & Members"}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Only Admin can create or modify discussion groups. Members can read, chat,
                  and download history.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGroupModalMode(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-[#475569]">Group Name *</label>
                <input
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Sales Floor Daily Desk, KYC Verification Team"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Topic / Description</label>
                <input
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  placeholder="Optional purpose of this discussion group"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[#475569]">
                    Select Group Members ({selectedMembers.length})
                  </label>
                  <div className="flex gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSelectedMembers(staffDirectory.map((s) => s.id))}
                      className="font-bold text-[#0B5D6B] hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedMembers(me ? [me.id] : [])}
                      className="font-semibold text-[#64748B] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="mt-1.5 max-h-52 space-y-1 overflow-y-auto rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2">
                  {staffDirectory.map((s) => {
                    const checked = selectedMembers.includes(s.id) || s.id === me.id;
                    return (
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-[#E2ECEF]/70"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={s.id === me.id}
                            onChange={() => toggleMemberSelection(s.id)}
                            className="h-3.5 w-3.5 accent-[#0B5D6B]"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  s.isOnline ? "bg-[#059669]" : "bg-[#E2ECEF]"
                                }`}
                              />
                              <p className="font-bold text-[#0F172A]">
                                {s.fullName} {s.id === me.id ? "(You)" : ""}
                              </p>
                            </div>
                            <p className="text-[10px] text-[#64748B]">
                              {s.designation || s.hierarchyRole.replace(/_/g, " ")} ·{" "}
                              {s.department} · L{s.staffLevel} ·{" "}
                              <span className={s.isOnline ? "font-semibold text-[#059669]" : "text-[#64748B]"}>
                                {s.isOnline ? "Online" : s.lastOnlineLabel || "Offline"}
                              </span>
                            </p>
                          </div>
                        </div>
                        {checked && <UserCheck className="h-3.5 w-3.5 text-[#0B5D6B]" />}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-[#E2ECEF] pt-3 text-xs">
              <button
                type="button"
                onClick={() => setGroupModalMode(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 font-bold text-white hover:opacity-95"
              >
                <Download className="hidden h-3.5 w-3.5" />
                {groupModalMode === "create" ? "Create Group" : "Save Members"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
