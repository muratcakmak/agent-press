// Adds models missing from src/pricing.json using models.dev. Existing entries are left
// alone (hand-verified), so check new flagship prices against the official pages after a run.
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

// First provider wins when several list the same model id (direct API before OpenCode Zen).
const PROVIDERS = ["anthropic", "openai", "google", "xai", "deepseek", "zai", "moonshotai", "minimax", "opencode"];

const path = join(import.meta.dirname!, "..", "src", "pricing.json");
const pricing = JSON.parse(readFileSync(path, "utf-8"));
const have = new Set(Object.keys(pricing).map(k => k.replace(/\./g, "-")));
const api = await (await fetch("https://models.dev/api.json")).json();

const added: string[] = [];
for (const provider of PROVIDERS) {
  for (const [id, model] of Object.entries<any>(api[provider]?.models ?? {})) {
    const key = id.toLowerCase().replace(/\./g, "-");
    const cost = model.cost;
    if (cost?.input == null || cost.output == null || have.has(key)) continue;
    // ponytail: base tier only, long-context tiers (OpenAI >272K, Haiku 5.5 >100K) are ignored
    pricing[key] = {
      input: cost.input,
      output: cost.output,
      cacheRead: cost.cache_read ?? cost.input,
      cacheWrite: cost.cache_write ?? cost.input,
    };
    have.add(key);
    added.push(key);
  }
}

pricing._meta.lastVerified = new Date().toISOString().slice(0, 7);
writeFileSync(path, JSON.stringify(pricing, null, 2) + "\n");
console.log(`Added ${added.length} models: ${added.join(", ")}`);
