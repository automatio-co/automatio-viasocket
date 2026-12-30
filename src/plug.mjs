// The Automatio plug for viaSocket: connection, components and actions, as the Developer Hub agent API takes them.
const API = "https://automatio.ai/api/v1";
const EMPTY = "(v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)";
const wrap = (body, before = "") =>
  `try {\n${body.trim().split("\n").map((l) => (l ? `  ${l}` : l)).join("\n")}\n} catch (error) {\n${before}  await errorComponent(error);\n}`;

const bool = (key, label, help) => ({
  key, type: "boolean", label, help, placeholder: "Select yes or no",
  options: [{ label: "Yes", value: true }, { label: "No", value: false }],
  customInputLabel: label, customHelp: `Enter true or false. ${help}`, customPlaceholder: "true",
});
const text = (key, label, help, placeholder, required = false) => ({ key, type: "string", label, help, placeholder, required });
const number = (key, label, help, placeholder) => ({ key, type: "number", label, help, placeholder });
const dropdown = (key, label, help, options, customHelp, customPlaceholder) => ({
  key, type: "dropdown", label, help, placeholder: `Select ${label.toLowerCase()}`, options,
  customInputLabel: label, customHelp, customPlaceholder,
});

const taskDropdown = (key, label, help, required) => ({
  key, type: "dropdown", label, help, placeholder: "Select task", required, canPaginate: true,
  optionsGenerator: `try {\n  return await listTasks(context?.paginateData?.${key});\n} catch (error) {\n  await errorComponent(error);\n}`,
  customInputLabel: "Job ID", customHelp: "Enter the job ID of a task. You can get it from Run Task or List Tasks.",
  customPlaceholder: "95ec2b5c-96ec-5576-8cc8-386ee6c1bb88",
});

export const plug = {
  name: "Automatio",
  domain: "automatio.ai",
  description:
    "Automatio is one AI agent for automation, coding and research, in one chat. You describe a job in plain words; the agent opens a real browser, does research, writes and runs code, and brings back the finished result.",
  category: ["Artificial Intelligence (AI)", "Productivity"],
  tags: ["ai agent", "research", "browser", "web search", "screenshot"],
  iconUrl: "https://raw.githubusercontent.com/automatio-co/automatio-camunda/main/images/automatio.svg",
  domains: ["automatio.ai"],
};

export const connection = {
  type: "Basic",
  fields: [{
    key: "api_key", label: "API Key", type: "password", required: true, placeholder: "aut_xxxxxxxxxxxxxxxxxxxxxxxx",
    help: "In Automatio, open Integrations → API keys, create a key and copy it. It is shown once.",
  }],
  testCode: `try {\n  const response = await axios.get('${API}/me', {\n    headers: { Authorization: \`Bearer \${context?.authData?.api_key}\` }\n  });\n  return response?.data;\n} catch (error) {\n  throw error;\n}`,
  label: { key: "Key name", path: "context.authData.testcode.key.name" },
  requestParams: { headers: [{ name: "Authorization", value: "return `Bearer ${context?.authData?.api_key}`;" }], body: [], queryParams: [] },
  domains: ["automatio.ai"],
  preferred: true,
};

