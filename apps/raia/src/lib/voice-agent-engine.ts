import { prisma } from "@/lib/db";

export type VoiceLanguageStyle = "INDIAN_ENGLISH" | "HINGLISH" | "HINDI";
export type VoiceWarmth = "WARM" | "CALM" | "ENERGETIC";
export type VoiceCallScenario =
  | "AUTO"
  | "INTERESTED"
  | "BUSY_CALLBACK"
  | "WHATSAPP_DETAILS"
  | "ALREADY_HAS_ADVISOR"
  | "RENEWAL_CONFIRMED"
  | "NOT_INTERESTED";

export interface VoicePersonaProfile {
  id: string;
  name: string;
  title: string;
  gender: "FEMALE" | "MALE";
  accentCity: string;
  voiceTone: string;
  twilioNeuralVoice: string;
  browserLangHint: "en-IN" | "hi-IN";
  pitchOffsetPct: string;
  defaultGreeting: Record<VoiceLanguageStyle, string>;
}

export interface VoiceObjectionPlaybook {
  busy: string;
  wantsWhatsapp: string;
  alreadyHasAdvisor: string;
  feeQuestion: string;
}

export interface VoiceCallFlowStages {
  hook: string;
  discovery: string;
  valuePitch: string;
  objectionPivot: string;
  microClose: string;
}

export interface VoiceAutoFollowUpRules {
  bumpHotLead: boolean;
  scheduleCallbackMinutes: number;
  autoNotifyAssignedStaff: boolean;
}

export interface HumanSpeechSegment {
  text: string;
  pauseAfterMs: number;
  rateFactor: number;
  pitchFactor: number;
}

export interface VoiceAgentSettings {
  personaId: string;
  languageStyle: VoiceLanguageStyle;
  speakingPace: number; // 0.85 to 1.15
  warmth: VoiceWarmth;
  naturalPauses: boolean;
  backchanneling: boolean;
  bargeInEnabled: boolean;
  maxCallSeconds: number;
  introScript: string;
  expiryScript: string;
  objectionPlaybook: VoiceObjectionPlaybook;
  callFlowStages: VoiceCallFlowStages;
  autoFollowUp: VoiceAutoFollowUpRules;
}

