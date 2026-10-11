import type { LLMConfig } from "./llm-config";
import { OpenAIProvider } from "./openai-provider";
import { LLMError, type LLMProvider, type LLMRequest, type LLMResult } from "./types";

/**
 * Local model provider for Ollama / LM Studio / llama.cpp servers.
 *
 * Most local servers expose an OpenAI-compatible `/v1/chat/completions` route,
 * so by default this delegates to the OpenAI transport pointed at the local
 * base URL. It also supports Ollama's native `/api/chat` shape as a fallback.
 */
export class LocalModelProvider implements LLMProvider {
  readonly id = "local";
  readonly model: string;
  private readonly openaiCompat: OpenAIProvider;
  private readonly nativeBase: string;
  private readonly timeoutMs: number;

  constructor(config: LLMConfig) {
    this.model = config.model;
    this.timeoutMs = config.requestTimeoutMs;
    this.openaiCompat = new OpenAIProvider(config, { id: "local" });
    // Native Ollama endpoint sits one level up from the /v1 compat path.
    this.nativeBase = (config.baseUrl ?? "http://localhost:11434/v1")
      .replace(/\/v1\/?$/, "")
      .replace(/\/$/, "");
  }

  async generate(request: LLMRequest): Promise<LLMResult> {
    try {
      return await this.openaiCompat.generate(request);
    } catch (compatError) {
      try {
        return await this.generateNative(request);
      } catch {
        throw compatError instanceof LLMError
          ? compatError
          : new LLMError("Local model request errored", compatError);
      }
    }
  }

  private async generateNative(request: LLMRequest): Promise<LLMResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.nativeBase}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          messages: request.messages,
          stream: false,
          options: { temperature: request.temperature ?? 0.7 },
          format: request.json ? "json" : undefined,
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new LLMError(`Ollama request failed (${res.status})`);
      const json = (await res.json()) as {
        model?: string;
        message?: { content?: string };
        prompt_eval_count?: number;
        eval_count?: number;
      };
      return {
        text: json.message?.content ?? "",
        model: json.model ?? this.model,
        provider: this.id,
        usage: {
          promptTokens: json.prompt_eval_count ?? 0,
          completionTokens: json.eval_count ?? 0,
        },
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