export const components = [
  {
    name: "errorComponent",
    params: [{ name: "error" }],
    description: "Reports a failed request with Automatio's own message.",
    code: `const STATUS_MESSAGES = {
  400: 'The request is invalid or contains missing or incorrect parameters.',
  401: 'Authentication failed or credentials are missing.',
  402: 'The Automatio account has no credits left for this.',
  403: 'You do not have permission to access this resource.',
  404: 'The requested resource could not be found.',
  408: 'The request took too long to complete.',
  409: 'The request conflicts with the current state of the resource.',
  422: 'One or more input values are invalid.',
  429: 'Rate limit exceeded. Please try again later.',
  500: 'An unexpected error occurred on the server.',
  502: 'Received an invalid response from an upstream service.',
  503: 'The service is temporarily unavailable.',
  504: 'The upstream service did not respond in time.',
};

if (!error?.isAxiosError) {
  throw {
    status: error?.status ?? 400,
    message: error?.message || JSON.stringify(error || {}) || 'Request Failed',
    originalError: { name: error?.name, message: error?.message, stack: error?.stack },
  };
}

const status = error.response?.status ?? 500;
const data = error.response?.data;
const message = (typeof data?.error === 'string' && data.error) || data?.message || error.message || STATUS_MESSAGES[status] || 'Request Failed';

throw { message, status, code: data?.code || error.code, originalError: data };`,
  },
  {
    name: "listTasks",
    params: [{ name: "cursor" }],
    description: "The account's tasks, newest first, one page at a time.",
    code: `try {
  const response = await axios.get('${API}/agent/jobs', { params: cursor ? { limit: 50, cursor } : { limit: 50 } });
  const data = (response?.data?.jobs ?? []).map((t) => ({ label: \`\${t?.title || t?.jobId} (\${t?.status})\`, value: t?.jobId, sample: String(t?.jobId) }));
  if (!data.length) return { data: [], offset: null, message: cursor ? 'All tasks are loaded.' : 'No tasks found.' };
  return { data, offset: response?.data?.nextCursor ?? null };
} catch (error) {
  throw error;
}`,
  },
];

const JOB = "95ec2b5c-96ec-5576-8cc8-386ee6c1bb88";

