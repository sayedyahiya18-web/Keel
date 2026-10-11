import type { z } from "zod";
import { isLLMConfigured, readLLMConfig, type LLMConfig } from "./llm-config";
import { OpenAIProvider } from "./openai-provider";
import { AnthropicProvider } from "./anthropic-provider";
import { LocalModelProvider } from "./local-provider";
import {
  LLMError,
  type LLMClientLike,
  type LLMProvider,
  type LLMRequest,
  type LLMResult,
  type StructuredResult,
} from "./types";

function buildProvider(config: LLMConfig): LLMProvider | null {
  switch (config.provider) {
    case "openai":
      return new OpenAIProvider(config);
    case "anthropic":
      return new AnthropicProvider(config);
    case "local":
      return new LocalModelProvider(config);
    default:
      return null;
  }
}

/** Extract the first balanced JSON object from a model response. */
export function extractJson(text: string): string | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1]! : text;
  const start = candidate.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return candidate.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * Vendor-neutral LLM client. `generate`, `stream` and `structuredOutput` are the
 * only entry points agent code should use.
 */
export class LLMClient implements LLMClientLike {
  private readonly _provider: LLMProvider | null;
  readonly config: LLMConfig;

  constructor(config: LLMConfig = readLLMConfig()) {
    this.config = config;
    this._provider = buildProvider(config);
  }

  get provider(): string {
    return this.config.provider;
  }
  get model(): string {
    return this.config.model;
  }
  get configured(): boolean {
    return isLLMConfigured(this.config) && this._provider !== null;
  }

  async generate(request: LLMRequest): Promise<LLMResult> {
    if (!this._provider) throw new LLMError("No LLM provider configured");
    return this._provider.generate({
      temperature: this.config.temperature,
      ...request,
    });
  }

  async stream(
    request: LLMRequest,
    onDelta: (chunk: string) => void,
  ): Promise<LLMResult> {
    if (!this._provider) throw new LLMError("No LLM provider configured");
    if (this._provider.stream) return this._provider.stream(request, onDelta);
    const result = await this.generate(request);
    onDelta(result.text);
    return result;
  }

  async structuredOutput<T>(
    request: LLMRequest,
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    opts: { retries?: number } = {},
  ): Promise<StructuredResult<T>> {
    const retries = opts.retries ?? 1;
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt++) {
      const messages =
        attempt === 0
          ? request.messages
          : [
              ...request.messages,
              {
                role: "user" as const,
                content:
                  "Your previous response was not valid JSON matching the required schema. Reply with ONLY the JSON object, nothing else.",
              },
            ];

      const result = await this.generate({ ...request, messages, json: true });
      const jsonText = extractJson(result.text) ?? result.text.trim();
      try {
        const parsed = schema.parse(JSON.parse(jsonText));
        return {
          data: parsed,
          raw: result.text,
          usage: result.usage,
          model: result.model,
          provider: result.provider,
        };
      } catch (err) {
        lastError = err;
      }
    }
    throw new LLMError("Structured output validation failed after retries", lastError);
  }
}
