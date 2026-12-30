import { agent, call, ORG } from "./api.mjs"; import { readFileSync } from "node:fs";
const r = JSON.parse(readFileSync(new URL("../refs.json", import.meta.url)));
const row = (await call("GET", `/developers/${ORG}/get/actions?identifier=${r.plugin}&filter=getAllActions&fields=rowid,name,key,type,status`)).data;
console.log(row.map((a) => `${a.key} ${a.status}`).join(", "));
const res = await agent("POST", `/${r.plugin}/publish`, { visibility: "public", actionIds: row.map((a) => a.rowid), note: process.argv[2] ?? "First version: run, read and list tasks, search the web, read a page, take a screenshot.", appSlugName: "automatio", skippedDryRun: true });
console.log(res.status, res.message, JSON.stringify(res.data?.summary ?? res.data), (res.data?.items ?? []).map((i) => `${i.entity} ${i.name} ${i.outcome} ${i.code ?? ""} ${i.detail ?? ""}`).join("\n"));