export const actions = [
  {
    key: "run_task", name: "Run Task", preposition: "in Automatio", type: "action", category: "CREATE", subCategory: "Add",
    description:
      "Gives the Automatio agent a goal in plain words and returns a job ID at once. The agent goes on working after this step: a task takes from ten seconds to many minutes. Add a Delay step and then Get Task to read the result.",
    inputFields: [
      text("goal", "Goal", "Enter what the agent should do and what it should bring back, in plain words.", "Find the opening hours of the three largest museums in Vienna and list them.", true),
      taskDropdown("conversation_id", "Task to Continue", "Select an earlier task to continue its conversation. Leave empty to start a new one.", false),
      text("model", "Model", "Enter the ID of an AI model. Leave empty to use the default model of your account.", "zai/glm-5.3-flash"),
      text("idempotency_key", "Idempotency Key", "Enter a value of your own; the same value never starts a second task. Leave empty to start a new task on every run.", "order-1042-research"),
    ],
    code: { perform: wrap(`
const { goal, conversation_id, model, idempotency_key } = context?.inputData || {};
if (!goal) throw new Error('Goal is required.');

const payload = _.omitBy({
  goal,
  conversationId: conversation_id,
  model,
  idempotencyKey: idempotency_key || \`viasocket-\${Date.now()}-\${Math.random().toString(36).slice(2)}\`
}, ${EMPTY});
const response = await axios.post('${API}/agent', payload);
return response?.data;`) },
    components: [{ name: "listTasks", usedIn: ["conversation_id"] }],
    sample: { jobId: JOB, conversationId: JOB, status: "running", model: "zai/glm-5.3-flash", runBudgetCredits: 200 },
  },
  {
    key: "get_task", name: "Get Task", preposition: "from Automatio", type: "action", category: "GET", subCategory: "Search",
    description:
      "Returns the status of a task, its result once it has ended, and the credits it used. While the status is running, wait and read it again. The status awaiting_input means that the agent has a question.",
    inputFields: [taskDropdown("job_id", "Task", "Select the task to read.", true)],
    code: { perform: wrap(`
const { job_id } = context?.inputData || {};
if (!job_id) throw new Error('Task is required.');

const response = await axios.get(\`${API}/agent/\${encodeURIComponent(job_id)}\`);
return response?.data;`, "  if (error?.response?.status === 404) return { found: false };\n") },
    components: [{ name: "listTasks", usedIn: ["job_id"] }],
    sample: { jobId: JOB, status: "completed", result: "The museum is open from 9 to 18.", creditsSpent: 10, model: "zai/glm-5.3-flash" },
  },
  {
    key: "list_tasks", name: "List Tasks", preposition: "from Automatio", type: "action", category: "GET", subCategory: "List All",
    description: "Returns the tasks of the account, newest first, with title, status and credits. It does not return the results: read one with Get Task.",
    inputFields: [
      number("limit", "Limit", "Enter how many tasks to return (20). The default is 20, the maximum 100.", "20"),
      text("cursor", "Cursor", "Enter the nextCursor of an earlier List Tasks step to get the following page.", `2026-12-30T07:45:22.005Z|${JOB}`),
    ],
    code: { perform: wrap(`
const { limit, cursor } = context?.inputData || {};

const params = _.omitBy({ limit: limit || undefined, cursor }, ${EMPTY});
const response = await axios.get('${API}/agent/jobs', { params });

const jobs = response?.data?.jobs ?? [];
return { data: response?.data, message: jobs.length ? null : 'No tasks found.' };`) },
    sample: { data: { jobs: [{ jobId: JOB, conversationId: JOB, title: "Opening hours of a museum", mode: "autonomous", model: "zai/glm-5.3-flash", status: "completed", creditsSpent: 10, createdAt: "2026-12-30T07:49:09.115Z", updatedAt: "2026-12-30T07:49:11.958Z" }], nextCursor: null }, message: null },
  },
  {
    key: "search_web", name: "Search Web", preposition: "with Automatio", type: "action", category: "GET", subCategory: "Search",
    description: "Searches the web and returns a list of results with title, address and description. One request, one page of results.",
    inputFields: [
      text("query", "Query", "Enter what to search for (opening hours museum Vienna).", "opening hours museum Vienna", true),
      text("country", "Country", "Enter a two-letter country code (at) for local results. Leave empty for a general search.", "at"),
      text("language", "Language", "Enter a two-letter language code (en) for the results. Leave empty for any language.", "en"),
      text("location", "Location", "Enter a city (Vienna, Austria) for results near it. Leave empty for a general search.", "Vienna, Austria"),
    ],
    code: { perform: wrap(`
const { query, country, language, location } = context?.inputData || {};
if (!query) throw new Error('Query is required.');

const payload = _.omitBy({ query, country, language, location }, ${EMPTY});
const response = await axios.post('${API}/tools/web_search', payload);
if (response?.data?.success === false) throw new Error(response?.data?.error || 'The request failed.');

const results = response?.data?.data?.results ?? [];
return { data: response?.data, message: results.length ? null : 'No results found.' };`) },
    sample: { data: { success: true, data: { query_used: "opening hours museum Vienna", total_results: 1, results: [{ title: "Visitor information", url: "https://example.com/visit", description: "The museum is open from Tuesday to Sunday.", content: "" }] } }, message: null },
  },
  {
    key: "read_page", name: "Read Page", preposition: "with Automatio", type: "action", category: "GET", subCategory: "Search",
    description: "Opens a public page and returns its title and its text as Markdown.",
    inputFields: [text("url", "URL", "Enter the address of the page (https://example.com).", "https://example.com", true)],
    code: { perform: wrap(`
const { url } = context?.inputData || {};
if (!url) throw new Error('URL is required.');

const response = await axios.post('${API}/tools/web_read_url', { url });
if (response?.data?.success === false) throw new Error(response?.data?.error || 'The request failed.');
return response?.data;`) },
    sample: { success: true, data: { url: "https://example.com/", title: "Example Domain", content: "This domain is for use in documentation examples." } },
  },
  {
    key: "take_screenshot", name: "Take Screenshot", preposition: "with Automatio", type: "action", category: "GET", subCategory: "Search",
    description: "Takes a picture of a public page and returns its address. The picture is kept for a limited time: the output says until when.",
    inputFields: [
      text("url", "URL", "Enter the address of the page (https://example.com).", "https://example.com", true),
      dropdown("device", "Device", "Select the screen size. Leave empty for a desktop.", [
        { label: "Desktop (1920 x 1080)", value: "desktop", sample: "desktop" }, { label: "Tablet (820 x 1180)", value: "tablet", sample: "tablet" }, { label: "Phone (390 x 844)", value: "mobile", sample: "mobile" },
      ], "Enter desktop, tablet or mobile.", "desktop"),
      bool("full_page", "Whole Page", "Yes takes the whole page, no only the visible part. The default is no."),
      bool("dark_mode", "Dark Mode", "Yes shows the page in its dark colours. The default is no."),
      { key: "viewport", type: "input groups", label: "Own Size", help: "Enter a width and a height in pixels to use instead of the device.", fields: [
        number("width", "Width", "Enter the width in pixels, 320 to 3840 (1280).", "1280"),
        number("height", "Height", "Enter the height in pixels, 240 to 2160 (800).", "800"),
      ] },
      text("hide_selectors", "Hide Elements", "Enter CSS selectors of parts to hide, separated by commas (.banner, #chat).", ".banner, #chat"),
      text("wait_for_selector", "Wait for Element", "Enter the CSS selector of a part to wait for (#content).", "#content"),
      dropdown("wait_until", "Wait Until", "Select when the page counts as loaded. Leave empty for the default.", [
        ["Visible Content", "visible-content"], ["Page Stops Changing", "mutation-idle"], ["Files Loaded", "resource-idle"], ["Pictures and Video Loaded", "media-idle"], ["Network Quiet", "network-idle"],
      ].map(([label, value]) => ({ label, value, sample: value })), "Enter visible-content, mutation-idle, resource-idle, media-idle or network-idle.", "network-idle"),
      number("timeout", "Timeout", "Enter how many seconds to wait for the page (15). The default is 15, the maximum 180.", "15"),
      text("locale", "Browser Language", "Enter a language and country (de-DE). Leave empty for the default.", "de-DE"),
      text("user_agent", "User Agent", "Enter a browser name to send to the page. Leave empty for the default.", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"),
      bool("no_cache", "Fresh Picture", "Yes takes a new picture instead of a stored one. The default is no."),
      number("assert_status_code", "Expected Status", "Enter the HTTP status the page must answer (200). With another status the step fails.", "200"),
    ],
    code: { perform: wrap(`
const { url, device, full_page, dark_mode, viewport, hide_selectors, wait_for_selector, wait_until, timeout, locale, user_agent, no_cache, assert_status_code } = context?.inputData || {};
if (!url) throw new Error('URL is required.');
if (Boolean(viewport?.width) !== Boolean(viewport?.height)) throw new Error('Own Size needs both a width and a height.');

const payload = _.omitBy({
  url,
  device,
  fullPage: full_page,
  darkMode: dark_mode,
  viewport: viewport?.width ? { width: viewport?.width, height: viewport?.height } : undefined,
  hideSelectors: hide_selectors ? hide_selectors.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
  waitForSelector: wait_for_selector,
  waitUntil: wait_until,
  timeout: timeout || undefined,
  locale,
  userAgent: user_agent,
  noCache: no_cache,
  assertStatusCode: assert_status_code || undefined
}, ${EMPTY});
const response = await axios.post('${API}/tools/web_screenshot', payload);
if (response?.data?.success === false) throw new Error(response?.data?.error || 'The request failed.');
return response?.data;`) },
    sample: { success: true, data: { screenshotUrl: "https://example.com/screenshot.png", url: "https://example.com/", title: "Example Domain", viewport: { width: 390, height: 844, isMobile: true, hasTouch: true }, fullPage: false, expiresAt: "2027-01-29T07:55:27.267Z" } },
  },
];
