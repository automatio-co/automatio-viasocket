// Calls viaSocket with the token from .env. Never prints the token.
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(new URL("../.env", import.meta.url), "utf8").split("\n").filter((l) => l.includes("=")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, "$2")]; }));
const BASE = "https://flow-api.viasocket.com";
export const ORG = env.VIASOCKET_ORG_ID;
export async function call(method, path, body, agent = false) {
  const r = await fetch(BASE + path, { method, headers: { Authorization: env.VIASOCKET_AGENT_TOKEN, ...(body ? { "Content-Type": "application/json" } : {}), ...(agent ? { "x-dh-agent-via": "token", "x-dh-agent-skill": "viasocket-developer-hub-plug" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 300) }; }
  return { status: r.status, ...j };
}
export const agent = (method, path, body) => call(method, `/developers/${ORG}/agent/plugs${path}`, body, true);
