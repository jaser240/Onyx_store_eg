import { GoogleGenAI } from "@google/genai";
import { ai as replitAi } from "@workspace/integrations-gemini-ai";

type GeminiContents = Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>;
type GeminiConfig = { maxOutputTokens?: number };

const MODEL = "gemini-2.5-flash";
const COOLDOWN_MS = 60_000;

function isRateLimitOrQuotaError(err: unknown): boolean {
  if (!err) return false;
  const msg = String((err as { message?: string })?.message || err).toLowerCase();
  const status = (err as { status?: number })?.status;
  return (
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("too many requests") ||
    status === 429
  );
}

interface KeyEntry {
  label: string;
  isReplit: boolean;
  apiKey?: string;
  blockedUntil: number;
}

function buildKeyPool(): KeyEntry[] {
  const pool: KeyEntry[] = [];

  if (process.env.AI_INTEGRATIONS_GEMINI_BASE_URL && process.env.AI_INTEGRATIONS_GEMINI_API_KEY) {
    pool.push({ label: "Replit Integration", isReplit: true, blockedUntil: 0 });
  }

  for (let i = 1; i <= 10; i++) {
    const key = process.env[`GEMINI_KEY_${i}`]?.trim();
    if (key) {
      pool.push({ label: `GEMINI_KEY_${i}`, isReplit: false, apiKey: key, blockedUntil: 0 });
    }
  }

  return pool;
}

const KEY_POOL: KeyEntry[] = buildKeyPool();
let currentKeyIndex = 0;

async function streamWithKey(
  entry: KeyEntry,
  contents: GeminiContents,
  maxOutputTokens: number,
  onChunk: (text: string) => void
): Promise<void> {
  const client = entry.isReplit
    ? (replitAi as unknown as GoogleGenAI)
    : new GoogleGenAI({ apiKey: entry.apiKey! });

  const stream = await client.models.generateContentStream({
    model: MODEL,
    contents,
    config: { maxOutputTokens },
  });

  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) onChunk(text);
  }
}

export async function generateWithRotation(
  contents: GeminiContents,
  config: GeminiConfig,
  onChunk: (text: string) => void
): Promise<void> {
  if (KEY_POOL.length === 0) {
    throw new Error("No Gemini keys configured. Add GEMINI_KEY_1..10 to Secrets or enable Replit AI integration.");
  }

  const maxOutputTokens = config.maxOutputTokens ?? 8192;
  const tried = new Set<number>();

  while (tried.size < KEY_POOL.length) {
    const now = Date.now();

    if (KEY_POOL[currentKeyIndex].blockedUntil > now) {
      currentKeyIndex = (currentKeyIndex + 1) % KEY_POOL.length;
      continue;
    }

    const entry = KEY_POOL[currentKeyIndex];

    if (tried.has(currentKeyIndex)) {
      currentKeyIndex = (currentKeyIndex + 1) % KEY_POOL.length;
      continue;
    }

    tried.add(currentKeyIndex);

    try {
      await streamWithKey(entry, contents, maxOutputTokens, onChunk);
      return;
    } catch (err) {
      if (isRateLimitOrQuotaError(err)) {
        console.warn(`[ONYX AI] ${entry.label} rate-limited → blocked for 60s`);
        entry.blockedUntil = Date.now() + COOLDOWN_MS;
        currentKeyIndex = (currentKeyIndex + 1) % KEY_POOL.length;
      } else {
        throw err;
      }
    }
  }

  const allBlocked = KEY_POOL.every(k => k.blockedUntil > Date.now());
  if (allBlocked) {
    throw new Error("السيرفر مشغول حالياً، حاول تاني بعد دقيقة");
  }

  throw new Error("All Gemini API keys failed.");
}

export function getKeyStatus() {
  const now = Date.now();
  return {
    totalKeys: KEY_POOL.length,
    currentIndex: currentKeyIndex,
    currentLabel: KEY_POOL[currentKeyIndex]?.label ?? "none",
    keys: KEY_POOL.map((k, i) => ({
      index: i,
      label: k.label,
      available: k.blockedUntil <= now,
      blockedForSecs: k.blockedUntil > now ? Math.ceil((k.blockedUntil - now) / 1000) : 0,
    })),
  };
}
