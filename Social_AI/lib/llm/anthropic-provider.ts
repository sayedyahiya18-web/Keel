import type { LLMConfig } from "./llm-config";
import { LLMError, type LLMProvider, type LLMRequest, type LLMResult } from "./types";

/** Anthropic Messages API. */
export class AnthropicProvider implements LLMProvider {
  readonly id = "anthropic";
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;

  constructor(config: LLMConfig) {
    this.model = config.model;
    this.baseUrl = (config.baseUrl ?? "https://api.anthropic.com/v1").replace(/\/$/, "");
    this.apiKey = config.apiKey ?? "";
    this.timeoutMs = config.requestTimeoutMs;
  }

  async generate(request: LLMRequest): Promise<LLMResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    request.signal?.addEventListener("abort", () => controller.abort());

    const system = request.messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n\n");
    const messages = request.messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch(`${this.baseUrl}/messages`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: this.model,
          system: system || undefined,
          messages,
          max_tokens: request.maxTokens ?? 512,
          temperature: request.temperature ?? 0.7,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new LLMError(`Anthropic request failed (${res.status}): ${await safeText(res)}`);
      }
      const json = (await res.json()) as AnthropicResponse;
      const text =
        json.content?.map((block) => (block.type === "text" ? block.text : "")).join("") ?? "";
      return {
        text,
        model: json.model ?? this.model,
        provider: this.id,
        usage: {
          promptTokens: json.usage?.input_tokens ?? 0,
          completionTokens: json.usage?.output_tokens ?? 0,
        },
      };
    } catch (err) {
      if (err instanceof LLMError) throw err;
      throw new LLMError("Anthropic request errored", err);
    } finally {
      clearTimeout(timeout);
    }
  }
}

interface AnthropicResponse {
  model?: string;
  content?: { type: string; text: string }[];
  usage?: { input_tokens?: number; output_tokens?: number };
}

async function safeText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 300);
  } catch {
    return "<no body>";
  }
}
