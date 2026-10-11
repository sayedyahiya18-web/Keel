import type { LLMConfig } from "./llm-config";
import { LLMError, type LLMProvider, type LLMRequest, type LLMResult } from "./types";

/**
 * OpenAI (and any OpenAI-compatible endpoint) via the Chat Completions API.
 * Used for `LLM_PROVIDER=openai` and as the transport for `LLM_PROVIDER=local`
 * when the local server speaks the OpenAI protocol.
 */
export class OpenAIProvider implements LLMProvider {
  readonly id: string;
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;

  constructor(config: LLMConfig, opts: { id?: string } = {}) {
    this.id = opts.id ?? "openai";
    this.model = config.model;
    this.baseUrl = (config.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
    this.apiKey = config.apiKey ?? "";
    this.timeoutMs = config.requestTimeoutMs;
  }

  async generate(request: LLMRequest): Promise<LLMResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    request.signal?.addEventListener("abort", () => controller.abort());

    try {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: this.model,
          messages: request.messages,
          temperature: request.temperature ?? 0.7,
          max_tokens: request.maxTokens ?? 512,
          ...(request.json ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new LLMError(`OpenAI request failed (${res.status}): ${await safeText(res)}`);
      }
      const json = (await res.json()) as OpenAIChatResponse;
      const text = json.choices?.[0]?.message?.content ?? "";
      return {
        text,
        model: json.model ?? this.model,
        provider: this.id,
        usage: {
          promptTokens: json.usage?.prompt_tokens ?? 0,
          completionTokens: json.usage?.completion_tokens ?? 0,
        },
      };
    } catch (err) {
      if (err instanceof LLMError) throw err;
      throw new LLMError("OpenAI request errored", err);
    } finally {
      clearTimeout(timeout);
    }
  }

  async stream(
    request: LLMRequest,
    onDelta: (chunk: string) => void,
  ): Promise<LLMResult> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: this.model,
        messages: request.messages,
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 512,
        stream: true,
      }),
      signal: request.signal,
    });
    if (!res.ok || !res.body) {
      throw new LLMError(`OpenAI stream failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const delta = JSON.parse(payload).choices?.[0]?.delta?.content;
          if (delta) {
            full += delta;
            onDelta(delta);
          }
        } catch {
          /* ignore keep-alives */
        }
      }
    }
    return {
      text: full,
      model: this.model,
      provider: this.id,
      usage: { promptTokens: 0, completionTokens: 0 },
    };
  }
}

interface OpenAIChatResponse {
  model?: string;
  choices?: { message?: { content?: string } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

async function safeText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 300);
  } catch {
    return "<no body>";
  }
}
