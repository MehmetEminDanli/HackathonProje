import { createHash } from "node:crypto";

const cache = new Map<string, { until: number; result: Promise<unknown> }>();

export function structured(name: string, instruction: string, data: string, schema: object) {
  const key = process.env.META_MODEL_API_KEY?.trim();
  if (!key) return Promise.resolve(null);
  const id = createHash("sha256").update(JSON.stringify([name, instruction, data, schema])).digest("hex");
  const now = Date.now();
  for (const [hash, item] of cache) if (item.until <= now) cache.delete(hash);
  const existing = cache.get(id);
  if (existing) return existing.result;
  if (cache.size >= 64) return Promise.resolve(null);
  const result = fetch("https://api.meta.ai/v1/chat/completions", {
    method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(30000),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "muse-spark-1.3", reasoning_effort: "minimal",
      max_completion_tokens: name === "rfq" ? 5000 : 2400,
      messages: [{ role: "system", content: instruction }, { role: "user", content: data }],
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
    }),
  }).then(async response => {
    if (!response.ok) return null;
    const choice = (await response.json()).choices?.[0];
    return choice?.finish_reason === "stop" ? JSON.parse(choice.message.content) : null;
  }).catch(() => null);
  cache.set(id, { until: now + 600000, result });
  void result.then(value => { if (!value) cache.delete(id); });
  return result;
}

export function objectSchema(properties: Record<string, object>) {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}