export const VOICE_PERSONAS: VoicePersonaProfile[] = [
  {
    id: "riya",
    name: "Riya Sharma",
    title: "Warm Client Onboarding Advisor",
    gender: "FEMALE",
    accentCity: "Mumbai",
    voiceTone: "Warm, empathetic, natural conversational pause rhythm",
    twilioNeuralVoice: "Polly.Kajal-Neural",
    browserLangHint: "en-IN",
    pitchOffsetPct: "+2%",
    defaultGreeting: {
      INDIAN_ENGLISH:
        "Hi {name}, Riya calling from Your Company Research Desk. Hope I caught you at a good time — takes just 30 seconds?",
      HINGLISH:
        "Hello {name} ji, main Riya baat kar rahi hoon Your Company Research Desk se. Kya abhi baat karne ke liye 30 seconds milenge?",
      HINDI:
        "Namaste {name} ji, main Riya bol rahi hoon Your Company ki SEBI-registered research team se. Kya aap abhi do minute baat kar sakte hain?",
    },
  },
  {
    id: "aarav",
    name: "Aarav Mehta",
    title: "Senior Index & Options Strategist",
    gender: "MALE",
    accentCity: "Bengaluru",
    voiceTone: "Calm, analytical, reassuring executive delivery",
    twilioNeuralVoice: "Google.en-IN-Neural2-B",
    browserLangHint: "en-IN",
    pitchOffsetPct: "-2%",
    defaultGreeting: {
      INDIAN_ENGLISH:
        "Good day {name}, Aarav here from the Nifty Options desk at Your Company. Did you get a chance to review our risk-defined setup?",
      HINGLISH:
        "Hello {name} ji, Aarav bol raha hoon Your Company ke Nifty Options desk se. Aapka ek minute lena chahta tha aapke trading focus par.",
      HINDI:
        "Namaste {name} ji, main Aarav Mehta Your Company ke Nifty research desk se baat kar raha hoon.",
    },
  },
  {
    id: "vikram",
    name: "Vikram Kapoor",
    title: "HNI & Portfolio Concierge",
    gender: "MALE",
    accentCity: "Delhi NCR",
    voiceTone: "Respectful, composed, authoritative financial tone",
    twilioNeuralVoice: "Google.en-IN-Wavenet-C",
    browserLangHint: "en-IN",
    pitchOffsetPct: "-4%",
    defaultGreeting: {
      INDIAN_ENGLISH:
        "Hello {name}, Vikram calling from Your Company Advisory. We noticed your interest in structured equity & derivatives guidance.",
      HINGLISH:
        "Hello {name} ji, Vikram Kapoor baat kar raha hoon Your Company se. Aapki portfolio advisory inquiry ke reference mein call kiya tha.",
      HINDI:
        "Namaste {name} ji, main Vikram Kapoor Your Company Advisory se bol raha hoon.",
    },
  },
  {
    id: "ananya",
    name: "Ananya Iyer",
    title: "Renewal & Support Care Specialist",
    gender: "FEMALE",
    accentCity: "Chennai",
    voiceTone: "Clear, polite, concise service reminder style",
    twilioNeuralVoice: "Google.en-IN-Neural2-A",
    browserLangHint: "en-IN",
    pitchOffsetPct: "+1%",
    defaultGreeting: {
      INDIAN_ENGLISH:
        "Hi {name}, Ananya from Your Company Client Care. Just calling with a friendly heads-up so your market alerts don't pause.",
      HINGLISH:
        "Hello {name} ji, main Ananya Your Company Client Care se. Aapke active plan renewal ka ek quick reminder dene ke liye call kiya.",
      HINDI:
        "Namaste {name} ji, main Ananya bol rahi hoon Your Company Client Care desk se.",
    },
  },
];

export const DEFAULT_INTRO_SCRIPT =
  "Hi {name}, {advisor} calling from Your Company Research Desk. Hope I caught you at an okay time? We saw you were looking at {segment} advisory — would you like our senior analyst to share today's risk-managed setup on WhatsApp first?";

export const DEFAULT_EXPIRY_SCRIPT =
  "Hi {name}, {advisor} calling from Your Company Client Care. Quick friendly reminder that your {package} subscription runs until {endDate}. Should I ask our desk to keep your renewal ready so there is zero interruption in morning market alerts?";

export const DEFAULT_VOICE_AGENT_SETTINGS: VoiceAgentSettings = {
  personaId: "riya",
  languageStyle: "HINGLISH",
  speakingPace: 0.96,
  warmth: "WARM",
  naturalPauses: true,
  backchanneling: true,
  bargeInEnabled: true,
  maxCallSeconds: 180,
  introScript: DEFAULT_INTRO_SCRIPT,
  expiryScript: DEFAULT_EXPIRY_SCRIPT,
  objectionPlaybook: {
    busy: "Totally understand, no rush at all! Should I give you a quick 2-minute call after market close around 4:15 PM instead?",
    wantsWhatsapp:
      "Done! Sending our SEBI registration certificate, sample risk-reward sheet, and today's view directly to your WhatsApp right now.",
    alreadyHasAdvisor:
      "That makes total sense — good discipline matters most. Many clients keep our Nifty research alongside as a structured second view. Mind if I send a 1-page comparison?",
    feeQuestion:
      "Sure, plans are transparent and strictly month-to-month or quarterly with zero profit-sharing pressure. I can have our advisor match the right tier to your capital.",
  },
  callFlowStages: {
    hook: "Greet warmly by first name, identify yourself softly, and ask permission for 30 seconds before pitching.",
    discovery: "Ask one simple question: Do they mainly trade Nifty options intraday or swing equity positions?",
    valuePitch: "Share our SEBI-registered risk discipline: fixed stop-loss, clear entry range, and position sizing—no hype.",
    objectionPivot: "Validate concern warmly ('I completely understand') and offer low-friction value like WhatsApp sample alerts.",
    microClose: "Secure a concrete small commitment: exact callback time slot, WhatsApp sample review, or Senior Analyst connect.",
  },
  autoFollowUp: {
    bumpHotLead: true,
    scheduleCallbackMinutes: 120,
    autoNotifyAssignedStaff: true,
  },
};

