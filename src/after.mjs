import { call, ORG } from "./api.mjs"; import { readFileSync } from "node:fs";
const env = readFileSync(new URL("../.env", import.meta.url), "utf8"); const token = env.match(/VIASOCKET_AGENT_TOKEN=(.*)/)[1].trim().replace(/^(['"])(.*)\1$/, "$2");
const r = JSON.parse(readFileSync(new URL("../refs.json", import.meta.url)));
const post = async (id, body) => (await fetch(`https://flow.sokt.io/func/${id}`, { method: "POST", headers: { Authorization: token, "Content-Type": "application/json" }, body: JSON.stringify(body) })).text();
const rows = (await call("GET", `/developers/${ORG}/get/actions?identifier=${r.plugin}&filter=getAllActions&fields=rowid,name,key,type,status`)).data;
const notes = {
  run_task: "Starts a task and returns at once with a job ID and the status running. It never returns the result: wait (Delay step) and use Get Task. The API key must be allowed to run tasks. A task cannot be cancelled from here. Credits are spent while the task runs, up to the budget of the key.",
  get_task: "Returns status running, awaiting_input, completed, failed or cancelled. The result is filled only after the task has ended. A task with the status awaiting_input has a question in awaitingInput; it can be answered in Automatio. An unknown job ID returns found: false.",
  list_tasks: "Titles, status and credits only, no results. At most 100 tasks per page; use nextCursor for the next page.",
  search_web: "One request returns one page of about ten results in data.data.results. There is no paging. The API key must be allowed to use the data tools.",
  read_page: "Reads one public page; pages behind a sign-in are not read. The text is in data.content as Markdown.",
  take_screenshot: "One public page per run. The address of the picture is in data.screenshotUrl and stops working at data.expiresAt, so save the file in a later step if you want to keep it.",
};
if (process.argv[2] !== "report") for (const a of rows) console.log(a.key, (await post("scrijNxrKx5P", { orgId: ORG, pluginId: r.plugin, actionId: a.rowid, versionId: r.refs[a.key].versionId, mode: "write", aiNotes: notes[a.key] })).slice(0, 120));
console.log((await post("scriIJ3BvlIh", { pluginId: r.plugin, published: "new_plug", app: "Automatio", actionIds: rows.map((a) => a.rowid), note: "First public version, published by the maker of Automatio. The dry run was skipped on viaSocket; every action was run against the live API outside viaSocket. An account is free to start, with 1,000 credits and no card: create an API key at automatio.ai, Integrations, API keys." })).slice(0, 400));
