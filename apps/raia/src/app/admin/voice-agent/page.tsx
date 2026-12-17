"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Loader2,
  MessageSquare,
  Mic,
  PhoneCall,
  PhoneOutgoing,
  Play,
  RefreshCw,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";
import {
  convertToHumanSpeechSegments,
  DEFAULT_VOICE_AGENT_SETTINGS,
  type VoiceAgentSettings,
  type VoiceCallScenario,
  type VoiceLanguageStyle,
  type VoicePersonaProfile,
  type VoiceWarmth,
} from "@/lib/voice-agent-engine";

interface LeadQueueItem {
  id: string;
  leadCode: string;
  fullName: string;
  mobile: string;
  segmentInterest: string | null;
  status: string;
  callStatus: string;
}

interface ExpiringSubItem {
  id: string;
  packageName: string;
  endDate: string | null;
  client: { id: string; registrationId: string; fullName: string; mobile: string };
}

interface VoiceLogItem {
  id: string;
  callType: string;
  recipientName: string;
  recipientMobile: string;
  provider: string;
  mode: string;
  status: string;
  durationSeconds: number;
  outcome: string | null;
  sentiment: string | null;
  aiSummary: string | null;
  scriptUsed: string | null;
  transcript: string | null;
  createdAt: string;
}

interface FunnelStats {
  totalCalls: number;
  connectedCount: number;
  positiveOutcomes: number;
  whatsappFollowUps: number;
  hotCallbacks: number;
  conversionRatePct: number;
  hasCloudTtsKey: boolean;
}

function rankBrowserVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (v: SpeechSynthesisVoice): number => {
    const n = `${v.name} ${v.lang}`.toLowerCase();
    let pts = 0;
    if (n.includes("en-in") || n.includes("hi-in")) pts += 50;
    if (n.includes("google") || n.includes("microsoft") || n.includes("natural") || n.includes("neural")) {
      pts += 40;
    }
    if (
      n.includes("kajal") ||
      n.includes("neerja") ||
      n.includes("prabhat") ||
      n.includes("veena") ||
      n.includes("rishi") ||
      n.includes("lekha") ||
      n.includes("sangeeta") ||
      n.includes("enhanced") ||
      n.includes("premium")
    ) {
      pts += 35;
    }
    if (n.startsWith("en") || n.startsWith("hi")) pts += 15;
    if (n.includes("albert") || n.includes("fred") || n.includes("compact")) pts -= 50;
    return pts;
  };
  return [...voices].sort((a, b) => score(b) - score(a));
}

function renderPreviewGreeting(
  personas: VoicePersonaProfile[],
  settings: VoiceAgentSettings,
  name: string,
  segment: string
) {
  const persona = personas.find((p) => p.id === settings.personaId) || personas[0];
  const base =
    persona?.defaultGreeting[settings.languageStyle] ||
    settings.introScript ||
    "Hi {name}, Riya calling from Your Company.";
  return base
    .replaceAll("{name}", name || "Rahul")
    .replaceAll("{segment}", segment || "Nifty Options")
    .replaceAll("{advisor}", persona?.name.split(" ")[0] || "Riya");
}

function sentimentBadgeClass(sentiment: string | null): string {
  const s = (sentiment || "NEUTRAL").toUpperCase();
  if (s === "POSITIVE") return "bg-[#E6F7FA] text-[#0B5D6B] ring-[#0B5D6B]/20";
  if (s === "HESITANT") return "bg-[#FFF1F2] text-[#E11D48] ring-[#E11D48]/20";
  if (s === "NEGATIVE") return "bg-[#FFF1F2] text-[#E11D48] ring-[#E11D48]/20";
  return "bg-[#F4FAFB] text-[#475569] ring-[#E2ECEF]/40";
}

