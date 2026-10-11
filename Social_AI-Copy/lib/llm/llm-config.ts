export type LLMProviderId = "openai" | "anthropic" | "local" | "none";

export interface LLMConfig {
  provider: LLMProviderId;
  model: string;
  apiKey: string | null;
  baseUrl: string | null;
  /** hard ceiling on LLM calls for a single simulation run */
  maxCallsPerRun: number;
  /** parallel request budget for the batch executor */
  concurrency: number;
  temperature: number;
  requestTimeoutMs: number;
}

const DEFAULT_MODELS: Record<LLMProviderId, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-haiku-4-5-20251001",
  local: "llama3.1",
  none: "deterministic",
};

const DEFAULT_BASE_URLS: Record<LLMProviderId, string | null> = {
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  local: "http://localhost:11434/v1",
  none: null,
};

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Reads the LLM configuration from the environment. Server-only — the API key is
 * never bundled for the client.
 *
 *   LLM_PROVIDER = openai | anthropic | local
 *   OPENAI_API_KEY / ANTHROPIC_API_KEY / LLM_API_KEY
 *   MODEL_NAME = gpt-4o-mini
 *   LLM_BASE_URL = http://localhost:11434/v1   (local override)
 *   LLM_MAX_CALLS_PER_RUN = 400
 *   LLM_CONCURRENCY = 20
 */
export function readLLMConfig(): LLMConfig {
  const rawProvider = (process.env.LLM_PROVIDER ?? "").toLowerCase();
  const provider: LLMProviderId =
    rawProvider === "openai" || rawProvider === "anthropic" || rawProvider === "local"
      ? rawProvider
      : "none";

  const apiKey =
    process.env.LLM_API_KEY ??
    (provider === "openai"
      ? process.env.OPENAI_API_KEY
      : provider === "anthropic"
        ? process.env.ANTHROPIC_API_KEY
        : null) ??
    null;

  return {
    provider,
    model: process.env.MODEL_NAME || DEFAULT_MODELS[provider],
    apiKey: provider === "local" ? (apiKey ?? "local") : apiKey,
    baseUrl: process.env.LLM_BASE_URL || DEFAULT_BASE_URLS[provider],
    maxCallsPerRun: num(process.env.LLM_MAX_CALLS_PER_RUN, 400),
    concurrency: num(process.env.LLM_CONCURRENCY, 20),
    temperature: Number(process.env.LLM_TEMPERATURE ?? "0.7"),
    requestTimeoutMs: num(process.env.LLM_TIMEOUT_MS, 30_000),
  };
}

export function isLLMConfigured(config = readLLMConfig()): boolean {
  if (config.provider === "none") return false;
  if (config.provider === "local") return Boolean(config.baseUrl);
  return Boolean(config.apiKey);
}

/** Public, client-safe view of the LLM status (no secrets). */
export interface LLMStatus {
  configured: boolean;
  provider: LLMProviderId;
  model: string;
  maxCallsPerRun: number;
  concurrency: number;
}

export function publicLLMStatus(config = readLLMConfig()): LLMStatus {
  return {
    configured: isLLMConfigured(config),
    provider: config.provider,
    model: config.model,
    maxCallsPerRun: config.maxCallsPerRun,
    concurrency: config.concurrency,
  };
}
