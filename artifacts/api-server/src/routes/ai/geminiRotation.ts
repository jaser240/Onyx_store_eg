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

let KEY_POOL: KeyEntry[] = [];
let currentKeyIndex = 0;

function getKeyPool(): KeyEntry[] {
  if (KEY_POOL.length === 0) {
    KEY_POOL = buildKeyPool();
    console.log("[ONYX AI] Key pool initialized:", KEY_POOL.map(k => k.label).join(", ") || "NONE");
  }
  return KEY_POOL;
}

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
  const pool = getKeyPool();

  if (pool.length === 0) {
    throw new Error("لا توجد مفاتيح Gemini. أضف GEMINI_KEY_1 في Secrets أو فعّل Replit AI integration.");
  }

  const maxOutputTokens = config.maxOutputTokens ?? 8192;
  const tried = new Set<number>();

  while (tried.size < pool.length) {
    const now = Date.now();

    if (pool[currentKeyIndex].blockedUntil > now) {
      console.warn(`[ONYX AI] ${pool[currentKeyIndex].label} still blocked (${Math.ceil((pool[currentKeyIndex].blockedUntil - now) / 1000)}s left), skipping...`);
      currentKeyIndex = (currentKeyIndex + 1) % pool.length;
      continue;
    }

    const entry = pool[currentKeyIndex];

    if (tried.has(currentKeyIndex)) {
      currentKeyIndex = (currentKeyIndex + 1) % pool.length;
      continue;
    }

    tried.add(currentKeyIndex);
    console.log(`[ONYX AI] Trying key: ${entry.label}`);

    try {
      await streamWithKey(entry, contents, maxOutputTokens, onChunk);
      console.log(`[ONYX AI] Success with: ${entry.label}`);
      return;
    } catch (err) {
      const errMsg = (err as { message?: string })?.message || String(err);
      console.error(`[ONYX AI] ${entry.label} failed:`, errMsg);

      if (isRateLimitOrQuotaError(err)) {
        console.warn(`[ONYX AI] ${entry.label} rate-limited → blocked for 60s, moving to next key`);
        entry.blockedUntil = Date.now() + COOLDOWN_MS;
        currentKeyIndex = (currentKeyIndex + 1) % pool.length;
      } else {
        throw err;
      }
    }
  }

  const allBlocked = pool.every(k => k.blockedUntil > Date.now());
  if (allBlocked) {
    throw new Error("السيرفر مشغول حالياً، حاول تاني بعد دقيقة");
  }

  throw new Error("All Gemini API keys failed.");
}

export function getKeyStatus() {
  const pool = getKeyPool();
  const now = Date.now();
  return {
    totalKeys: pool.length,
    currentIndex: currentKeyIndex,
    currentLabel: pool[currentKeyIndex]?.label ?? "none",
    keys: pool.map((k, i) => ({
      index: i,
      label: k.label,
      available: k.blockedUntil <= now,
      blockedForSecs: k.blockedUntil > now ? Math.ceil((k.blockedUntil - now) / 1000) : 0,
    })),
  };
}
