export interface GeminiResponse {
  text: string;
  groundedSources: { title?: string; uri?: string }[];
  estimatedCostUsd: number;
  usedFallback: boolean;
}

export async function callGemini(
  prompt: string,
  options: { useSearchGrounding?: boolean; temperature?: number } = {}
): Promise<GeminiResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    return {
      text: '',
      groundedSources: [],
      estimatedCostUsd: 0,
      usedFallback: true,
    };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: options.temperature ?? 0.4,
      maxOutputTokens: 8192,
    },
  };

  if (options.useSearchGrounding) {
    payload.tools = [{ googleSearch: {} }];
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(`Gemini API non-OK (${res.status}):`, errText.slice(0, 300));
      return { text: '', groundedSources: [], estimatedCostUsd: 0, usedFallback: true };
    }

    const data = await res.json();
    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const text = parts.map((p: { text?: string }) => p.text || '').join('\n').trim();

    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const groundedSources = chunks
      .map((c: { web?: { title?: string; uri?: string } }) => c.web)
      .filter(Boolean);

    const usage = data?.usageMetadata;
    const inputTokens = Number(usage?.promptTokenCount || 800);
    const outputTokens = Number(usage?.candidatesTokenCount || 1200);
    // Approximate Gemini Flash cost
    const estimatedCostUsd = Number(
      ((inputTokens * 0.00000015) + (outputTokens * 0.0000006) + (options.useSearchGrounding ? 0.0035 : 0)).toFixed(4)
    );

    return { text, groundedSources, estimatedCostUsd, usedFallback: !text };
  } catch (err) {
    console.warn('Gemini call failed, using fallback:', (err as Error).message);
    return { text: '', groundedSources: [], estimatedCostUsd: 0, usedFallback: true };
  }
}

export function extractJsonFromText<T>(raw: string): T | null {
  if (!raw) return null;
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    const arrStart = candidate.indexOf('[');
    const arrEnd = candidate.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      try {
        return JSON.parse(candidate.slice(arrStart, arrEnd + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}