const SETTING_KEY = "ai_voice_persona_config";

export function getPersonaById(id: string): VoicePersonaProfile {
  return VOICE_PERSONAS.find((p) => p.id === id) || VOICE_PERSONAS[0];
}

export function renderVoiceTemplate(
  template: string,
  vars: Record<string, string>
): string {
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{${k}}`, v);
  }
  return out;
}

export async function getVoiceAgentSettings(): Promise<VoiceAgentSettings> {
  try {
    const row = await prisma.systemSetting.findUnique({ where: { key: SETTING_KEY } });
    if (!row?.valueJson) return DEFAULT_VOICE_AGENT_SETTINGS;
    const parsed = JSON.parse(row.valueJson) as Partial<VoiceAgentSettings>;
    return {
      ...DEFAULT_VOICE_AGENT_SETTINGS,
      ...parsed,
      speakingPace: Math.min(1.15, Math.max(0.85, Number(parsed.speakingPace) || 0.96)),
      objectionPlaybook: {
        ...DEFAULT_VOICE_AGENT_SETTINGS.objectionPlaybook,
        ...(parsed.objectionPlaybook || {}),
      },
      callFlowStages: {
        ...DEFAULT_VOICE_AGENT_SETTINGS.callFlowStages,
        ...(parsed.callFlowStages || {}),
      },
      autoFollowUp: {
        ...DEFAULT_VOICE_AGENT_SETTINGS.autoFollowUp,
        ...(parsed.autoFollowUp || {}),
      },
    };
  } catch {
    return DEFAULT_VOICE_AGENT_SETTINGS;
  }
}

export async function saveVoiceAgentSettings(
  input: Partial<VoiceAgentSettings>,
  adminId: string
): Promise<VoiceAgentSettings> {
  const current = await getVoiceAgentSettings();
  const next: VoiceAgentSettings = {
    ...current,
    ...input,
    personaId: getPersonaById(input.personaId || current.personaId).id,
    speakingPace: Math.min(
      1.15,
      Math.max(0.85, Number(input.speakingPace ?? current.speakingPace) || 0.96)
    ),
    maxCallSeconds: Math.min(
      600,
      Math.max(60, Number(input.maxCallSeconds ?? current.maxCallSeconds) || 180)
    ),
    introScript: (input.introScript ?? current.introScript).trim() || DEFAULT_INTRO_SCRIPT,
    expiryScript: (input.expiryScript ?? current.expiryScript).trim() || DEFAULT_EXPIRY_SCRIPT,
    objectionPlaybook: {
      ...current.objectionPlaybook,
      ...(input.objectionPlaybook || {}),
    },
    callFlowStages: {
      ...current.callFlowStages,
      ...(input.callFlowStages || {}),
    },
    autoFollowUp: {
      ...current.autoFollowUp,
      ...(input.autoFollowUp || {}),
    },
  };

  await prisma.systemSetting.upsert({
    where: { key: SETTING_KEY },
    update: {
      valueJson: JSON.stringify(next),
      updatedByAdminId: adminId,
    },
    create: {
      key: SETTING_KEY,
      valueJson: JSON.stringify(next),
      category: "VOICE_AGENT",
      description: "Human-like AI Telecaller persona, language, pace, and objection playbook",
      updatedByAdminId: adminId,
    },
  });

  return next;
}

/**
 * Generates natural human SSML with prosody speed, subtle pitch, and realistic breathing pauses
 * for Twilio Polly Neural / Google Neural voices.
 */
export function buildVoiceSsml(scriptText: string, settings: VoiceAgentSettings): string {
  const persona = getPersonaById(settings.personaId);
  const cleaned = scriptText
    .replace(/[<>&"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const ratePct = `${Math.round(settings.speakingPace * 100)}%`;
  const inner = settings.naturalPauses
    ? cleaned
        .replace(/—/g, '<break time="320ms"/>')
        .replace(/\.\s+/g, '. <break time="380ms"/>')
        .replace(/\?\s+/g, '? <break time="460ms"/>')
        .replace(/,\s+/g, ', <break time="160ms"/>')
    : cleaned;

  return `<Response><Say voice="${persona.twilioNeuralVoice}"><prosody rate="${ratePct}" pitch="${persona.pitchOffsetPct}">${inner}</prosody></Say><Pause length="1"/></Response>`;
}

/**
 * Smooths financial acronyms, Hinglish tokens, and symbols so TTS engines pronounce them like a human advisor.
 */
export function renderNaturalPhoneticText(raw: string): string {
  return raw
    .replace(/₹\s*(\d[\d,]*)/g, "rupees $1")
    .replace(/\bSEBI\b/g, "Sebi")
    .replace(/\bBankNifty\b/gi, "Bank Nifty")
    .replace(/\bFinNifty\b/gi, "Fin Nifty")
    .replace(/\bINR\b/g, "rupees")
    .replace(/\bSL\b/g, "stop loss")
    .replace(/\bKYC\b/g, "K Y C")
    .replace(/\bCRM\b/g, "C R M")
    .replace(/—|–/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits speech text into micro-phrases with subtle inflection (rate & pitch variation) and natural breathing pauses
 * so audio sounds warm and conversational rather than stiff or robotic.
 */
export function convertToHumanSpeechSegments(
  rawText: string,
  voiceSettings: VoiceAgentSettings
): HumanSpeechSegment[] {
  const clean = renderNaturalPhoneticText(rawText);
  if (!clean) return [];

  const chunks = clean
    .split(/(?<=[.?!,])\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const baseRate = Math.min(1.12, Math.max(0.84, voiceSettings.speakingPace || 0.96));
  const warmthBias =
    voiceSettings.warmth === "WARM"
      ? 1.03
      : voiceSettings.warmth === "CALM"
        ? 0.97
        : 1.05;

  return chunks.map((chunk, idx) => {
    const isQuestion = chunk.endsWith("?");
    const isComma = chunk.endsWith(",");
    const pauseAfterMs = !voiceSettings.naturalPauses
      ? 60
      : isQuestion
        ? 380
        : isComma
          ? 160
          : 280;

    // Subtle human cadence: slight lift on questions, slightly unhurried opener
    const rateFactor = isQuestion
      ? Number((baseRate * 1.01).toFixed(2))
      : idx === 0
        ? Number((baseRate * 0.96).toFixed(2))
        : baseRate;

    const pitchFactor = isQuestion
      ? Number((warmthBias + 0.04).toFixed(2))
      : isComma
        ? Number((warmthBias - 0.01).toFixed(2))
        : warmthBias;

    return {
      text: chunk,
      pauseAfterMs,
      rateFactor,
      pitchFactor,
    };
  });
}

/**
 * Builds rich 5-stage system instructions & barge-in configuration for Vapi.ai live human calls.
 */
export function buildVapiAssistantOverrides(params: {
  firstMessage: string;
  recipientName: string;
  segmentOrPackage: string;
  callType: "INTRO_CALL" | "EXPIRY_REMINDER" | "CUSTOM_TEST";
  settings: VoiceAgentSettings;
}) {
  const persona = getPersonaById(params.settings.personaId);
  const langRule =
    params.settings.languageStyle === "HINGLISH"
      ? "Speak natural conversational Hinglish (warm Indian English mixed lightly with polite Hindi words like 'ji', 'bilkul', 'samajh gaya/gayi', matching the caller's comfort)."
      : params.settings.languageStyle === "HINDI"
        ? "Speak polite, respectful conversational Hindi suitable for Indian retail traders."
        : "Speak warm, natural Indian English without sounding stiff or robotic.";

  const flow = params.settings.callFlowStages;
  const systemPrompt = [
    `You are ${persona.name}, a real ${persona.title} calling from Your Company (SEBI-Registered Research Analyst Desk) based in ${persona.accentCity}.`,
    langRule,
    `Vocal Style: ${persona.voiceTone}. Warmth level: ${params.settings.warmth}.`,
    `Strict Conversational Human Rules:`,
    `1. Keep every turn SHORT (1 to 2 conversational sentences max, then wait cleanly). Never give a robotic monologue.`,
    settings.backchanneling(params.settings),
    `3. Never guarantee profits or promise fixed returns (SEBI compliance). Emphasize structured stop-loss, entry levels, and risk sizing.`,
    `4. Follow this 5-Stage High-Output Telecaller Process:`,
    `   - Stage 1 (Hook): ${flow.hook}`,
    `   - Stage 2 (Micro-Discovery): ${flow.discovery}`,
    `   - Stage 3 (Value Proof): ${flow.valuePitch}`,
    `   - Stage 4 (Objection Recovery): ${flow.objectionPivot}`,
    `   - Stage 5 (Micro-Close): ${flow.microClose}`,
    `5. Pre-approved Objection Playbook:`,
    `   - Busy: "${params.settings.objectionPlaybook.busy}"`,
    `   - WhatsApp request: "${params.settings.objectionPlaybook.wantsWhatsapp}"`,
    `   - Already has advisor: "${params.settings.objectionPlaybook.alreadyHasAdvisor}"`,
    `   - Fee question: "${params.settings.objectionPlaybook.feeQuestion}"`,
    `6. Call Context (${params.callType}): Customer is ${params.recipientName}, interest/plan is ${params.segmentOrPackage}.`,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    firstMessage: params.firstMessage,
    firstMessageMode: "assistant-speaks-first",
    maxDurationSeconds: params.settings.maxCallSeconds,
    transcriber: {
      provider: "deepgram",
      model: "nova-2",
      language: params.settings.languageStyle === "HINDI" ? "hi" : "en-IN",
    },
    stopSpeakingPlan: params.settings.bargeInEnabled
      ? { numWords: 2, voiceSeconds: 0.2, backoffSeconds: 0.9 }
      : { numWords: 5, voiceSeconds: 0.8, backoffSeconds: 1.5 },
    model: {
      provider: "openai",
      model: "gpt-4o-mini",
      temperature: 0.65,
      messages: [{ role: "system", content: systemPrompt }],
    },
  };
}

function settingsBackchannelRule(s: VoiceAgentSettings): string {
  return s.backchanneling
    ? `2. Use natural human acknowledgements first ("Ji bilkul", "Haanji, I completely understand", "Fair enough") before replying.`
    : `2. Acknowledge the caller politely in 3-4 words before answering.`;
}

const settings = {
  backchanneling: settingsBackchannelRule,
};

/**
 * Simulates a realistic multi-turn human dialogue for Sandbox testing & QA preview
 * so admins can inspect exact pacing, Hinglish warmth, objection handling, and sentiment scoring.
 */
export function simulateHumanConversation(params: {
  recipientName: string;
  segmentOrPackage: string;
  callType: "INTRO_CALL" | "EXPIRY_REMINDER" | "CUSTOM_TEST";
  openingLine: string;
  settings: VoiceAgentSettings;
  scenario?: VoiceCallScenario;
  seed?: number;
}): {
  outcome: string;
  sentiment: "POSITIVE" | "HESITANT" | "NEUTRAL" | "NEGATIVE";
  durationSeconds: number;
  aiSummary: string;
  transcript: string;
  scenarioUsed: Exclude<VoiceCallScenario, "AUTO">;
} {
  const persona = getPersonaById(params.settings.personaId);
  const firstName = params.recipientName.trim().split(/\s+/)[0] || "Sir";
  const isHinglish = params.settings.languageStyle !== "INDIAN_ENGLISH";

  const cycle: Array<Exclude<VoiceCallScenario, "AUTO">> =
    params.callType === "EXPIRY_REMINDER"
      ? ["RENEWAL_CONFIRMED", "WHATSAPP_DETAILS", "BUSY_CALLBACK"]
      : ["INTERESTED", "WHATSAPP_DETAILS", "BUSY_CALLBACK", "ALREADY_HAS_ADVISOR"];

  const chosenScenario: Exclude<VoiceCallScenario, "AUTO"> =
    params.scenario && params.scenario !== "AUTO"
      ? params.scenario
      : cycle[(params.seed ?? Date.now()) % cycle.length];

  const pb = params.settings.objectionPlaybook;
  const ack = params.settings.backchanneling
    ? isHinglish
      ? "Haanji bilkul, "
      : "I completely understand, "
    : "";

  if (chosenScenario === "BUSY_CALLBACK") {
    return {
      scenarioUsed: chosenScenario,
      outcome: "CALLBACK_REQUESTED",
      sentiment: "NEUTRAL",
      durationSeconds: 38,
      aiSummary: `${firstName} was in a meeting and requested a brief callback after market close at 4:15 PM.`,
      transcript: [
        `[00:01] ${persona.name} (AI): ${params.openingLine}`,
        `[00:09] ${firstName}: ${isHinglish ? "Arre abhi main ek meeting mein hoon, shaam ko call kar sakte ho?" : "Sorry, I am stuck inside a work meeting right now. Can we speak later?"}`,
        `[00:15] ${persona.name} (AI): ${ack}${pb.busy}`,
        `[00:26] ${firstName}: ${isHinglish ? "Haan 4:30 baje ke aas paas bilkul theek rahega." : "Yes, 4:30 PM works well for me. Talk then."}`,
        `[00:34] ${persona.name} (AI): Done ${firstName} ji! Main 4:30 PM ka slot note kar rahi hoon — dhanyavaad, have a great day!`,
      ].join("\n"),
    };
  }

  if (chosenScenario === "ALREADY_HAS_ADVISOR") {
    return {
      scenarioUsed: chosenScenario,
      outcome: "WHATSAPP_SENT",
      sentiment: "HESITANT",
      durationSeconds: 64,
      aiSummary: `${firstName} currently uses another research service but agreed to review a 1-page SEBI risk-managed comparison on WhatsApp.`,
      transcript: [
        `[00:01] ${persona.name} (AI): ${params.openingLine}`,
        `[00:10] ${firstName}: ${isHinglish ? "Actually mere paas already ek advisory service chal rahi hai." : "Actually I already follow another research advisor at the moment."}`,
        `[00:18] ${persona.name} (AI): ${ack}${pb.alreadyHasAdvisor}`,
        `[00:33] ${firstName}: ${isHinglish ? "Achha, theek hai — WhatsApp pe bhej do, main free time mein dekh lunga." : "Alright, feel free to share the comparison note on WhatsApp and I will check it tonight."}`,
        `[00:46] ${persona.name} (AI): Bilkul sir, koi force nahi hai! Abhi bhej rahi hoon — agar pasand aaye toh reply zaroor kijiyega. Thank you!`,
      ].join("\n"),
    };
  }

  if (chosenScenario === "RENEWAL_CONFIRMED") {
    return {
      scenarioUsed: chosenScenario,
      outcome: "RENEWAL_COMMITTED",
      sentiment: "POSITIVE",
      durationSeconds: 56,
      aiSummary: `${firstName} confirmed renewal intent for ${params.segmentOrPackage} and requested the direct payment link on WhatsApp.`,
      transcript: [
        `[00:01] ${persona.name} (AI): ${params.openingLine}`,
        `[00:11] ${firstName}: ${isHinglish ? "Haan mujhe dhyan hai, calls achhe chal rahe hain. Renewal link bhej doge?" : "Yes thanks for reminding me! Alerts have been helpful — could you send the renewal link?"}`,
        `[00:22] ${persona.name} (AI): Bahut badiya ${firstName} ji! Main abhi aapka verified renewal link WhatsApp aur Client Portal dono par push kar rahi hoon.`,
        `[00:36] ${firstName}: Perfect, main shaam tak complete kar dunga.`,
        `[00:48] ${persona.name} (AI): Thank you so much for staying with Your Company! Koi bhi help chahiye toh Client Portal chat par message kar sakte hain.`,
      ].join("\n"),
    };
  }

  if (chosenScenario === "NOT_INTERESTED") {
    return {
      scenarioUsed: chosenScenario,
      outcome: "NOT_INTERESTED",
      sentiment: "NEGATIVE",
      durationSeconds: 31,
      aiSummary: `${firstName} is taking a break from active market trading right now; marked politely Do-Not-Disturb.`,
      transcript: [
        `[00:01] ${persona.name} (AI): ${params.openingLine}`,
        `[00:09] ${firstName}: ${isHinglish ? "Abhi main trading nahi kar raha hoon kuch mahine ke liye." : "I am pausing active trading for a few months, so I won't need advisory right now."}`,
        `[00:18] ${persona.name} (AI): ${ack}No problem at all ${firstName} ji! Main aapka number pause list par mark kar rahi hoon taaki aapko unnecessary call na aaye. Take care!`,
      ].join("\n"),
    };
  }

  if (chosenScenario === "WHATSAPP_DETAILS") {
    return {
      scenarioUsed: chosenScenario,
      outcome: "WHATSAPP_SENT",
      sentiment: "POSITIVE",
      durationSeconds: 58,
      aiSummary: `${firstName} expressed interest in ${params.segmentOrPackage} and asked for transparent pricing + sample research note on WhatsApp.`,
      transcript: [
        `[00:01] ${persona.name} (AI): ${params.openingLine}`,
        `[00:10] ${firstName}: ${isHinglish ? "Haan interest hai par fees aur accuracy kaise rehti hai? WhatsApp pe details mil jayengi?" : "Yes I am looking at options setups. How do fees work, and can you share details on WhatsApp?"}`,
        `[00:22] ${persona.name} (AI): ${pb.feeQuestion} ${pb.wantsWhatsapp}`,
        `[00:41] ${firstName}: Great, check karke kal subah baat karte hain.`,
        `[00:49] ${persona.name} (AI): Perfect ${firstName} ji! WhatsApp check kar lijiye — kal 10:30 AM call connect kar lenge. Thank you!`,
      ].join("\n"),
    };
  }

  // Default: INTERESTED multi-turn human flow
  return {
    scenarioUsed: "INTERESTED",
    outcome: "INTERESTED",
    sentiment: "POSITIVE",
    durationSeconds: 74,
    aiSummary: `${firstName} is actively trading ${params.segmentOrPackage}, appreciated the human walkthrough, and agreed to a senior analyst call tomorrow morning.`,
    transcript: [
      `[00:01] ${persona.name} (AI): ${params.openingLine}`,
      `[00:10] ${firstName}: ${isHinglish ? "Haanji bataiye, main Nifty options mein trade karta hoon par risk control better karna hai." : "Sure go ahead — I trade index options regularly and want stricter risk management."}`,
      `[00:21] ${persona.name} (AI): ${ack}Yahi cheez sabse important hai — hum har alert par exact entry zone, strict stop-loss, aur position-size guidance dete hain.`,
      `[00:39] ${firstName}: Achha, iske saath kya sample track sheet dekh sakta hoon?`,
      `[00:48] ${persona.name} (AI): Zaroor! Abhi WhatsApp par last month ka transparent setup log bhej rahi hoon, aur hamare Senior Analyst 10:15 AM aapko call karke capital ke hisab se plan bata denge. Chale ga?`,
      `[01:04] ${firstName}: Haan bilkul bhej dijiye, 10:15 AM done.`,
      `[01:10] ${persona.name} (AI): Bahut dhanyavaad ${firstName} ji — milte hain kal subah!`,
    ].join("\n"),
  };
}
