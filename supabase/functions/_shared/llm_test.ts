// Run with: npm run test:functions
import { assert, assertEquals } from "jsr:@std/assert@1";
import { chat, extractText, type LlmConfig, readLlmConfig } from "./llm.ts";

const env = (values: Record<string, string>) => ({ get: (name: string) => values[name] });
const config: LlmConfig = { baseUrl: "https://llm.example/v1", apiKey: "k", model: "m", timeoutMs: 5000, maxTokens: 900 };

Deno.test("readLlmConfig defaults to OpenAI and accepts the old OPENAI_* secrets", () => {
  const result = readLlmConfig(env({ OPENAI_API_KEY: "sk-old", OPENAI_MODEL: "gpt-x" }));
  assert(!("error" in result));
  assertEquals(result.baseUrl, "https://api.openai.com/v1");
  assertEquals(result.apiKey, "sk-old");
  assertEquals(result.model, "gpt-x");
});

Deno.test("readLlmConfig prefers LLM_* and trims trailing slashes", () => {
  const result = readLlmConfig(env({ LLM_BASE_URL: "https://ollama.com/v1/", LLM_API_KEY: "o", LLM_MODEL: "gpt-oss:120b", OPENAI_MODEL: "ignored" }));
  assert(!("error" in result));
  assertEquals(result.baseUrl, "https://ollama.com/v1");
  assertEquals(result.model, "gpt-oss:120b");
});

Deno.test("readLlmConfig rejects unsafe or incomplete settings", () => {
  assert("error" in readLlmConfig(env({})));
  assert("error" in readLlmConfig(env({ LLM_MODEL: "m", LLM_BASE_URL: "http://my-box:11434/v1" })), "plain http must be refused");
  assert("error" in readLlmConfig(env({ LLM_MODEL: "m" })), "OpenAI without a key must be refused");
  assert(!("error" in readLlmConfig(env({ LLM_MODEL: "m", LLM_BASE_URL: "https://my-ollama.example/v1" }))), "self-hosted may be keyless");
});

Deno.test("readLlmConfig caps the timeout and token budget", () => {
  const result = readLlmConfig(env({ LLM_MODEL: "m", LLM_API_KEY: "k", LLM_TIMEOUT_MS: "999999", LLM_MAX_TOKENS: "50" }));
  assert(!("error" in result));
  assertEquals(result.timeoutMs, 120_000);
  assertEquals(result.maxTokens, 200);
  const defaults = readLlmConfig(env({ LLM_MODEL: "m", LLM_API_KEY: "k" }));
  assert(!("error" in defaults));
  assertEquals(defaults.maxTokens, 1500);
});

Deno.test("extractText handles strings, content parts and inline thinking", () => {
  assertEquals(extractText({ choices: [{ message: { content: " Hi " } }] }), "Hi");
  assertEquals(extractText({ choices: [{ message: { content: [{ type: "text", text: "A" }, { type: "text", text: "B" }] } }] }), "AB");
  assertEquals(extractText({ choices: [{ message: { content: "<think>hmm</think>\nAnswer" } }] }), "Answer");
  assertEquals(extractText({}), "");
});

function fakeFetch(responses: Array<{ status: number; body: unknown }>, seen: Array<Record<string, unknown>>): typeof fetch {
  return (async (_url: string | URL | Request, init?: RequestInit) => {
    seen.push({ headers: init?.headers, body: JSON.parse(String(init?.body)) });
    const next = responses.shift()!;
    return new Response(typeof next.body === "string" ? next.body : JSON.stringify(next.body), { status: next.status });
  }) as typeof fetch;
}

Deno.test("chat sends a chat-completions request and returns the reply", async () => {
  const seen: Array<Record<string, unknown>> = [];
  const result = await chat(config, "sys", "user", { fetchImpl: fakeFetch([{ status: 200, body: { choices: [{ message: { content: "Do Linux next." } }] } }], seen) });
  assertEquals(result, { ok: true, text: "Do Linux next." });
  const body = seen[0].body as { model: string; messages: Array<{ role: string }>; max_tokens: number };
  assertEquals(body.model, "m");
  assertEquals(body.messages.map((m) => m.role), ["system", "user"]);
  assertEquals(body.max_tokens, 900);
  assertEquals((seen[0].headers as Record<string, string>).Authorization, "Bearer k");
});

Deno.test("chat retries with max_completion_tokens when max_tokens is rejected", async () => {
  const seen: Array<Record<string, unknown>> = [];
  const result = await chat(config, "s", "u", {
    fetchImpl: fakeFetch([
      { status: 400, body: { error: { message: "Unsupported parameter: 'max_tokens'. Use 'max_completion_tokens' instead." } } },
      { status: 200, body: { choices: [{ message: { content: "ok" } }] } },
    ], seen),
  });
  assertEquals(result, { ok: true, text: "ok" });
  assertEquals((seen[1].body as Record<string, unknown>).max_completion_tokens, 900);
  assertEquals((seen[1].body as Record<string, unknown>).max_tokens, undefined);
});

Deno.test("chat reports provider errors without throwing", async () => {
  const result = await chat(config, "s", "u", { fetchImpl: fakeFetch([{ status: 401, body: { error: { message: "Invalid API key" } } }], []) });
  assertEquals(result, { ok: false, status: 401, reason: "Invalid API key" });
  const empty = await chat(config, "s", "u", { fetchImpl: fakeFetch([{ status: 200, body: { choices: [{ message: { content: "" }, finish_reason: "length" }] } }], []) });
  assertEquals(empty.ok, false);
  assert(!empty.ok && empty.reason.includes("LLM_MAX_TOKENS"));
});

// Live check against a local Ollama, if one is running. (The deployed function requires https; this calls chat() directly.)
const ollamaModel = await fetch("http://127.0.0.1:11434/api/tags", { signal: AbortSignal.timeout(1000) })
  .then((r) => r.json())
  .then((tags) => tags.models?.[0]?.name as string | undefined)
  .catch(() => undefined);

Deno.test({
  name: `chat works against local Ollama (${ollamaModel ?? "not running, skipped"})`,
  ignore: !ollamaModel,
  sanitizeResources: false,
  async fn() {
    const result = await chat(
      { baseUrl: "http://127.0.0.1:11434/v1", model: ollamaModel!, timeoutMs: 120_000, maxTokens: 400 },
      "You are a concise technical roadmap advisor. Answer in two sentences.",
      'Learner context: {"targetRole":"DevOps Engineer","skills":[{"name":"Linux","status":"learning"}]}\n\nLearner question:\nWhat should I focus on next?',
    );
    if (!result.ok) throw new Error(`Ollama call failed: ${result.status} ${result.reason}`);
    console.log(`  Ollama replied: ${result.text.slice(0, 160).replace(/\s+/g, " ")}…`);
    assert(result.text.length > 10);
  },
});