function renderTranscriptBubbles(transcript: string | null) {
  if (!transcript) return null;
  const lines = transcript.split("\n").filter((l) => l.trim().length > 0);
  return (
    <div className="space-y-2">
      {lines.map((line, idx) => {
        const isAi = /\(AI\)|LIVE VAPI|LIVE TWILIO|AI Advisor|AI Agent/i.test(line);
        const match = line.match(/^(\[\d{2}:\d{2}\])\s*([^:]+):\s*(.*)$/);
        if (match) {
          const [, time, speaker, body] = match;
          return (
            <div
              key={`${idx}-${time}`}
              className={`flex flex-col ${isAi ? "items-start" : "items-end"}`}
            >
              <span className="mb-0.5 text-[10px] font-bold text-[#64748B]">
                {speaker} · {time.replace(/[[\]]/g, "")}
              </span>
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                  isAi
                    ? "rounded-tl-sm bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]/80"
                    : "rounded-tr-sm bg-[#F4FAFB] text-[#0F172A] ring-1 ring-[#E2ECEF]"
                }`}
              >
                {body}
              </div>
            </div>
          );
        }
        return (
          <p key={`raw-${idx}`} className="rounded-xl bg-[#F4FAFB] px-3 py-2 text-xs text-[#475569]">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export default function AdminVoiceAgentPage() {
  const [freshLeads, setFreshLeads] = useState<LeadQueueItem[]>([]);
  const [expiringSubs, setExpiringSubs] = useState<ExpiringSubItem[]>([]);
  const [callLogs, setCallLogs] = useState<VoiceLogItem[]>([]);
  const [personas, setPersonas] = useState<VoicePersonaProfile[]>([]);
  const [settings, setSettings] = useState<VoiceAgentSettings>(DEFAULT_VOICE_AGENT_SETTINGS);
  const [funnelStats, setFunnelStats] = useState<FunnelStats>({
    totalCalls: 0,
    connectedCount: 0,
    positiveOutcomes: 0,
    whatsappFollowUps: 0,
    hotCallbacks: 0,
    conversionRatePct: 0,
    hasCloudTtsKey: false,
  });
  const [providerMode, setProviderMode] = useState("SANDBOX");

  const [tab, setTab] = useState<"test" | "flow" | "intro" | "expiry" | "logs">("test");
  const [showPlaybook, setShowPlaybook] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>("");
  const playbackCancelRef = useRef(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [selectedSubIds, setSelectedSubIds] = useState<string[]>([]);

  const [customName, setCustomName] = useState("Rahul Verma");
  const [customMobile, setCustomMobile] = useState("");
  const [customSegment, setCustomSegment] = useState("Nifty & BankNifty Options");
  const [customScenario, setCustomScenario] = useState<VoiceCallScenario>("AUTO");
  const [customOpening, setCustomOpening] = useState("");
  const [latestCustomLog, setLatestCustomLog] = useState<VoiceLogItem | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5500);
  }, []);

  const loadData = useCallback(
    async (withSpinner = true) => {
      if (withSpinner) setLoading(true);
      try {
        const res = await fetch("/api/admin/voice-agent", { cache: "no-store" });
        const json = (await res.json()) as {
          freshLeads?: LeadQueueItem[];
          expiringSubs?: ExpiringSubItem[];
          callLogs?: VoiceLogItem[];
          personas?: VoicePersonaProfile[];
          personaConfig?: VoiceAgentSettings;
          funnelStats?: FunnelStats;
          voiceIntegration?: { mode?: string } | null;
          error?: string;
        };
        if (!res.ok) {
          showToast("err", json.error || "Failed to load Voice Agent studio.");
          return;
        }
        setFreshLeads(json.freshLeads || []);
        setExpiringSubs(json.expiringSubs || []);
        setCallLogs(json.callLogs || []);
        setPersonas(json.personas || []);
        if (json.personaConfig) setSettings(json.personaConfig);
        if (json.funnelStats) setFunnelStats(json.funnelStats);
        setProviderMode(json.voiceIntegration?.mode || "SANDBOX");
      } catch {
        showToast("err", "Network error loading Voice Agent studio.");
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData(false);
    }, 0);

    const refreshVoices = () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const ranked = rankBrowserVoices(window.speechSynthesis.getVoices());
        setAvailableVoices(ranked.slice(0, 18));
        if (ranked[0]) {
          setSelectedVoiceName((prev) => prev || ranked[0].name);
        }
      }
    };
    refreshVoices();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }

    return () => {
      clearTimeout(timer);
      playbackCancelRef.current = true;
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [loadData]);

  const activePersona = useMemo(
    () => personas.find((p) => p.id === settings.personaId) || personas[0],
    [personas, settings.personaId]
  );

  const metrics = useMemo(() => {
    const completed = callLogs.filter((l) => l.durationSeconds > 0);
    const avgDuration =
      completed.length > 0
        ? Math.round(
            completed.reduce((acc, item) => acc + item.durationSeconds, 0) / completed.length
          )
        : 0;
    return { avgDuration };
  }, [callLogs]);

  function stopAudioNow() {
    playbackCancelRef.current = true;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  function speakSegmentQueue(
    queue: Array<{ text: string; pauseAfterMs: number; rateFactor: number; pitchFactor: number; isCustomer?: boolean }>
  ) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("err", "Speech preview is not supported in this browser.");
      return;
    }
    const voices = rankBrowserVoices(window.speechSynthesis.getVoices());
    const chosenAiVoice =
      voices.find((v) => v.name === selectedVoiceName) || voices[0] || null;
    const customerAltVoice =
      voices.find((v) => v.name !== chosenAiVoice?.name && v.lang.startsWith("en")) || chosenAiVoice;

    playbackCancelRef.current = false;
    setSpeaking(true);

    const playAt = (index: number) => {
      if (playbackCancelRef.current || index >= queue.length) {
        setSpeaking(false);
        return;
      }
      const seg = queue[index];
      const u = new SpeechSynthesisUtterance(seg.text);
      const v = seg.isCustomer ? customerAltVoice : chosenAiVoice;
      if (v) u.voice = v;
      u.lang = settings.languageStyle === "HINDI" ? "hi-IN" : "en-IN";
      u.rate = seg.rateFactor;
      const baseGenderPitch = activePersona?.gender === "MALE" ? 0.92 : 1.04;
      u.pitch = seg.isCustomer ? 0.9 : Number((seg.pitchFactor * baseGenderPitch).toFixed(2));
      u.onend = () => {
        if (playbackCancelRef.current) {
          setSpeaking(false);
          return;
        }
        setTimeout(() => playAt(index + 1), seg.pauseAfterMs);
      };
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    };

    playAt(0);
  }

  async function previewHumanSpeech(textOverride?: string) {
    if (speaking) {
      stopAudioNow();
      return;
    }
    const spokenText =
      textOverride ||
      customOpening ||
      renderPreviewGreeting(personas, settings, customName, customSegment);

    if (funnelStats.hasCloudTtsKey) {
      try {
        const res = await fetch("/api/admin/voice-agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "preview_neural_audio",
            text: spokenText,
            personaConfig: settings,
          }),
        });
        const j = (await res.json()) as { mode?: string; audioDataUrl?: string };
        if (res.ok && j.mode === "CLOUD_NEURAL_MP3" && j.audioDataUrl) {
          const audio = new Audio(j.audioDataUrl);
          activeAudioRef.current = audio;
          setSpeaking(true);
          audio.onended = () => setSpeaking(false);
          audio.onerror = () => setSpeaking(false);
          await audio.play();
          return;
        }
      } catch {
        // fallback seamlessly to clause prosody
      }
    }

    const segments = convertToHumanSpeechSegments(spokenText, settings);
    if (segments.length > 0) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      speakSegmentQueue(segments);
    }
  }

  function playTwoWayDialogue(transcript: string | null) {
    if (!transcript) return;
    if (speaking) {
      stopAudioNow();
      return;
    }
    const lines = transcript.split("\n").filter((l) => l.trim().length > 0);
    const fullQueue: Array<{
      text: string;
      pauseAfterMs: number;
      rateFactor: number;
      pitchFactor: number;
      isCustomer?: boolean;
    }> = [];

    for (const line of lines) {
      const m = line.match(/^(\[\d{2}:\d{2}\])\s*([^:]+):\s*(.*)$/);
      const speaker = m ? m[2] : "AI";
      const body = m ? m[3] : line;
      const isAi = /\(AI\)|AI/i.test(speaker);
      const segs = convertToHumanSpeechSegments(body, settings);
      segs.forEach((s, i) => {
        fullQueue.push({
          ...s,
          pauseAfterMs: i === segs.length - 1 ? 550 : s.pauseAfterMs,
          isCustomer: !isAi,
        });
      });
    }
    if (fullQueue.length > 0) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      speakSegmentQueue(fullQueue);
    }
  }

  async function savePersonaSettings() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/voice-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_persona_config",
          personaConfig: settings,
        }),
      });
      const json = (await res.json()) as {
        personaConfig?: VoiceAgentSettings;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", json.error || "Could not save voice settings.");
        return;
      }
      if (json.personaConfig) setSettings(json.personaConfig);
      showToast("ok", json.message || "Voice persona, 5-stage flow & rules saved.");
    } finally {
      setBusy(false);
    }
  }

  async function launchCustomHumanCall(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/voice-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run_custom_call",
          recipientName: customName,
          recipientMobile: customMobile,
          segmentOrPackage: customSegment,
          scenario: customScenario,
          scriptTemplate:
            customOpening.trim() ||
            renderPreviewGreeting(personas, settings, customName, customSegment),
          personaConfig: settings,
        }),
      });
      const json = (await res.json()) as {
        log?: VoiceLogItem;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", json.error || "Failed to place human AI call.");
        return;
      }
      if (json.log) {
        setLatestCustomLog(json.log);
        setExpandedLogId(json.log.id);
      }
      showToast("ok", json.message || "AI Human Call completed.");
      await loadData(false);
    } finally {
      setBusy(false);
    }
  }

  async function runBatchCalls(action: "run_intro_calls" | "run_expiry_reminders") {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/voice-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          leadIds: action === "run_intro_calls" ? selectedLeadIds : undefined,
          subscriptionIds: action === "run_expiry_reminders" ? selectedSubIds : undefined,
          scriptTemplate:
            action === "run_intro_calls" ? settings.introScript : settings.expiryScript,
          personaConfig: settings,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Campaign execution failed.");
        return;
      }
      showToast("ok", json.message || "AI calls completed & CRM follow-ups updated.");
      setSelectedLeadIds([]);
      setSelectedSubIds([]);
      setTab("logs");
      await loadData(false);
    } finally {
      setBusy(false);
    }
  }

  async function deleteLog(logId: string) {
    const res = await fetch("/api/admin/voice-agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_call_log", logId }),
    });
    if (res.ok) {
      setCallLogs((prev) => prev.filter((l) => l.id !== logId));
      showToast("ok", "Call log removed.");
    }
  }

  return (
    <AdminShell>
      <AdminPageHeader
        title="Human AI Voice Telecaller Studio"
        badge={`${providerMode} · ${activePersona?.name || "Riya Sharma"}`}
        badgePulse
        description="Warm Hinglish & Indian English AI advisors with natural breathing cadence, neural inflection, 5-stage conversion flow, and auto-CRM follow-up triggers."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void previewHumanSpeech()}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold shadow-xs transition ${
                speaking
                  ? "border-[#45C4D6] bg-[#E6F7FA] text-[#084853]"
                  : "border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
            >
              {speaking ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#0B5D6B]" />
              )}
              {speaking ? "Stop Audio" : "Listen Human Voice"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void savePersonaSettings()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              Save Persona &amp; Flow
            </button>

            <button
              type="button"
              onClick={() => void loadData(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        }
      />

      {/* Unified Executive Emerald Telemetry Strip */}
      <AdminTelemetryStrip
        tiles={[
          {
            label: "Calls Executed",
            value: funnelStats.totalCalls,
            sub: `${funnelStats.connectedCount} completed cleanly`,
            accent: "emerald",
          },
          {
            label: "Conversion Output Rate",
            value: `${funnelStats.conversionRatePct}%`,
            sub: `${funnelStats.positiveOutcomes} interested / WhatsApp / renewal`,
            accent: "amber",
          },
          {
            label: "Hot Callbacks & Avg Length",
            value: `${funnelStats.hotCallbacks} Hot · ${metrics.avgDuration}s`,
            sub: "Auto-queued to Staff CRM alerts",
            accent: "sky",
          },
          {
            label: "Active Voice Persona",
            value: activePersona?.name || "Riya Sharma",
            sub: `${settings.languageStyle.replace("_", " ")} · ${Math.round(settings.speakingPace * 100)}% speed`,
            accent: "cyan",
          },
        ]}
      />

      {toast && (
        <div
          className={`mt-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xs ${
            toast.type === "ok"
              ? "border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
              : "border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
            )}
            <span>{toast.text}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="rounded-lg p-1 hover:bg-slate-900/25">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Human Persona & Neural Voice Studio */}
      <div className="mt-5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#0B5D6B]" />
            <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
              Human Voice Persona &amp; Prosody Tuning
            </h2>
            {funnelStats.hasCloudTtsKey && (
              <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                Studio HD Neural Audio Ready
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowPlaybook((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
          >
            <Sliders className="h-3.5 w-3.5 text-[#0B5D6B]" />
            Objection Playbook
            {showPlaybook ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-6">
            <p className="text-xs font-bold text-[#475569]">1. Choose Human Advisor Identity</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {personas.map((p) => {
                const selected = settings.personaId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSettings((prev) => ({ ...prev, personaId: p.id }))}
                    className={`rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-[#0B5D6B] bg-[#E6F7FA]/70 ring-1 ring-[#0B5D6B]/20"
                        : "border-[#E2ECEF] bg-[#F4FAFB] hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F172A]">
                        <User className="h-3.5 w-3.5 text-[#0B5D6B]" />
                        {p.name}
                      </span>
                      <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#475569] ring-1 ring-[#E2ECEF]">
                        {p.accentCity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[#084853]">{p.title}</p>
                    <p className="mt-0.5 text-[10px] leading-snug text-[#64748B]">{p.voiceTone}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 lg:col-span-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  2. Language &amp; Cultural Warmth
                </label>
                <select
                  value={settings.languageStyle}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      languageStyle: e.target.value as VoiceLanguageStyle,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                >
                  <option value="HINGLISH">Natural Hinglish (Most Human)</option>
                  <option value="INDIAN_ENGLISH">Warm Indian English</option>
                  <option value="HINDI">Respectful Conversational Hindi</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  3. Preview Browser Neural Voice
                </label>
                <select
                  value={selectedVoiceName}
                  onChange={(e) => setSelectedVoiceName(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                >
                  {availableVoices.length === 0 ? (
                    <option value="">Default System Voice</option>
                  ) : (
                    availableVoices.map((v) => (
                      <option key={`${v.name}-${v.lang}`} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">4. Vocal Tone</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["WARM", "CALM", "ENERGETIC"] as VoiceWarmth[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSettings((prev) => ({ ...prev, warmth: w }))}
                      className={`rounded-xl border py-1.5 text-[11px] font-bold transition ${
                        settings.warmth === w
                          ? "border-[#0B5D6B] bg-[#0B5D6B] text-white"
                          : "border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-white"
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-bold text-[#475569]">
                  <span>5. Natural Speaking Pace</span>
                  <span className="font-mono text-[#0B5D6B]">
                    {Math.round(settings.speakingPace * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.15}
                  step={0.01}
                  value={settings.speakingPace}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, speakingPace: Number(e.target.value) }))
                  }
                  className="w-full accent-[#0B5D6B]"
                />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { key: "naturalPauses" as const, label: "Breathing Pauses (SSML)" },
                { key: "backchanneling" as const, label: "Warm Acknowledgements" },
                { key: "bargeInEnabled" as const, label: "Stop on Interruption" },
              ].map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[11px] font-semibold text-[#475569]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(settings[toggle.key])}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, [toggle.key]: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-[#0B5D6B]"
                  />
                  {toggle.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {showPlaybook && (
          <div className="mt-4 grid gap-3 border-t border-[#E2ECEF] pt-4 sm:grid-cols-2">
            {(
              [
                { key: "busy", label: "If Caller Says 'I am Busy / In a Meeting'" },
                { key: "wantsWhatsapp", label: "If Caller Asks 'Send Details on WhatsApp'" },
                { key: "alreadyHasAdvisor", label: "If Caller Says 'Already Have Another Advisor'" },
                { key: "feeQuestion", label: "If Caller Asks About Pricing / Fees" },
              ] as const
            ).map((item) => (
              <div key={item.key}>
                <label className="mb-1 block text-xs font-bold text-[#475569]">{item.label}</label>
                <textarea
                  rows={2}
                  value={settings.objectionPlaybook[item.key]}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      objectionPlaybook: { ...prev.objectionPlaybook, [item.key]: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:bg-white"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Unified Segmented Tabs */}
      <div className="mt-5 inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-1.5 shadow-xs">
        {[
          { id: "test" as const, label: "Live Call Tester & Custom Dialer", icon: Mic },
          { id: "flow" as const, label: "5-Stage High-Output Call Flow", icon: GitBranch },
          { id: "intro" as const, label: `Intro Queue (${freshLeads.length})`, icon: PhoneOutgoing },
          { id: "expiry" as const, label: `Expiry Reminders (${expiringSubs.length})`, icon: CalendarClock },
          { id: "logs" as const, label: `Transcripts & Output (${callLogs.length})`, icon: MessageSquare },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? "bg-[#0B5D6B] text-white shadow-xs"
                  : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0F172A]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Live Human Tester + Audio Dialogue Player */}
      {tab === "test" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <form
            onSubmit={launchCustomHumanCall}
            className="space-y-3.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-6"
          >
            <div className="border-b border-[#E2ECEF] pb-2.5">
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                Place Custom Human Call / Objection Test
              </h3>
              <p className="text-xs text-[#64748B]">
                Uses phrase-segmented prosody &amp; warmth so you hear authentic pacing before launching campaigns.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">Prospect Name *</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  10-Digit Mobile *
                </label>
                <input
                  type="tel"
                  required
                  value={customMobile}
                  onChange={(e) => setCustomMobile(e.target.value)}
                  placeholder="98201XXXXX"
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Segment / Plan Topic
                </label>
                <input
                  type="text"
                  value={customSegment}
                  onChange={(e) => setCustomSegment(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Caller Reaction Scenario
                </label>
                <select
                  value={customScenario}
                  onChange={(e) => setCustomScenario(e.target.value as VoiceCallScenario)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                >
                  <option value="AUTO">Auto Variety (Natural)</option>
                  <option value="INTERESTED">Interested in Strategy Call</option>
                  <option value="WHATSAPP_DETAILS">Asks Fee + WhatsApp Sample</option>
                  <option value="BUSY_CALLBACK">Busy — Requests 4:15 PM Callback</option>
                  <option value="ALREADY_HAS_ADVISOR">Already Has Advisor (Objection)</option>
                  <option value="RENEWAL_CONFIRMED">Plan Renewal Confirmed</option>
                  <option value="NOT_INTERESTED">Polite Do-Not-Disturb</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-[#475569]">Opening Greeting Line</label>
                <button
                  type="button"
                  onClick={() =>
                    setCustomOpening(
                      renderPreviewGreeting(personas, settings, customName, customSegment)
                    )
                  }
                  className="text-[11px] font-bold text-[#0B5D6B] hover:underline"
                >
                  Reset to {activePersona?.name.split(" ")[0] || "Riya"} Greeting
                </button>
              </div>
              <textarea
                rows={3}
                value={
                  customOpening ||
                  renderPreviewGreeting(personas, settings, customName, customSegment)
                }
                onChange={(e) => setCustomOpening(e.target.value)}
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => void previewHumanSpeech()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#0B5D6B]" />
                Hear Human Prosody
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-95 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneCall className="h-4 w-4" />}
                Place Human AI Call
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Multi-Turn Human Dialogue Output
                </h3>
                <p className="text-xs text-[#64748B]">
                  Listen to full two-way AI &amp; customer conversation audio
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(latestCustomLog || callLogs[0])?.transcript && (
                  <button
                    type="button"
                    onClick={() =>
                      playTwoWayDialogue((latestCustomLog || callLogs[0]).transcript)
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                  >
                    <Play className="h-3 w-3" /> {speaking ? "Stop Audio" : "Play Full Call"}
                  </button>
                )}
                {(latestCustomLog || callLogs[0]) && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ring-1 ${sentimentBadgeClass(
                      (latestCustomLog || callLogs[0]).sentiment
                    )}`}
                  >
                    {(latestCustomLog || callLogs[0]).sentiment || "NEUTRAL"} ·{" "}
                    {(latestCustomLog || callLogs[0]).outcome}
                  </span>
                )}
              </div>
            </div>

            {latestCustomLog || callLogs[0] ? (
              <div className="space-y-3">
                {(latestCustomLog || callLogs[0]).aiSummary && (
                  <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3 text-xs text-[#084853]">
                    <span className="font-extrabold">AI Call Takeaway: </span>
                    {(latestCustomLog || callLogs[0]).aiSummary}
                  </div>
                )}
                <div className="max-h-[340px] overflow-y-auto pr-1">
                  {renderTranscriptBubbles((latestCustomLog || callLogs[0]).transcript)}
                </div>
              </div>
            ) : (
              <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-[#E2ECEF] text-center text-xs text-[#64748B]">
                <Bot className="mb-2 h-6 w-6 text-[#64748B]" />
                Dial a number on the left to inspect &amp; hear natural two-way AI turns.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: 5-Stage High-Output Telecaller Flow & Auto CRM Follow-Up */}
      {tab === "flow" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-8">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  5-Stage High-Conversion Call Flow Playbook
                </h3>
                <p className="text-xs text-[#64748B]">
                  Guides live Vapi / Neural telecallers through empathetic discovery instead of scripted monologues.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void savePersonaSettings()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
              >
                <Save className="h-3.5 w-3.5" /> Save Flow Rules
              </button>
            </div>

            {(
              [
                { key: "hook" as const, step: "Stage 1 · 0–8s Warm Hook & Permission" },
                { key: "discovery" as const, step: "Stage 2 · 8–22s Micro-Discovery Question" },
                { key: "valuePitch" as const, step: "Stage 3 · 22–45s SEBI Risk & Proof Pitch" },
                { key: "objectionPivot" as const, step: "Stage 4 · 45–65s Empathy & Objection Pivot" },
                { key: "microClose" as const, step: "Stage 5 · 65s+ Micro-Commitment Close" },
              ]
            ).map((st) => (
              <div key={st.key} className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                <label className="mb-1 block text-xs font-extrabold text-[#0B5D6B]">{st.step}</label>
                <textarea
                  rows={2}
                  value={settings.callFlowStages[st.key]}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      callFlowStages: { ...prev.callFlowStages, [st.key]: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                />
              </div>
            ))}
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-4">
            <h3 className="border-b border-[#E2ECEF] pb-3 text-sm font-extrabold text-[#0F172A]">
              Post-Call CRM Output Automation
            </h3>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs font-bold text-[#0F172A]">
              <span>Auto-Bump Positive Leads to HOT</span>
              <input
                type="checkbox"
                checked={settings.autoFollowUp.bumpHotLead}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    autoFollowUp: { ...prev.autoFollowUp, bumpHotLead: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#0B5D6B]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs font-bold text-[#0F172A]">
              <span>Alert Assigned Staff on Callback / Interest</span>
              <input
                type="checkbox"
                checked={settings.autoFollowUp.autoNotifyAssignedStaff}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    autoFollowUp: {
                      ...prev.autoFollowUp,
                      autoNotifyAssignedStaff: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-[#0B5D6B]"
              />
            </label>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
              <label className="font-bold text-[#475569]">
                Auto-Schedule Next Follow-Up (Minutes After Call)
              </label>
              <input
                type="number"
                min={15}
                max={1440}
                value={settings.autoFollowUp.scheduleCallbackMinutes}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    autoFollowUp: {
                      ...prev.autoFollowUp,
                      scheduleCallbackMinutes: Number(e.target.value || 120),
                    },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-bold"
              />
            </div>

            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5 text-xs text-[#084853]">
              <p className="font-extrabold">Funnel Yield Snapshot</p>
              <p className="mt-1">
                Total Calls: <strong>{funnelStats.totalCalls}</strong>
              </p>
              <p>
                Positive Outputs: <strong>{funnelStats.positiveOutcomes}</strong> (
                {funnelStats.conversionRatePct}%)
              </p>
              <p>
                WhatsApp Requests: <strong>{funnelStats.whatsappFollowUps}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Intro Calls Queue */}
      {tab === "intro" && (
        <div className="mt-5 space-y-4 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                Fresh CRM Leads — Human AI Intro Queue
              </h3>
              <p className="text-xs text-[#64748B]">
                Placeholders: <code className="text-[#0B5D6B]">{"{name}"}</code>,{" "}
                <code className="text-[#0B5D6B]">{"{segment}"}</code>,{" "}
                <code className="text-[#0B5D6B]">{"{advisor}"}</code>
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runBatchCalls("run_intro_calls")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PhoneOutgoing className="h-3.5 w-3.5" />}
              {selectedLeadIds.length > 0
                ? `Call Selected Leads (${selectedLeadIds.length})`
                : "Auto-Call Top Fresh Leads"}
            </button>
          </div>

          <textarea
            rows={3}
            value={settings.introScript}
            onChange={(e) => setSettings((prev) => ({ ...prev, introScript: e.target.value }))}
            className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:bg-white"
          />

          <div className="overflow-x-auto rounded-xl border border-[#E2ECEF]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4FAFB] text-[11px] font-extrabold uppercase text-[#64748B]">
                <tr>
                  <th className="w-10 px-4 py-2.5" />
                  <th className="px-3 py-2.5">Lead Code &amp; Name</th>
                  <th className="px-3 py-2.5">Mobile</th>
                  <th className="px-3 py-2.5">Segment</th>
                  <th className="px-3 py-2.5">CRM Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {freshLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748B]">
                      No fresh leads pending intro call.
                    </td>
                  </tr>
                ) : (
                  freshLeads.map((lead) => {
                    const checked = selectedLeadIds.includes(lead.id);
                    return (
                      <tr key={lead.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedLeadIds((prev) =>
                                prev.includes(lead.id)
                                  ? prev.filter((id) => id !== lead.id)
                                  : [...prev, lead.id]
                              )
                            }
                          >
                            {checked ? (
                              <CheckSquare className="h-4 w-4 text-[#0B5D6B]" />
                            ) : (
                              <Square className="h-4 w-4 text-[#64748B]" />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-bold text-[#0F172A]">
                          {lead.fullName}{" "}
                          <span className="ml-1 font-mono text-[10px] text-[#64748B]">
                            {lead.leadCode}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[#475569]">{lead.mobile}</td>
                        <td className="px-3 py-2.5 text-[#475569]">
                          {lead.segmentInterest || "General"}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-full bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                            {lead.status} · {lead.callStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Plan Expiry Reminders */}
      {tab === "expiry" && (
        <div className="mt-5 space-y-4 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                Upcoming Plan Renewals — Courteous Concierge Reminders
              </h3>
              <p className="text-xs text-[#64748B]">
                Placeholders: <code className="text-[#0B5D6B]">{"{name}"}</code>,{" "}
                <code className="text-[#0B5D6B]">{"{package}"}</code>,{" "}
                <code className="text-[#0B5D6B]">{"{endDate}"}</code>,{" "}
                <code className="text-[#0B5D6B]">{"{advisor}"}</code>
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runBatchCalls("run_expiry_reminders")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              {selectedSubIds.length > 0
                ? `Call Selected Expiring (${selectedSubIds.length})`
                : "Auto-Call Expiring Within 7 Days"}
            </button>
          </div>

          <textarea
            rows={3}
            value={settings.expiryScript}
            onChange={(e) => setSettings((prev) => ({ ...prev, expiryScript: e.target.value }))}
            className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:bg-white"
          />

          <div className="overflow-x-auto rounded-xl border border-[#E2ECEF]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4FAFB] text-[11px] font-extrabold uppercase text-[#64748B]">
                <tr>
                  <th className="w-10 px-4 py-2.5" />
                  <th className="px-3 py-2.5">Client Name</th>
                  <th className="px-3 py-2.5">Mobile</th>
                  <th className="px-3 py-2.5">Plan Package</th>
                  <th className="px-3 py-2.5">End Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {expiringSubs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748B]">
                      No active subscriptions expiring within 7 days.
                    </td>
                  </tr>
                ) : (
                  expiringSubs.map((s) => {
                    const checked = selectedSubIds.includes(s.id);
                    return (
                      <tr key={s.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSubIds((prev) =>
                                prev.includes(s.id)
                                  ? prev.filter((id) => id !== s.id)
                                  : [...prev, s.id]
                              )
                            }
                          >
                            {checked ? (
                              <CheckSquare className="h-4 w-4 text-[#0B5D6B]" />
                            ) : (
                              <Square className="h-4 w-4 text-[#64748B]" />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-bold text-[#0F172A]">
                          {s.client.fullName}{" "}
                          <span className="ml-1 font-mono text-[10px] text-[#64748B]">
                            {s.client.registrationId}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[#475569]">{s.client.mobile}</td>
                        <td className="px-3 py-2.5 font-semibold text-[#0F172A]">{s.packageName}</td>
                        <td className="px-3 py-2.5 font-mono text-[#0B5D6B]">
                          {s.endDate ? s.endDate.slice(0, 10) : "—"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Rich Transcripts & Sentiment History */}
      {tab === "logs" && (
        <div className="mt-5 space-y-3 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            Voice Call Transcripts, Sentiment &amp; AI Summaries
          </h3>
          {callLogs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E2ECEF] py-10 text-center text-xs text-[#64748B]">
              No AI voice calls recorded yet. Try placing a Custom Human Call in the first tab!
            </p>
          ) : (
            <div className="space-y-2.5">
              {callLogs.map((log) => {
                const expanded = expandedLogId === log.id;
                return (
                  <div
                    key={log.id}
                    className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-[#0F172A]">
                          {log.recipientName}
                        </span>
                        <span className="font-mono text-[11px] text-[#475569]">
                          {log.recipientMobile}
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#475569] ring-1 ring-[#E2ECEF]">
                          {log.provider} · {log.mode}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ring-1 ${sentimentBadgeClass(
                            log.sentiment
                          )}`}
                        >
                          {log.sentiment || "NEUTRAL"} · {log.outcome || log.status}
                        </span>
                        {log.durationSeconds > 0 && (
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            {log.durationSeconds}s
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {log.transcript && (
                          <button
                            type="button"
                            onClick={() => playTwoWayDialogue(log.transcript)}
                            title="Play full two-way call audio"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2 py-1 text-[10px] font-bold text-[#475569] hover:text-[#084853]"
                          >
                            <Volume2 className="h-3.5 w-3.5" /> Play
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedLogId(expanded ? null : log.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                        >
                          {expanded ? "Hide Dialogue" : "View Dialogue"}
                          {expanded ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteLog(log.id)}
                          title="Delete call log"
                          className="rounded-lg border border-[#E11D48]/30 bg-white p-1.5 text-[#E11D48] hover:bg-[#FFF1F2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {log.aiSummary && (
                      <p className="mt-2 text-xs font-medium text-[#475569]">
                        <span className="font-bold text-[#0B5D6B]">Summary:</span> {log.aiSummary}
                      </p>
                    )}

                    {expanded && (
                      <div className="mt-3 border-t border-[#E2ECEF] pt-3">
                        {renderTranscriptBubbles(log.transcript)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
