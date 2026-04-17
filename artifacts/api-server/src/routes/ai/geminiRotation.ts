import { GoogleGenAI } from "@google/genai";
import { ai as replitAi } from "@workspace/integrations-gemini-ai";

type GeminiContents = Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>;
type GeminiConfig = { maxOutputTokens?: number };

function isRateLimitOrQuotaError(err: unknown): boolean {
  if (!err) return false;
  const msg = String((err as { message?: string })?.message || err).toLowerCase();
  const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
  return (
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("too many requests") ||
    status === 429
  );
}

function getUserRotationKeys(): string[] {
  const keys: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const key = process.env[`GEMINI_KEY_${i}`];
    if (key?.trim()) keys.push(key.trim());
  }
  return keys;
}

let currentKeyIndex = 0;
const keyErrors: Record<number, number> = {};

function getNextKeyIndex(total: number, failed: Set<number>): number | null {
  for (let i = 0; i < total; i++) {
    const idx = (currentKeyIndex + i) % total;
    if (!failed.has(idx)) return idx;
  }
  return null;
}

export async function generateWithRotation(
  contents: GeminiContents,
  config: GeminiConfig,
  onChunk: (text: string) => void
): Promise<void> {
  const MODEL = "gemini-2.5-flash";

  async function tryStream(
    client: GoogleGenAI | typeof replitAi,
    isReplit: boolean
  ): Promise<void> {
    const stream = await (client as typeof replitAi).models.generateContentStream({
      model: MODEL,
      contents,
      config: { maxOutputTokens: config.maxOutputTokens ?? 8192 },
    });
    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) onChunk(text);
    }
  }

  try {
    await tryStream(replitAi, true);
    return;
  } catch (err) {
    if (!isRateLimitOrQuotaError(err)) throw err;
    console.warn("[ONYX AI] Replit integration rate-limited, rotating to user keys...");
  }

  const userKeys = getUserRotationKeys();
  if (userKeys.length === 0) {
    throw new Error("Replit key rate-limited and no GEMINI_KEY_1..10 configured in Secrets.");
  }

  const failed = new Set<number>();

  while (failed.size < userKeys.length) {
    const idx = getNextKeyIndex(userKeys.length, failed);
    if (idx === null) break;

    const client = new GoogleGenAI({ apiKey: userKeys[idx] });

    try {
      await tryStream(client as unknown as typeof replitAi, false);
      currentKeyIndex = idx;
      return;
    } catch (err) {
      if (isRateLimitOrQuotaError(err)) {
        console.warn(`[ONYX AI] GEMINI_KEY_${idx + 1} rate-limited, trying next...`);
        failed.add(idx);
        keyErrors[idx] = (keyErrors[idx] || 0) + 1;
      } else {
        throw err;
      }
    }
  }

  throw new Error("All Gemini API keys are rate-limited. Try again later.");
}

export function getKeyStatus(): { replitIntegration: boolean; userKeys: number; currentIndex: number } {
  return {
    replitIntegration: !!(process.env.AI_INTEGRATIONS_GEMINI_BASE_URL && process.env.AI_INTEGRATIONS_GEMINI_API_KEY),
    userKeys: getUserRotationKeys().length,
    currentIndex: currentKeyIndex + 1,
  };
}
