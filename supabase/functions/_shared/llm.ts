// Provider-neutral chat client for any OpenAI-compatible "chat completions" API:
// OpenAI, Ollama (cloud or self-hosted), Groq, OpenRouter, and others.
//
// Configuration (Edge Function secrets):
//   LLM_BASE_URL    API base, e.g. https://api.openai.com/v1 (default), https://ollama.com/v1, https://api.groq.com/openai/v1
//   LLM_API_KEY     Bearer token. Optional only for self-hosted endpoints that don't need one.
//   LLM_MODEL       Model name, e.g. gpt-4.1-mini, llama3.2, gpt-oss:120b
//   LLM_TIMEOUT_MS  Optional request timeout (default 30000, max 120000). Self-hosted models can be slow.
//   LLM_MAX_TOKENS  Optional reply token budget (default 1500, 200-8000). Reasoning models spend part of it thinking.
// OPENAI_API_KEY / OPENAI_MODEL are still read as fallbacks so older setups keep working.

export interface LlmConfig {
  baseUrl: string;
  apiKey?: string;
  model: string;
  timeoutMs: number;
  maxTokens: number;
}

export type LlmResult = { ok: true; text: string } | { ok: false; status: number; reason: string };

interface EnvReader {
  get(name: string): string | undefined;
}

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const KEYLESS_HOSTS_REJECTED = new Set(["api.openai.com", "ollama.com", "api.groq.com", "openrouter.ai"]);

/** Read and validate the provider settings. Returns a reason string when the configuration is unusable. */
export function readLlmConfig(env: EnvReader = Deno.env): LlmConfig | { error: string } {
  const baseUrl = (env.get("LLM_BASE_URL") || DEFAULT_BASE_URL).trim().replace(/\/+$/, "");
  const apiKey = (env.get("LLM_API_KEY") || env.get("OPENAI_API_KEY") || "").trim() || undefined;
  const model = (env.get("LLM_MODEL") || env.get("OPENAI_MODEL") || "").trim();
  const timeout = Number(env.get("LLM_TIMEOUT_MS"));
  const timeoutMs = Number.isFinite(timeout) && timeout > 0 ? Math.min(timeout, 120_000) : 30_000;
  const tokens = Number(env.get("LLM_MAX_TOKENS"));
  const maxTokens = Number.isFinite(tokens) && tokens > 0 ? Math.min(Math.max(Math.round(tokens), 200), 8000) : 1500;

  if (!model) return { error: "LLM_MODEL is not set" };
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return { error: "LLM_BASE_URL is not a valid URL" };
  }
  // The API key travels in a header, so never send it over plain HTTP.
  if (url.protocol !== "https:") return { error: "LLM_BASE_URL must use https" };
  if (!apiKey && KEYLESS_HOSTS_REJECTED.has(url.hostname)) return { error: `LLM_API_KEY is required for ${url.hostname}` };
  return { baseUrl, apiKey, model, timeoutMs, maxTokens };
}

/** Pull the reply text out of a chat-completions response, tolerating provider differences. */
export function extractText(payload: unknown): string {
  const choice = (payload as { choices?: Array<{ message?: { content?: unknown } }> })?.choices?.[0];
  const content = choice?.message?.content;
  let text = "";
  if (typeof content === "string") text = content;
  else if (Array.isArray(content)) {
    text = content
      .map((part) => (typeof part === "string" ? part : typeof part?.text === "string" ? part.text : ""))
      .join("");
  }
  // Some open models (e.g. reasoning models served by Ollama) include their thinking inline.
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

/** A short, log-safe description of a provider error body. */
function describeError(body: string): string {
  try {
    const parsed = JSON.parse(body);
    const message = parsed?.error?.message ?? parsed?.error ?? parsed?.message;
    if (typeof message === "string") return message.slice(0, 200);
  } catch {
    // Not JSON.
  }
  return body.slice(0, 200);
}

/**
 * Send one system + user message and return the reply.
 * Uses `max_tokens`; if the provider rejects that (newer OpenAI models want `max_completion_tokens`), retries once.
 */
export async function chat(
  config: LlmConfig,
  system: string,
  user: string,
  { maxTokens = config.maxTokens, fetchImpl = fetch }: { maxTokens?: number; fetchImpl?: typeof fetch } = {},
): Promise<LlmResult> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;

  const send = (tokenParam: "max_tokens" | "max_completion_tokens") =>
    fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      signal: AbortSignal.timeout(config.timeoutMs),
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        [tokenParam]: maxTokens,
        stream: false,
      }),
    });

  try {
    let response = await send("max_tokens");
    if (response.status === 400) {
      const body = await response.text();
      if (!/max_tokens|max_completion_tokens/i.test(body)) return { ok: false, status: 400, reason: describeError(body) };
      response = await send("max_completion_tokens");
    }
    if (!response.ok) return { ok: false, status: response.status, reason: describeError(await response.text()) };
    const payload = await response.json();
    const text = extractText(payload);
    if (text) return { ok: true, text };
    const finish = payload?.choices?.[0]?.finish_reason;
    return { ok: false, status: 200, reason: finish === "length" ? `empty reply: token budget (${maxTokens}) used up, raise LLM_MAX_TOKENS` : `empty reply (finish_reason=${finish})` };
  } catch (error) {
    const reason = error instanceof DOMException && error.name === "TimeoutError" ? `timed out after ${config.timeoutMs} ms` : String(error).slice(0, 200);
    return { ok: false, status: 0, reason };
  }
}
