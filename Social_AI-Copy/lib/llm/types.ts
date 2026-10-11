import type { z } from "zod";

export type LLMRole = "system" | "user" | "assistant";

export interface LLMMessage {
  role: LLMRole;
  content: string;
}

export interface LLMRequest {
  messages: LLMMessage[];
  temperature?: number;
  maxTokens?: number;
  /** ask the provider for a JSON object response when supported */
  json?: boolean;
  signal?: AbortSignal;
}

export interface LLMUsage {
  promptTokens: number;
  completionTokens: number;
}

export interface LLMResult {
  text: string;
  usage: LLMUsage;
  model: string;
  provider: string;
}

export interface StructuredResult<T> extends Omit<LLMResult, "text"> {
  data: T;
  raw: string;
}

/**
 * Provider abstraction. The app is never coupled to a single vendor — OpenAI,
 * Anthropic and local (Ollama / LM Studio / OpenAI-compatible) all implement this.
 */
export interface LLMProvider {
  readonly id: string;
  readonly model: string;
  generate(request: LLMRequest): Promise<LLMResult>;
  stream?(request: LLMRequest, onDelta: (chunk: string) => void): Promise<LLMResult>;
}

export interface LLMClientLike {
  readonly provider: string;
  readonly model: string;
  readonly configured: boolean;
  generate(request: LLMRequest): Promise<LLMResult>;
  stream(request: LLMRequest, onDelta: (chunk: string) => void): Promise<LLMResult>;
  structuredOutput<T>(
    request: LLMRequest,
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    opts?: { retries?: number },
  ): Promise<StructuredResult<T>>;
}

export class LLMError extends Error {
  readonly reason?: unknown;
  constructor(message: string, reason?: unknown) {
    super(message);
    this.name = "LLMError";
    this.reason = reason;
  }
}
